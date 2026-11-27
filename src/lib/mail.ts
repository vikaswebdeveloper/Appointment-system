import nodemailer from "nodemailer";
import { after } from "next/server";
import { prisma } from "./prisma";
import { siteConfig } from "./config";
import type { RenderedEmail } from "./email-templates";

/**
 * Email outbox.
 *
 * sendMail() never talks to the mail server directly. It saves the email in the EmailOutbox table
 * (so nothing is lost if the server restarts or Mailjet is down) and then:
 *   1. kicks delivery right after the current response is sent (Next.js `after()`), and
 *   2. a background sweeper (started from src/instrumentation.ts) retries anything due every 30 s.
 * Each email is claimed atomically before sending (PENDING -> SENDING), so it is never sent twice,
 * even when the kick and the sweeper run at the same moment.
 */

export const MAX_ATTEMPTS = 5;
/** Wait before retry N (after the Nth failure): 1 min, 5 min, 30 min, 2 h. */
const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 30 * 60_000, 2 * 60 * 60_000];
/** A send that has not finished within this time is considered crashed and may be retried. */
const LOCK_MS = 5 * 60_000;
const BATCH = 20;
const SENT_RETENTION_DAYS = 30;

type Transport = { sendMail: (msg: { from: string; to: string; subject: string; html: string; text?: string }) => Promise<unknown> };

function createTransport(): Transport | null {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    // On 587 (e.g. Mailjet) insist on STARTTLS so emails and reset links never travel unencrypted.
    requireTLS: Number(process.env.SMTP_PORT || 587) !== 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
}

let transport: Transport | null | undefined;
function getTransport() {
  if (transport === undefined) transport = createTransport();
  return transport;
}
/** Tests only: replace the SMTP transport (pass null to simulate "not configured"). */
export function __setTransport(t: Transport | null | undefined) {
  transport = t;
}

/**
 * Queue an email built by one of the templates in ./email-templates.
 * Fast (one database insert); delivery happens right after the response.
 */
export async function sendMail(to: string, email: RenderedEmail) {
  try {
    await prisma.emailOutbox.create({
      data: { to, subject: email.subject.slice(0, 300), title: email.preheader.slice(0, 300), body: email.html, text: email.text },
    });
  } catch (e) {
    // The booking/refund itself must never fail because the outbox is unavailable.
    console.error("[mail] could not queue email", email.subject, (e as Error).message);
    return;
  }
  kickOutbox();
}

/** Deliver due emails as soon as possible without delaying the current response. */
export function kickOutbox() {
  const run = () => void processOutbox().catch((e) => console.error("[mail] outbox run failed", (e as Error).message));
  try {
    after(run); // inside a request: runs once the response has been sent
  } catch {
    setTimeout(run, 0); // outside a request (scripts, tests, sweeper)
  }
}

let running: Promise<{ sent: number; failed: number }> | null = null;

/**
 * Send every email that is due. Safe to call concurrently (from several requests, the sweeper
 * and other server instances): each row is claimed atomically before it is sent.
 */
export async function processOutbox(limit = BATCH): Promise<{ sent: number; failed: number }> {
  if (running) return running; // one run at a time per process; callers share its result
  running = (async () => {
    let sent = 0;
    let failed = 0;
    const now = new Date();
    const due = await prisma.emailOutbox.findMany({
      where: {
        OR: [
          { status: "PENDING", nextAttemptAt: { lte: now } },
          { status: "SENDING", lockedUntil: { lt: now } }, // a sender crashed mid-send
        ],
      },
      orderBy: { createdAt: "asc" },
      take: limit,
      select: { id: true },
    });

    for (const { id } of due) {
      const claimedAt = new Date();
      const claim = await prisma.emailOutbox.updateMany({
        where: {
          id,
          OR: [
            { status: "PENDING", nextAttemptAt: { lte: claimedAt } },
            { status: "SENDING", lockedUntil: { lt: claimedAt } },
          ],
        },
        data: { status: "SENDING", lockedUntil: new Date(claimedAt.getTime() + LOCK_MS), attempts: { increment: 1 } },
      });
      if (claim.count === 0) continue; // someone else is sending it

      const row = await prisma.emailOutbox.findUniqueOrThrow({ where: { id } });
      try {
        await deliver(row.to, row.subject, row.body, row.text);
        // Sent: clear the body so reset links and personal details are not kept around.
        await prisma.emailOutbox.update({ where: { id }, data: { status: "SENT", sentAt: new Date(), lockedUntil: null, lastError: null, body: "", text: "" } });
        sent++;
      } catch (e) {
        const giveUp = row.attempts >= MAX_ATTEMPTS || (e as { permanent?: boolean }).permanent === true;
        const delay = RETRY_DELAYS_MS[Math.min(row.attempts - 1, RETRY_DELAYS_MS.length - 1)];
        await prisma.emailOutbox.update({
          where: { id },
          data: {
            status: giveUp ? "FAILED" : "PENDING",
            nextAttemptAt: new Date(Date.now() + delay),
            lockedUntil: null,
            lastError: String((e as Error).message || e).slice(0, 300),
          },
        });
        failed++;
        console.warn(`[mail] "${row.subject}" to ${row.to} failed (attempt ${row.attempts}/${MAX_ATTEMPTS})${giveUp ? ", giving up" : ", will retry"}`);
      }
    }
    return { sent, failed };
  })();
  try {
    return await running;
  } finally {
    running = null;
  }
}

async function deliver(to: string, subject: string, html: string, text: string) {
  const t = getTransport();
  if (!t) {
    if (process.env.NODE_ENV === "production") {
      // Never print email bodies (reset links, personal data) in production logs.
      throw Object.assign(new Error("Email is not configured (set the SMTP_* values in .env)"), { permanent: true });
    }
    console.info(`\n[mail:dev] To: ${to}\nSubject: ${subject}\n${text || html.replace(/<[^>]+>/g, " ")}\n`);
    return;
  }
  await t.sendMail({ from: process.env.MAIL_FROM || siteConfig.email, to, subject, html, ...(text ? { text } : {}) });
}

/** Owner action: put failed emails back in the queue and send them now. */
export async function retryFailedEmails() {
  const r = await prisma.emailOutbox.updateMany({
    where: { status: "FAILED" },
    data: { status: "PENDING", attempts: 0, nextAttemptAt: new Date(), lastError: null },
  });
  if (r.count) kickOutbox();
  return r.count;
}

/** Remove sent emails older than the retention period (their bodies are already empty). */
export async function pruneSentEmails() {
  const cutoff = new Date(Date.now() - SENT_RETENTION_DAYS * 86_400_000);
  await prisma.emailOutbox.deleteMany({ where: { status: "SENT", sentAt: { lt: cutoff } } });
}

const g = globalThis as unknown as { __slotlyOutboxSweeper?: ReturnType<typeof setInterval> };

/** Background sweeper: retries due emails every 30 s and catches anything left after a restart. */
export function startOutboxSweeper(intervalMs = 30_000) {
  if (g.__slotlyOutboxSweeper) return;
  let ticks = 0;
  const tick = () => {
    void processOutbox().catch((e) => console.error("[mail] sweeper run failed", (e as Error).message));
    if (++ticks % 120 === 0) void pruneSentEmails().catch(() => {}); // about once an hour
  };
  setTimeout(tick, 5_000); // shortly after the server starts: send anything left pending
  g.__slotlyOutboxSweeper = setInterval(tick, intervalMs);
  g.__slotlyOutboxSweeper.unref?.();
}
