/**
 * Transactional email templates.
 * Email-client-safe HTML (tables + inline styles, 600px), a hidden preheader, and a plain-text version.
 * Every value that can come from users or the database is escaped.
 */
import { siteConfig, REFUND_POLICY } from "./config";
import { escapeHtml as h } from "./security";
import { fmtDate, fmtTime, formatINR } from "./utils";

export type RenderedEmail = { subject: string; preheader: string; html: string; text: string };

const C = {
  page: "#faf9f6",
  card: "#ffffff",
  ink: "#1a1a1a",
  muted: "#5c5a55",
  border: "#e5e2dc",
  soft: "#f2f0eb",
  accent: "#bf532d",
};
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "Manrope,'Segoe UI',Helvetica,Arial,sans-serif";

type Row = [label: string, value: string];

function detailsTable(rows: Row[]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:20px 0;border-top:1px solid ${C.border}">
${rows
  .map(
    ([l, v]) => `<tr>
  <td style="padding:12px 0;border-bottom:1px solid ${C.border};font:13px/1.4 ${SANS};color:${C.muted};width:38%;vertical-align:top">${h(l)}</td>
  <td style="padding:12px 0;border-bottom:1px solid ${C.border};font:600 14px/1.4 ${SANS};color:${C.ink};vertical-align:top">${v}</td>
</tr>`,
  )
  .join("")}
</table>`;
}

function button(label: string, url: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px"><tr>
  <td style="border-radius:6px;background:${C.accent}">
    <a href="${h(url)}" style="display:inline-block;padding:12px 22px;font:600 14px/1 ${SANS};color:#ffffff;text-decoration:none;border-radius:6px">${h(label)}</a>
  </td></tr></table>`;
}

function callout(title: string, body: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 4px"><tr>
  <td style="background:${C.soft};border-left:3px solid ${C.accent};padding:14px 16px">
    <p style="margin:0 0 4px;font:600 13px/1.4 ${SANS};color:${C.ink}">${h(title)}</p>
    <p style="margin:0;font:14px/1.6 ${SANS};color:${C.muted}">${body}</p>
  </td></tr></table>`;
}

const p = (html: string, extra = "") => `<p style="margin:0 0 14px;font:15px/1.6 ${SANS};color:${C.ink};${extra}">${html}</p>`;
const small = (html: string) => `<p style="margin:14px 0 0;font:13px/1.6 ${SANS};color:${C.muted}">${html}</p>`;

/** Full HTML document around the email content. */
function layout({ preheader, label, title, content }: { preheader: string; label: string; title: string; content: string }) {
  const name = h(siteConfig.name);
  const url = siteConfig.url.replace(/\/$/, "");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${h(title)}</title></head>
<body style="margin:0;padding:0;background:${C.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${h(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page}"><tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td style="padding:0 4px 16px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td style="font:22px/1 ${SERIF};color:${C.ink}">${name}<span style="color:${C.accent}">.</span></td>
        <td align="right" style="font:600 11px/1 ${SANS};letter-spacing:1.4px;text-transform:uppercase;color:${C.muted}">${h(label)}</td>
      </tr></table>
    </td></tr>
    <tr><td style="background:${C.card};border:1px solid ${C.border};border-radius:8px;padding:32px 32px 28px">
      <h1 style="margin:0 0 16px;font:400 26px/1.25 ${SERIF};color:${C.ink}">${h(title)}</h1>
      ${content}
    </td></tr>
    <tr><td style="padding:20px 4px 0;font:12px/1.7 ${SANS};color:${C.muted}">
      Need help? Reply to this email or contact <a href="mailto:${h(siteConfig.email)}" style="color:${C.ink}">${h(siteConfig.email)}</a> · ${h(siteConfig.phone)}<br>
      ${h(siteConfig.address)}<br>
      <a href="${url}/legal/refund" style="color:${C.muted}">Refund policy</a> · <a href="${url}/legal/terms" style="color:${C.muted}">Terms</a> · <a href="${url}/legal/privacy" style="color:${C.muted}">Privacy</a><br>
      You are receiving this because of a booking or account action on ${name}.
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

function textFooter() {
  return `\n\n--\nNeed help? Reply to this email or contact ${siteConfig.email} · ${siteConfig.phone}\n${siteConfig.address}\nRefund policy: ${siteConfig.url}/legal/refund`;
}

/* ───────────────────────── Booking confirmed ───────────────────────── */

export type ConfirmedSlot = { code: string; startAt: Date; endAt: Date; amountPaise: number };

export function bookingConfirmedEmail(input: {
  customerName: string;
  placeName: string;
  address: string | null;
  slotMinutes: number;
  prepNotes: string | null;
  slots: ConfirmedSlot[];
  totalPaidPaise: number;
  bookingsUrl: string;
}): RenderedEmail {
  const { slots } = input;
  const first = slots[0];
  const many = slots.length > 1;
  const subject = many ? `Booking confirmed: ${input.placeName} (${slots.length} slots)` : `Booking confirmed: ${input.placeName}, ${fmtDate(first.startAt, "EEE d MMM")} at ${fmtTime(first.startAt)}`;
  const preheader = many
    ? `${slots.length} slots at ${input.placeName}, starting ${fmtDate(first.startAt, "EEE d MMM")} at ${fmtTime(first.startAt)}. Paid ${formatINR(input.totalPaidPaise)}.`
    : `${fmtDate(first.startAt)} · ${fmtTime(first.startAt)} - ${fmtTime(first.endAt)} at ${input.placeName}. Paid ${formatINR(input.totalPaidPaise)}.`;

  const rows: Row[] = many
    ? [
        ["Place", h(input.placeName)],
        ...(input.address ? ([["Address", h(input.address)]] as Row[]) : []),
        ["Slots", slots.map((s) => `${fmtDate(s.startAt, "EEE d MMM yyyy")} · ${fmtTime(s.startAt)} - ${fmtTime(s.endAt)} <span style="color:${C.muted};font-weight:400">(${h(s.code)})</span>`).join("<br>")],
        ["Duration", `${input.slotMinutes} min each`],
        ["Amount paid", formatINR(input.totalPaidPaise)],
      ]
    : [
        ["Booking ID", h(first.code)],
        ["Place", h(input.placeName)],
        ["Date", fmtDate(first.startAt, "EEEE, d MMMM yyyy")],
        ["Time", `${fmtTime(first.startAt)} - ${fmtTime(first.endAt)} (${input.slotMinutes} min)`],
        ...(input.address ? ([["Address", h(input.address)]] as Row[]) : []),
        ["Amount paid", formatINR(input.totalPaidPaise)],
      ];

  const content = [
    p(`Hi ${h(input.customerName)},`),
    p(`Your payment was received and your ${many ? "bookings are" : "booking is"} confirmed. Here are the details:`),
    detailsTable(rows),
    input.prepNotes ? callout("Before you come", h(input.prepNotes)) : "",
    button("View my bookings", input.bookingsUrl),
    small(
      `Need to cancel? Raise a cancellation from <em>My bookings</em> before your slot starts. Once approved, you get ${REFUND_POLICY.earlyPercent}% back if you cancel more than 1 hour before, or ${REFUND_POLICY.latePercent}% within the last hour.`,
    ),
  ].join("\n");

  const text = [
    `Hi ${input.customerName},`,
    ``,
    `Your payment was received and your ${many ? "bookings are" : "booking is"} confirmed.`,
    ``,
    `Place: ${input.placeName}`,
    ...(input.address ? [`Address: ${input.address}`] : []),
    ...slots.map((s) => `${many ? "Slot" : "When"}: ${fmtDate(s.startAt, "EEEE, d MMMM yyyy")}, ${fmtTime(s.startAt)} - ${fmtTime(s.endAt)} (Booking ID ${s.code})`),
    `Duration: ${input.slotMinutes} min${many ? " each" : ""}`,
    `Amount paid: ${formatINR(input.totalPaidPaise)}`,
    ...(input.prepNotes ? [``, `Before you come: ${input.prepNotes}`] : []),
    ``,
    `View my bookings: ${input.bookingsUrl}`,
    ``,
    `Need to cancel? Raise a cancellation from My bookings before your slot starts. Once approved, you get ${REFUND_POLICY.earlyPercent}% back if you cancel more than 1 hour before, or ${REFUND_POLICY.latePercent}% within the last hour.`,
  ].join("\n") + textFooter();

  return { subject, preheader, html: layout({ preheader, label: "Booking confirmed", title: many ? "Your bookings are confirmed" : "Your booking is confirmed", content }), text };
}

/* ──────────────────────── Cancellation approved ──────────────────────── */

export function cancellationApprovedEmail(input: {
  customerName: string;
  code: string;
  placeName: string;
  startAt: Date;
  endAt: Date;
  amountPaise: number;
  refundPaise: number;
  refundPercent: number;
  ownerNote?: string | null;
}): RenderedEmail {
  const subject = `Cancellation approved: refund of ${formatINR(input.refundPaise)} (${input.code})`;
  const preheader = `Your booking at ${input.placeName} is cancelled. ${formatINR(input.refundPaise)} is on its way back to you.`;
  const content = [
    p(`Hi ${h(input.customerName)},`),
    p(`Your cancellation has been approved and your refund has been started.`),
    detailsTable([
      ["Booking ID", h(input.code)],
      ["Place", h(input.placeName)],
      ["Was booked for", `${fmtDate(input.startAt, "EEE d MMM yyyy")} · ${fmtTime(input.startAt)} - ${fmtTime(input.endAt)}`],
      ["Amount paid", formatINR(input.amountPaise)],
      ["Refund", `${formatINR(input.refundPaise)} <span style="color:${C.muted};font-weight:400">(${input.refundPercent}%)</span>`],
      ["Refunded to", "Your original payment method"],
      ["Expected in", "5-7 working days"],
    ]),
    input.ownerNote ? callout("Note from us", h(input.ownerNote)) : "",
    small(`The refund can take a few days to show on your statement, depending on your bank.`),
  ].join("\n");
  const text = [
    `Hi ${input.customerName},`,
    ``,
    `Your cancellation has been approved and your refund has been started.`,
    ``,
    `Booking ID: ${input.code}`,
    `Place: ${input.placeName}`,
    `Was booked for: ${fmtDate(input.startAt, "EEE d MMM yyyy")}, ${fmtTime(input.startAt)} - ${fmtTime(input.endAt)}`,
    `Amount paid: ${formatINR(input.amountPaise)}`,
    `Refund: ${formatINR(input.refundPaise)} (${input.refundPercent}%) to your original payment method, usually within 5-7 working days.`,
    ...(input.ownerNote ? [``, `Note from us: ${input.ownerNote}`] : []),
  ].join("\n") + textFooter();
  return { subject, preheader, html: layout({ preheader, label: "Cancellation", title: "Your cancellation is approved", content }), text };
}

/* ──────────────────────── Cancellation declined ──────────────────────── */

export function cancellationDeclinedEmail(input: {
  customerName: string;
  code: string;
  placeName: string;
  startAt: Date;
  endAt: Date;
  ownerNote?: string | null;
  bookingUrl: string;
}): RenderedEmail {
  const subject = `Your booking ${input.code} is still confirmed`;
  const preheader = `Your cancellation request was declined. Your booking at ${input.placeName} remains confirmed.`;
  const content = [
    p(`Hi ${h(input.customerName)},`),
    p(`We reviewed your cancellation request and could not approve it this time. Your booking remains confirmed:`),
    detailsTable([
      ["Booking ID", h(input.code)],
      ["Place", h(input.placeName)],
      ["Date", fmtDate(input.startAt, "EEEE, d MMMM yyyy")],
      ["Time", `${fmtTime(input.startAt)} - ${fmtTime(input.endAt)}`],
      ["Status", "Confirmed"],
    ]),
    input.ownerNote ? callout("Reason", h(input.ownerNote)) : "",
    button("View booking", input.bookingUrl),
    small(`If you have questions about this decision, just reply to this email.`),
  ].join("\n");
  const text = [
    `Hi ${input.customerName},`,
    ``,
    `We reviewed your cancellation request and could not approve it this time. Your booking remains confirmed.`,
    ``,
    `Booking ID: ${input.code}`,
    `Place: ${input.placeName}`,
    `When: ${fmtDate(input.startAt, "EEEE, d MMMM yyyy")}, ${fmtTime(input.startAt)} - ${fmtTime(input.endAt)}`,
    ...(input.ownerNote ? [``, `Reason: ${input.ownerNote}`] : []),
    ``,
    `View booking: ${input.bookingUrl}`,
  ].join("\n") + textFooter();
  return { subject, preheader, html: layout({ preheader, label: "Cancellation", title: "Your booking is still confirmed", content }), text };
}

/* ─────────────────────────── Password reset ─────────────────────────── */

export function passwordResetEmail(input: { name: string; link: string; minutes: number }): RenderedEmail {
  const subject = `Reset your ${siteConfig.name} password`;
  const preheader = `Use this link within ${input.minutes} minutes to choose a new password.`;
  const content = [
    p(`Hi ${h(input.name)},`),
    p(`We received a request to reset the password for your account. Click the button below to choose a new one.`),
    button("Reset password", input.link),
    small(`This link works once and expires in ${input.minutes} minutes. If the button does not work, copy this address into your browser:<br><a href="${h(input.link)}" style="color:${C.ink};word-break:break-all">${h(input.link)}</a>`),
    small(`Didn't ask for this? You can ignore this email. Your password stays the same.`),
  ].join("\n");
  const text = [
    `Hi ${input.name},`,
    ``,
    `We received a request to reset the password for your account.`,
    `Choose a new password here (works once, expires in ${input.minutes} minutes):`,
    input.link,
    ``,
    `Didn't ask for this? You can ignore this email. Your password stays the same.`,
  ].join("\n") + textFooter();
  return { subject, preheader, html: layout({ preheader, label: "Account", title: "Reset your password", content }), text };
}
