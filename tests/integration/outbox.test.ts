import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setSessionUser } from "../helpers/integration-setup";
import { jsonRequest, makeUser, resetDb } from "../helpers/factories";
import { prisma } from "@/lib/prisma";

// The shared setup mocks "@/lib/mail"; these tests exercise the real outbox.
const mail = await vi.importActual<typeof import("@/lib/mail")>("@/lib/mail");

const sendMock = vi.fn<(msg: { to: string; subject: string; html: string }) => Promise<object>>(async () => ({}));
const sentTo = () => sendMock.mock.calls.map((c) => c[0].to);

beforeEach(async () => {
  await resetDb();
  sendMock.mockReset();
  sendMock.mockImplementation(async () => ({}));
  mail.__setTransport({ sendMail: sendMock as never });
});
afterEach(async () => {
  // sendMail kicks delivery in the background; on a remote database let it finish before the next test resets the data.
  await new Promise((r) => setTimeout(r, 2500));
  mail.__setTransport(undefined);
});

async function queue(to = "a@x.com", subject = "Hello") {
  await prisma.emailOutbox.create({ data: { to, subject, title: "T", body: "<p>Reset link: https://x/reset?token=abc</p>" } });
}

describe("email outbox", () => {
  it("sendMail queues the email; processing delivers it once and clears the body", async () => {
    await mail.sendMail("cust@x.com", { subject: "Booking confirmed", preheader: "See you soon", html: "<p>See you</p>", text: "See you" });
    // sendMail also kicks delivery in the background; wait for it, then run again (nothing left)
    await vi.waitFor(async () => expect((await prisma.emailOutbox.findFirstOrThrow()).status).toBe("SENT"), { timeout: 20_000, interval: 250 });
    await mail.processOutbox();
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sentTo()).toEqual(["cust@x.com"]);
    expect(sendMock.mock.calls[0][0]).toMatchObject({ html: "<p>See you</p>", text: "See you" });
    const row = await prisma.emailOutbox.findFirstOrThrow();
    expect(row).toMatchObject({ status: "SENT", attempts: 1, body: "", text: "" });
    expect(row.sentAt).not.toBeNull();
  });

  it("a failure is retried later, not immediately", async () => {
    await queue();
    sendMock.mockRejectedValueOnce(new Error("Mailjet unavailable"));
    expect(await mail.processOutbox()).toEqual({ sent: 0, failed: 1 });
    const row = await prisma.emailOutbox.findFirstOrThrow();
    expect(row).toMatchObject({ status: "PENDING", attempts: 1, lastError: "Mailjet unavailable" });
    expect(row.nextAttemptAt.getTime()).toBeGreaterThan(Date.now() + 50_000); // ~1 minute later
    expect(row.body).not.toBe(""); // still needed for the retry

    expect(await mail.processOutbox()).toEqual({ sent: 0, failed: 0 }); // not due yet
    await prisma.emailOutbox.updateMany({ data: { nextAttemptAt: new Date(Date.now() - 1000) } });
    expect(await mail.processOutbox()).toEqual({ sent: 1, failed: 0 });
    expect((await prisma.emailOutbox.findFirstOrThrow()).status).toBe("SENT");
  });

  it("gives up after the maximum attempts and marks the email FAILED", async () => {
    await queue();
    sendMock.mockRejectedValue(new Error("535 Authentication failed"));
    for (let i = 0; i < mail.MAX_ATTEMPTS; i++) {
      await prisma.emailOutbox.updateMany({ data: { nextAttemptAt: new Date(Date.now() - 1000) } });
      await mail.processOutbox();
    }
    const row = await prisma.emailOutbox.findFirstOrThrow();
    expect(row).toMatchObject({ status: "FAILED", attempts: mail.MAX_ATTEMPTS, lastError: "535 Authentication failed" });
    expect(sendMock).toHaveBeenCalledTimes(mail.MAX_ATTEMPTS);
  });

  it("never sends an email another sender has claimed; recovers one stuck after a crash", async () => {
    await queue("claimed@x.com");
    await prisma.emailOutbox.updateMany({ data: { status: "SENDING", lockedUntil: new Date(Date.now() + 60_000), attempts: 1 } });
    await mail.processOutbox();
    expect(sendMock).not.toHaveBeenCalled();

    // The other sender crashed: its lock expires, so the email is picked up again
    await prisma.emailOutbox.updateMany({ data: { lockedUntil: new Date(Date.now() - 1000) } });
    await mail.processOutbox();
    expect(sentTo()).toEqual(["claimed@x.com"]);
    expect((await prisma.emailOutbox.findFirstOrThrow()).status).toBe("SENT");
  });

  it("parallel runs deliver each email exactly once", async () => {
    for (let i = 0; i < 5; i++) await queue(`p${i}@x.com`);
    await Promise.all([mail.processOutbox(), mail.processOutbox(), mail.processOutbox()]);
    await mail.processOutbox();
    expect(sentTo().sort()).toEqual(["p0@x.com", "p1@x.com", "p2@x.com", "p3@x.com", "p4@x.com"]);
  });

  it("without SMTP in production, emails fail immediately with a clear reason (no retries)", async () => {
    mail.__setTransport(null);
    vi.stubEnv("NODE_ENV", "production");
    try {
      await queue();
      await mail.processOutbox();
      const row = await prisma.emailOutbox.findFirstOrThrow();
      expect(row.status).toBe("FAILED");
      expect(row.lastError).toMatch(/not configured/);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("retryFailedEmails re-queues failed emails and sends them", async () => {
    await queue();
    await prisma.emailOutbox.updateMany({ data: { status: "FAILED", attempts: 5, lastError: "x" } });
    expect(await mail.retryFailedEmails()).toBe(1);
    await vi.waitFor(async () => expect((await prisma.emailOutbox.findFirstOrThrow()).status).toBe("SENT"), { timeout: 20_000, interval: 250 });
  });
});

describe("outbox endpoints", () => {
  it("owner-only retry endpoint", async () => {
    const retry = await import("@/app/api/owner/emails/retry/route");
    expect((await retry.POST()).status).toBe(401);
    setSessionUser(await makeUser("CUSTOMER"));
    expect((await retry.POST()).status).toBe(403);
    setSessionUser(await makeUser("OWNER"));
    expect((await retry.POST()).status).toBe(200);
    setSessionUser(null);
  });

  it("cron trigger is disabled without CRON_SECRET and requires the exact secret", async () => {
    const cron = await import("@/app/api/cron/outbox/route");
    vi.stubEnv("CRON_SECRET", "");
    expect((await cron.GET(jsonRequest("/api/cron/outbox"))).status).toBe(404);
    vi.stubEnv("CRON_SECRET", "s3cret-value");
    expect((await cron.GET(jsonRequest("/api/cron/outbox", undefined, { headers: { authorization: "Bearer wrong" } }))).status).toBe(401);
    expect((await cron.GET(jsonRequest("/api/cron/outbox"))).status).toBe(401);
    const ok = await cron.GET(jsonRequest("/api/cron/outbox", undefined, { headers: { authorization: "Bearer s3cret-value" } }));
    expect(ok.status).toBe(200);
    vi.unstubAllEnvs();
  });
});
