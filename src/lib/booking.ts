import { Prisma } from "@prisma/client";
import { addMinutes } from "date-fns";
import { prisma } from "./prisma";
import { razorpay } from "./razorpay";
import { HOLD_MINUTES, REFUND_POLICY, siteConfig } from "./config";
import { bookingCode, fmtDate, fmtTime, formatINR } from "./utils";
import { isValidSlot, type PlaceWithSchedule } from "./slots";
import { sendMail } from "./mail";
import { bookingConfirmedEmail, cancellationApprovedEmail, cancellationDeclinedEmail } from "./email-templates";
import { publish, publishPlace } from "./live";

/** Marks bookings whose automatic refund failed; the owner Overview lists them until refunded by hand. */
export const REFUND_PENDING_NOTE = "Refund pending:";

export class BookingError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

function isUniqueViolation(e: unknown) {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

/** Lock timeouts / write conflicts that are safe to retry (SQLite busy, Postgres serialization, etc.). */
function isTransient(e: unknown) {
  if (e instanceof Prisma.PrismaClientKnownRequestError && ["P1008", "P2028", "P2034"].includes(e.code)) return true;
  return /database is locked|SQLITE_BUSY|Socket timeout/i.test(String((e as Error)?.message ?? ""));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const backoff = (attempt: number) => sleep(Math.random() * 25 * 2 ** Math.min(attempt, 6) + 5);

/** Retry short database operations that failed only because the database was busy. */
export async function withRetry<T>(fn: () => Promise<T>, attempts = 8): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= attempts - 1 || !isTransient(e)) throw e;
      await backoff(i);
    }
  }
}

/** Release seats of unpaid holds whose time ran out. Safe to call often (read first, write only if needed). */
export async function expireStaleHolds() {
  const where = { status: "PENDING" as const, holdExpiresAt: { lt: new Date() } };
  try {
    const stale = await prisma.booking.findMany({ where, select: { placeId: true, startAt: true } });
    if (stale.length === 0) return;
    await withRetry(() => prisma.booking.updateMany({ where, data: { status: "EXPIRED", seat: null } }));
    const byPlace = new Map<string, Date[]>();
    for (const b of stale) byPlace.set(b.placeId, [...(byPlace.get(b.placeId) ?? []), b.startAt]);
    for (const [placeId, starts] of byPlace) publishPlace(placeId, starts, "released");
  } catch (e) {
    // Housekeeping only: a busy database must never block a customer's request.
    console.warn("[booking] could not expire stale holds right now", (e as Error).message);
  }
}

/** First free seat per slot, or null when a slot is full. Read-only; the unique index enforces correctness on write. */
async function pickSeats(placeId: string, startAts: Date[], capacity: number) {
  const used = await prisma.booking.findMany({
    where: { placeId, startAt: { in: startAts }, seat: { not: null } },
    select: { startAt: true, seat: true },
  });
  return startAts.map((at) => {
    const taken = new Set(used.filter((u) => u.startAt.getTime() === at.getTime()).map((u) => u.seat));
    for (let s = 0; s < capacity; s++) if (!taken.has(s)) return s;
    return null;
  });
}

export const MAX_SLOTS_PER_ORDER = 10;
/** Unpaid holds one customer may have across all places at once (stops slot-hoarding). */
export const MAX_ACTIVE_HOLDS_PER_CUSTOMER = 20;

/**
 * Hold one seat per requested slot (all-or-nothing) and create a single Razorpay order for the total.
 * The unique index (placeId, startAt, seat) guarantees no double booking even under races.
 */
export async function createHoldAndOrder(placeId: string, startAtIsos: string[], customerId: string) {
  const place = (await prisma.place.findUnique({
    where: { id: placeId },
    include: { schedules: true, blockedDates: true },
  })) as PlaceWithSchedule | null;
  if (!place || !place.isActive) throw new BookingError("This place is not available", 404);

  const unique = Array.from(new Set(startAtIsos));
  if (unique.length === 0) throw new BookingError("Select at least one slot");
  if (unique.length > MAX_SLOTS_PER_ORDER) throw new BookingError(`You can book up to ${MAX_SLOTS_PER_ORDER} slots at a time`);

  const slots = unique
    .map((iso) => {
      const startAt = new Date(iso);
      if (Number.isNaN(startAt.getTime())) throw new BookingError("Invalid slot");
      const slot = isValidSlot(place, startAt);
      if (!slot) throw new BookingError("One of the selected slots is not bookable");
      if (slot.startAt <= new Date()) throw new BookingError(`The ${fmtTime(slot.startAt)} slot has already started`);
      return slot;
    })
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime());

  await expireStaleHolds();
  // Release this customer's own abandoned holds on this place (e.g. they closed the payment popup and changed slots).
  await withRetry(() =>
    prisma.booking.updateMany({
      where: { placeId, customerId, status: "PENDING" },
      data: { status: "EXPIRED", seat: null },
    }),
  );

  const activeHolds = await prisma.booking.count({ where: { customerId, status: "PENDING", holdExpiresAt: { gt: new Date() } } });
  if (activeHolds + slots.length > MAX_ACTIVE_HOLDS_PER_CUSTOMER) {
    throw new BookingError("You have too many unpaid slots on hold. Complete or wait for those payments first.", 429);
  }

  const holdUntil = addMinutes(new Date(), HOLD_MINUTES);
  // Optimistic allocation: read free seats, then insert all holds in one short atomic batch.
  // If another customer wins a seat in between, the unique index rejects the batch and we retry.
  let bookings: Awaited<ReturnType<typeof prisma.booking.create>>[] | null = null;
  for (let attempt = 0; attempt < 12 && !bookings; attempt++) {
    const seats = await withRetry(() => pickSeats(placeId, slots.map((s) => s.startAt), place.capacity));
    const full = seats.findIndex((seat) => seat === null);
    if (full !== -1) {
      const slot = slots[full];
      throw new BookingError(`Sorry, the ${fmtDate(slot.startAt, "d MMM")} ${fmtTime(slot.startAt)} slot just got fully booked`, 409);
    }
    try {
      bookings = await prisma.$transaction(
        slots.map((slot, i) =>
          prisma.booking.create({
            data: {
              code: bookingCode(),
              placeId,
              customerId,
              startAt: slot.startAt,
              endAt: slot.endAt,
              seat: seats[i],
              amountPaise: place.pricePaise,
              status: "PENDING",
              holdExpiresAt: holdUntil,
            },
          }),
        ),
      );
    } catch (e) {
      if (!isUniqueViolation(e) && !isTransient(e)) throw e;
      await backoff(attempt);
    }
  }
  if (!bookings) throw new BookingError("This slot is in high demand right now. Please try again.", 409);

  const total = bookings.reduce((s, b) => s + b.amountPaise, 0);
  try {
    const order = await razorpay().orders.create({
      amount: total,
      currency: "INR",
      receipt: bookings[0].code,
      notes: { bookings: bookings.map((b) => b.code).join(","), place: place.name },
    });
    const created = bookings;
    const payment = await withRetry(() =>
      prisma.payment.create({
        data: { customerId, razorpayOrderId: order.id, amountPaise: total, bookings: { connect: created.map((b) => ({ id: b.id })) } },
      }),
    );
    publishPlace(placeId, created.map((b) => b.startAt), "held");
    return { bookings, payment, orderId: order.id, place, total };
  } catch (e) {
    // Release the seats if we could not create the order.
    const ids = bookings.map((b) => b.id);
    await withRetry(() => prisma.booking.updateMany({ where: { id: { in: ids } }, data: { status: "EXPIRED", seat: null } }));
    publishPlace(placeId, bookings.map((b) => b.startAt), "released");
    if (e instanceof BookingError) throw e;
    console.error("[booking] could not create Razorpay order", e);
    throw new BookingError("Payment service is unavailable right now. Please try again in a few minutes.", 502);
  }
}

/**
 * Mark a Razorpay order as paid and confirm its bookings. Idempotent:
 * called by both the checkout verify endpoint and the webhook.
 */
export async function confirmPaidOrder(orderId: string, paymentId: string, signature?: string) {
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: orderId }, include: { bookings: true } });
  if (!payment) throw new BookingError("Unknown order", 404);

  const claimed = await withRetry(() => prisma.payment.updateMany({
    where: { id: payment.id, status: { in: ["CREATED", "FAILED"] } },
    data: { status: "PAID", razorpayPaymentId: paymentId, razorpaySignature: signature, paidAt: new Date() },
  }));
  if (claimed.count === 0) return payment; // already processed

  const unavailable: typeof payment.bookings = [];
  for (const b of payment.bookings) {
    if (b.status === "PENDING" && b.seat !== null) {
      await withRetry(() => prisma.booking.update({ where: { id: b.id }, data: { status: "CONFIRMED", holdExpiresAt: null } }));
      continue;
    }
    // The hold expired before payment completed: try to grab a seat again.
    const place = await prisma.place.findUniqueOrThrow({ where: { id: b.placeId } });
    let ok = false;
    for (let attempt = 0; attempt < 8 && !ok; attempt++) {
      const [seat] = await withRetry(() => pickSeats(b.placeId, [b.startAt], place.capacity));
      if (seat === null) break;
      try {
        await prisma.booking.update({ where: { id: b.id }, data: { seat, status: "CONFIRMED", holdExpiresAt: null } });
        ok = true;
      } catch (e) {
        if (!isUniqueViolation(e) && !isTransient(e)) throw e;
        await backoff(attempt);
      }
    }
    if (!ok) unavailable.push(b);
  }

  if (unavailable.length) {
    // Those slots were taken meanwhile: refund them in full automatically.
    const amount = unavailable.reduce((s, b) => s + b.amountPaise, 0);
    let refundId: string | null = null;
    try {
      refundId = (await razorpay().payments.refund(paymentId, { amount, notes: { reason: "Slot no longer available" } })).id;
    } catch (e) {
      // The payment is already marked PAID, so a webhook retry would not come back here.
      // Record what happened so the owner can refund by hand instead of the money silently staying captured.
      console.error(`[refund] automatic refund of ${amount} paise failed for payment ${paymentId}`, (e as Error)?.message);
    }
    if (refundId) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { refundedPaise: { increment: amount }, razorpayRefundId: refundId, status: amount >= payment.amountPaise ? "REFUNDED" : "PARTIALLY_REFUNDED" },
      });
    }
    await prisma.booking.updateMany({
      where: { id: { in: unavailable.map((b) => b.id) } },
      data: {
        status: "CANCELLED",
        seat: null,
        notes: refundId
          ? "Auto-refunded: slot was taken after the hold expired"
          : `${REFUND_PENDING_NOTE} this slot was taken after the payment hold expired and the automatic refund of ${formatINR(amount)} did not go through. It will be refunded manually.`,
      },
    });
  }

  await sendConfirmation(payment.id);
  await announceBooked(payment.id);
  return payment;
}

/** Live update after a payment: slots are now booked (or released if auto-refunded). */
async function announceBooked(paymentId: string) {
  const p = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { bookings: { include: { place: { select: { name: true } }, customer: { select: { name: true } } }, orderBy: { startAt: "asc" } } },
  });
  if (!p) return;
  const byPlace = new Map<string, typeof p.bookings>();
  for (const b of p.bookings) byPlace.set(b.placeId, [...(byPlace.get(b.placeId) ?? []), b]);
  for (const [placeId, list] of byPlace) {
    const confirmed = list.filter((b) => b.status === "CONFIRMED");
    publishPlace(placeId, list.map((b) => b.startAt), confirmed.length ? "booked" : "released", {
      placeName: list[0].place.name,
      customerName: list[0].customer.name,
      count: confirmed.length,
      firstSlot: confirmed[0] ? `${fmtDate(confirmed[0].startAt, "EEE d MMM")}, ${fmtTime(confirmed[0].startAt)}` : null,
      amountPaise: confirmed.reduce((s, b) => s + b.amountPaise, 0),
    });
  }
}

async function sendConfirmation(paymentId: string) {
  const p = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { bookings: { include: { place: true, customer: true }, orderBy: { startAt: "asc" } } },
  });
  const confirmed = p?.bookings.filter((b) => b.status === "CONFIRMED") ?? [];
  if (!p || !confirmed.length) return;
  const customer = confirmed[0].customer;
  const place = confirmed[0].place;
  await sendMail(
    customer.email,
    bookingConfirmedEmail({
      customerName: customer.name,
      placeName: place.name,
      address: place.address,
      slotMinutes: place.slotMinutes,
      prepNotes: place.prepNotes,
      slots: confirmed.map((b) => ({ code: b.code, startAt: b.startAt, endAt: b.endAt, amountPaise: b.amountPaise })),
      totalPaidPaise: p.amountPaise - p.refundedPaise,
      bookingsUrl: `${siteConfig.url}/account/bookings`,
    }),
  );
}

export function refundPercentFor(startAt: Date, now = new Date()) {
  const minutesLeft = (startAt.getTime() - now.getTime()) / 60000;
  return minutesLeft > REFUND_POLICY.thresholdMinutes ? REFUND_POLICY.earlyPercent : REFUND_POLICY.latePercent;
}

/** Customer raises a cancellation ticket. Refund % is locked at the time of raising. */
export async function raiseCancellationTicket(bookingId: string, customerId: string, reason: string) {
  const b = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payment: true } });
  if (!b || b.customerId !== customerId) throw new BookingError("Booking not found", 404);
  if (b.status !== "CONFIRMED") throw new BookingError("Only confirmed bookings can be cancelled");
  if (b.startAt <= new Date()) throw new BookingError("This appointment has already started");
  if (!b.payment?.paidAt) throw new BookingError("No payment found for this booking");

  const refundPercent = refundPercentFor(b.startAt);
  const refundPaise = Math.round((b.amountPaise * refundPercent) / 100);

  const [ticket] = await prisma.$transaction([
    prisma.cancellationTicket.create({
      data: { bookingId, customerId, reason: reason.slice(0, 1000), refundPercent, refundPaise },
    }),
    prisma.booking.update({ where: { id: bookingId }, data: { status: "CANCEL_REQUESTED" } }),
  ]);
  publish({ scope: "owner", kind: "ticket", detail: { code: b.code } });
  return ticket;
}

/** Owner approves: refund via Razorpay, release the seat. */
export async function approveTicket(ticketId: string, ownerNote?: string) {
  const t = await prisma.cancellationTicket.findUnique({
    where: { id: ticketId },
    include: { booking: { include: { payment: true, customer: true, place: true } } },
  });
  if (!t) throw new BookingError("Ticket not found", 404);
  if (t.status !== "OPEN") throw new BookingError("Ticket already resolved");
  const pay = t.booking.payment;
  if (!pay?.razorpayPaymentId) throw new BookingError("Payment reference missing");

  // Claim the ticket first so a double click cannot refund twice.
  const claimed = await prisma.cancellationTicket.updateMany({
    where: { id: t.id, status: "OPEN" },
    data: { status: "APPROVED", ownerNote, resolvedAt: new Date() },
  });
  if (claimed.count === 0) throw new BookingError("Ticket already resolved");

  let refundId: string;
  try {
    const refund = await razorpay().payments.refund(pay.razorpayPaymentId, {
      amount: t.refundPaise,
      notes: { ticketId: t.id, booking: t.booking.code },
    });
    refundId = refund.id;
  } catch (e) {
    await prisma.cancellationTicket.update({ where: { id: t.id }, data: { status: "OPEN", resolvedAt: null } });
    console.error("[refund] Razorpay refund failed", e);
    const msg = (e as { error?: { description?: string } })?.error?.description;
    throw new BookingError(`Refund failed${msg ? `: ${msg}` : ". Check the Razorpay keys and the payment, then try again."}`, 502);
  }

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: pay.id },
      data: {
        refundedPaise: { increment: t.refundPaise },
        razorpayRefundId: refundId,
        status: pay.refundedPaise + t.refundPaise >= pay.amountPaise ? "REFUNDED" : "PARTIALLY_REFUNDED",
      },
    }),
    prisma.booking.update({ where: { id: t.bookingId }, data: { status: "CANCELLED", seat: null } }),
  ]);
  publishPlace(t.booking.placeId, [t.booking.startAt], "cancelled");
  publish({ scope: "owner", kind: "ticket-resolved" });

  await sendMail(
    t.booking.customer.email,
    cancellationApprovedEmail({
      customerName: t.booking.customer.name,
      code: t.booking.code,
      placeName: t.booking.place.name,
      startAt: t.booking.startAt,
      endAt: t.booking.endAt,
      amountPaise: t.booking.amountPaise,
      refundPaise: t.refundPaise,
      refundPercent: t.refundPercent,
      ownerNote,
    }),
  );
}

export async function rejectTicket(ticketId: string, ownerNote?: string) {
  const t = await prisma.cancellationTicket.findUnique({ where: { id: ticketId }, include: { booking: { include: { customer: true, place: true } } } });
  if (!t) throw new BookingError("Ticket not found", 404);
  if (t.status !== "OPEN") throw new BookingError("Ticket already resolved");
  await prisma.$transaction([
    prisma.cancellationTicket.update({ where: { id: t.id }, data: { status: "REJECTED", ownerNote, resolvedAt: new Date() } }),
    prisma.booking.update({ where: { id: t.bookingId }, data: { status: "CONFIRMED" } }),
  ]);
  publish({ scope: "owner", kind: "ticket-resolved" });
  await sendMail(
    t.booking.customer.email,
    cancellationDeclinedEmail({
      customerName: t.booking.customer.name,
      code: t.booking.code,
      placeName: t.booking.place.name,
      startAt: t.booking.startAt,
      endAt: t.booking.endAt,
      ownerNote,
      bookingUrl: `${siteConfig.url}/account/bookings`,
    }),
  );
}

/** Display status: confirmed bookings whose time has passed show as completed. */
export function displayStatus(b: { status: string; endAt: Date }) {
  if (b.status === "CONFIRMED" && b.endAt < new Date()) return "COMPLETED";
  return b.status;
}
