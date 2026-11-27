import { beforeEach, describe, expect, it } from "vitest";
import { rzp, sentMail } from "../helpers/integration-setup";
import { futureSlots, makePlace, makeUser, resetDb } from "../helpers/factories";
import { prisma } from "@/lib/prisma";
import {
  approveTicket, BookingError, confirmPaidOrder, createHoldAndOrder, expireStaleHolds,
  MAX_ACTIVE_HOLDS_PER_CUSTOMER, raiseCancellationTicket, rejectTicket,
} from "@/lib/booking";

beforeEach(async () => {
  await resetDb();
  rzp.orders.create.mockClear();
  rzp.payments.refund.mockClear();
  sentMail.length = 0;
});

async function paidOrder(customerId: string, placeId: string, startAts: string[]) {
  const r = await createHoldAndOrder(placeId, startAts, customerId);
  await confirmPaidOrder(r.orderId, `pay_${r.orderId}`);
  return r;
}

describe("holds & orders", () => {
  it("holds every selected slot and creates ONE Razorpay order for the total", async () => {
    const place = await makePlace({ pricePaise: 40000 });
    const c = await makeUser();
    const slots = futureSlots(place, 3, 3);
    const r = await createHoldAndOrder(place.id, slots, c.id);
    expect(r.bookings).toHaveLength(3);
    expect(r.total).toBe(120000);
    expect(rzp.orders.create).toHaveBeenCalledTimes(1);
    expect(rzp.orders.create.mock.calls[0][0]).toMatchObject({ amount: 120000, currency: "INR" });
    const payment = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id }, include: { bookings: true } });
    expect(payment.bookings.map((b) => b.status)).toEqual(["PENDING", "PENDING", "PENDING"]);
    expect(payment.customerId).toBe(c.id);
  });

  it("uses the server-side price, never anything from the client", async () => {
    const place = await makePlace({ pricePaise: 99900 });
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 2, 1), c.id);
    expect(r.total).toBe(99900);
  });

  it("de-duplicates repeated slots", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const [s] = futureSlots(place, 3, 1);
    const r = await createHoldAndOrder(place.id, [s, s, s], c.id);
    expect(r.bookings).toHaveLength(1);
  });

  it("is all-or-nothing: if one slot is taken, nothing is held", async () => {
    const place = await makePlace();
    const [a, b] = [await makeUser(), await makeUser()];
    const slots = futureSlots(place, 3, 3);
    await createHoldAndOrder(place.id, [slots[1]], a.id);
    await expect(createHoldAndOrder(place.id, slots, b.id)).rejects.toThrow(/fully booked/);
    expect(await prisma.booking.count({ where: { customerId: b.id } })).toBe(0);
  });

  it("rejects invalid, past, off-schedule and inactive-place slots", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const [s] = futureSlots(place, 3, 1);
    await expect(createHoldAndOrder(place.id, [new Date(new Date(s).getTime() + 60_000).toISOString()], c.id)).rejects.toThrow(/not bookable/);
    await expect(createHoldAndOrder(place.id, ["not-a-date"], c.id)).rejects.toThrow(/Invalid slot/);
    await expect(createHoldAndOrder(place.id, [new Date(Date.now() - 86_400_000).toISOString()], c.id)).rejects.toThrow();
    const inactive = await makePlace({ isActive: false });
    await expect(createHoldAndOrder(inactive.id, futureSlots(inactive, 3, 1), c.id)).rejects.toThrow(/not available/);
    await expect(createHoldAndOrder("nope", [s], c.id)).rejects.toThrow(/not available/);
  });

  it("rejects more than 10 slots in one order", async () => {
    const place = await makePlace();
    const c = await makeUser();
    await expect(createHoldAndOrder(place.id, futureSlots(place, 3, 11), c.id)).rejects.toThrow(/up to 10/);
  });

  it("caps unpaid holds per customer across places (anti slot-hoarding)", async () => {
    const c = await makeUser();
    let held = 0;
    for (let i = 0; held + 10 <= MAX_ACTIVE_HOLDS_PER_CUSTOMER; i++) {
      const p = await makePlace();
      await createHoldAndOrder(p.id, futureSlots(p, 3, 10), c.id);
      held += 10;
    }
    const extra = await makePlace();
    await expect(createHoldAndOrder(extra.id, futureSlots(extra, 3, 1), c.id)).rejects.toThrow(/too many unpaid/);
  });

  it("releases the customer's own earlier holds on the same place when they re-pick", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const slots = futureSlots(place, 3, 3);
    await createHoldAndOrder(place.id, [slots[0]], c.id);
    await createHoldAndOrder(place.id, [slots[1]], c.id);
    const statuses = await prisma.booking.findMany({ where: { customerId: c.id }, orderBy: { startAt: "asc" }, select: { status: true, seat: true } });
    expect(statuses).toEqual([{ status: "EXPIRED", seat: null }, { status: "PENDING", seat: 0 }]);
  });

  it("releases seats if Razorpay order creation fails, and hides the gateway error", async () => {
    const place = await makePlace();
    const c = await makeUser();
    rzp.orders.create.mockRejectedValueOnce(new Error("secret internal gateway detail"));
    const err = await createHoldAndOrder(place.id, futureSlots(place, 3, 2), c.id).catch((e) => e);
    expect(err).toBeInstanceOf(BookingError);
    expect(err.message).not.toContain("secret internal");
    expect(await prisma.booking.count({ where: { seat: { not: null } } })).toBe(0);
  });

  it("expired holds free their seats", async () => {
    const place = await makePlace();
    const [a, b] = [await makeUser(), await makeUser()];
    const [s] = futureSlots(place, 3, 1);
    await createHoldAndOrder(place.id, [s], a.id);
    await prisma.booking.updateMany({ data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    await expireStaleHolds();
    await expect(createHoldAndOrder(place.id, [s], b.id)).resolves.toBeTruthy();
  });
});

describe("double-booking protection under concurrency", () => {
  it("only one of 12 simultaneous customers gets a single-capacity slot", async () => {
    const place = await makePlace({ capacity: 1 });
    const users = await Promise.all(Array.from({ length: 12 }, () => makeUser()));
    const [s] = futureSlots(place, 4, 1);
    const results = await Promise.allSettled(users.map((u) => createHoldAndOrder(place.id, [s], u.id)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await prisma.booking.count({ where: { placeId: place.id, seat: { not: null } } })).toBe(1);
  });

  it("a capacity-3 slot takes exactly 3 bookings with distinct seats", async () => {
    const place = await makePlace({ capacity: 3 });
    const users = await Promise.all(Array.from({ length: 8 }, () => makeUser()));
    const [s] = futureSlots(place, 4, 1);
    const results = await Promise.allSettled(users.map((u) => createHoldAndOrder(place.id, [s], u.id)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    const seats = (await prisma.booking.findMany({ where: { placeId: place.id, seat: { not: null } } })).map((b) => b.seat).sort();
    expect(seats).toEqual([0, 1, 2]);
  });
});

describe("stress", () => {
  it("40 customers racing for a 5-seat slot: exactly 5 holds, no errors other than 'fully booked'", async () => {
    const place = await makePlace({ capacity: 5 });
    const users = await Promise.all(Array.from({ length: 40 }, () => makeUser()));
    const [s] = futureSlots(place, 5, 1);
    const results = await Promise.allSettled(users.map((u) => createHoldAndOrder(place.id, [s], u.id)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(5);
    for (const r of results) if (r.status === "rejected") expect(String(r.reason?.message)).toMatch(/fully booked|high demand/);
  }, 60_000);

  it("multi-slot orders racing over overlapping slots never oversell any slot", async () => {
    const place = await makePlace({ capacity: 2 });
    const users = await Promise.all(Array.from({ length: 10 }, () => makeUser()));
    const slots = futureSlots(place, 6, 4);
    await Promise.allSettled(users.map((u, i) => createHoldAndOrder(place.id, [slots[i % 4], slots[(i + 1) % 4]], u.id)));
    const perSlot = await prisma.booking.groupBy({ by: ["startAt"], where: { placeId: place.id, seat: { not: null } }, _count: { _all: true } });
    for (const g of perSlot) expect(g._count._all).toBeLessThanOrEqual(2);
  }, 60_000);
});

describe("payment confirmation", () => {
  it("confirms all bookings of the order and emails the customer once", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 2));
    const bs = await prisma.booking.findMany({ where: { paymentId: r.payment.id } });
    expect(bs.every((b) => b.status === "CONFIRMED" && b.holdExpiresAt === null)).toBe(true);
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } });
    expect(p.status).toBe("PAID");
    expect(p.paidAt).not.toBeNull();
    expect(sentMail.filter((m) => m.to === c.email)).toHaveLength(1);
  });

  it("is idempotent (verify + webhook racing)", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    await Promise.all([confirmPaidOrder(r.orderId, "pay_x"), confirmPaidOrder(r.orderId, "pay_x"), confirmPaidOrder(r.orderId, "pay_x")]);
    expect(sentMail).toHaveLength(1);
    expect(rzp.payments.refund).not.toHaveBeenCalled();
  });

  it("re-allocates a seat if the hold expired but the slot is still free", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    await prisma.booking.updateMany({ data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    await expireStaleHolds();
    await confirmPaidOrder(r.orderId, "pay_late");
    const b = await prisma.booking.findFirstOrThrow({ where: { paymentId: r.payment.id } });
    expect(b.status).toBe("CONFIRMED");
    expect(b.seat).toBe(0);
  });

  it("auto-refunds only the slots that were taken meanwhile", async () => {
    const place = await makePlace({ pricePaise: 30000 });
    const [a, b] = [await makeUser(), await makeUser()];
    const slots = futureSlots(place, 3, 2);
    const r = await createHoldAndOrder(place.id, slots, a.id);
    await prisma.booking.updateMany({ data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    await expireStaleHolds();
    await paidOrder(b.id, place.id, [slots[0]]); // someone else takes slot 0
    await confirmPaidOrder(r.orderId, "pay_a");
    expect(rzp.payments.refund).toHaveBeenCalledWith("pay_a", expect.objectContaining({ amount: 30000 }));
    const mine = await prisma.booking.findMany({ where: { paymentId: r.payment.id }, orderBy: { startAt: "asc" } });
    expect(mine.map((x) => x.status)).toEqual(["CANCELLED", "CONFIRMED"]);
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } });
    expect(p.status).toBe("PARTIALLY_REFUNDED");
    expect(p.refundedPaise).toBe(30000);
  });

  it("unknown orders are rejected", async () => {
    await expect(confirmPaidOrder("order_missing", "pay")).rejects.toThrow(/Unknown order/);
  });
});

describe("cancellation tickets", () => {
  it("locks 70% when raised more than 1 hour ahead, refunds on approval and frees the seat", async () => {
    const place = await makePlace({ pricePaise: 50000 });
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 2));
    const [b1] = r.bookings;
    const t = await raiseCancellationTicket(b1.id, c.id, "Plans changed");
    expect(t).toMatchObject({ refundPercent: 70, refundPaise: 35000, status: "OPEN" });
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: b1.id } })).status).toBe("CANCEL_REQUESTED");

    await approveTicket(t.id, "ok <b>note</b>");
    expect(rzp.payments.refund).toHaveBeenCalledWith(`pay_${r.orderId}`, expect.objectContaining({ amount: 35000 }));
    const b = await prisma.booking.findUniqueOrThrow({ where: { id: b1.id } });
    expect(b).toMatchObject({ status: "CANCELLED", seat: null });
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } });
    expect(p).toMatchObject({ refundedPaise: 35000, status: "PARTIALLY_REFUNDED" });
    // Owner note is HTML-escaped in the email
    const mail = sentMail.find((m) => m.subject.startsWith("Cancellation approved"))!;
    expect(mail.body).toContain("&lt;b&gt;note&lt;/b&gt;");
    expect(mail.body).not.toContain("<b>note</b>");
  });

  it("locks 50% inside the last hour", async () => {
    const place = await makePlace({ pricePaise: 50000 });
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    await prisma.booking.update({ where: { id: r.bookings[0].id }, data: { startAt: new Date(Date.now() + 30 * 60_000) } });
    const t = await raiseCancellationTicket(r.bookings[0].id, c.id, "Running late");
    expect(t).toMatchObject({ refundPercent: 50, refundPaise: 25000 });
  });

  it("refunds accumulate across several approved slots of one payment", async () => {
    const place = await makePlace({ pricePaise: 10000 });
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 2));
    for (const b of r.bookings) await approveTicket((await raiseCancellationTicket(b.id, c.id, "no")).id);
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } });
    expect(p.refundedPaise).toBe(14000);
    expect(p.status).toBe("PARTIALLY_REFUNDED");
  });

  it("only the booking's owner can raise a ticket, once, before the slot starts", async () => {
    const place = await makePlace();
    const [c, other] = [await makeUser(), await makeUser()];
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    const id = r.bookings[0].id;
    await expect(raiseCancellationTicket(id, other.id, "steal")).rejects.toThrow(/not found/);
    await raiseCancellationTicket(id, c.id, "first");
    await expect(raiseCancellationTicket(id, c.id, "again")).rejects.toThrow(/Only confirmed/);
  });

  it("cannot cancel a slot that already started or was never paid", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    await prisma.booking.update({ where: { id: r.bookings[0].id }, data: { startAt: new Date(Date.now() - 1000) } });
    await expect(raiseCancellationTicket(r.bookings[0].id, c.id, "late")).rejects.toThrow(/already started/);
    const unpaid = await createHoldAndOrder(place.id, futureSlots(place, 4, 1), c.id);
    await expect(raiseCancellationTicket(unpaid.bookings[0].id, c.id, "x")).rejects.toThrow(/Only confirmed/);
  });

  it("a failed refund leaves the ticket open (no money lost, retry possible)", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    const t = await raiseCancellationTicket(r.bookings[0].id, c.id, "x");
    rzp.payments.refund.mockRejectedValueOnce({ error: { description: "Insufficient balance" } });
    await expect(approveTicket(t.id)).rejects.toThrow(/Refund failed: Insufficient balance/);
    expect((await prisma.cancellationTicket.findUniqueOrThrow({ where: { id: t.id } })).status).toBe("OPEN");
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: r.bookings[0].id } })).status).toBe("CANCEL_REQUESTED");
  });

  it("double-clicking approve refunds only once", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    const t = await raiseCancellationTicket(r.bookings[0].id, c.id, "x");
    const res = await Promise.allSettled([approveTicket(t.id), approveTicket(t.id), approveTicket(t.id)]);
    expect(res.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(rzp.payments.refund).toHaveBeenCalledTimes(1);
  });

  it("rejecting keeps the booking confirmed", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    const t = await raiseCancellationTicket(r.bookings[0].id, c.id, "x");
    await rejectTicket(t.id, "Too late");
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: r.bookings[0].id } })).status).toBe("CONFIRMED");
    expect(rzp.payments.refund).not.toHaveBeenCalled();
    await expect(rejectTicket(t.id)).rejects.toThrow(/already resolved/);
  });
});
