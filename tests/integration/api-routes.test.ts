import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it } from "vitest";
import { rzp, sentMail, setSessionUser } from "../helpers/integration-setup";
import { ctx, futureSlots, jsonRequest, makePlace, makeUser, PASSWORD, resetDb } from "../helpers/factories";
import { prisma } from "@/lib/prisma";
import { createHoldAndOrder, confirmPaidOrder } from "@/lib/booking";

import * as register from "@/app/api/register/route";
import * as forgot from "@/app/api/forgot-password/route";
import * as reset from "@/app/api/reset-password/route";
import * as contact from "@/app/api/contact/route";
import * as profile from "@/app/api/profile/route";
import * as bookings from "@/app/api/bookings/route";
import * as cancel from "@/app/api/bookings/[id]/cancel/route";
import * as verify from "@/app/api/payments/verify/route";
import * as webhook from "@/app/api/payments/webhook/route";
import * as slotsApi from "@/app/api/places/[id]/slots/route";
import * as ownerPlaces from "@/app/api/owner/places/route";
import * as ownerPlace from "@/app/api/owner/places/[id]/route";
import * as ownerSchedule from "@/app/api/owner/places/[id]/schedule/route";
import * as ownerBlocked from "@/app/api/owner/places/[id]/blocked/route";
import * as ownerTicket from "@/app/api/owner/tickets/[id]/route";
import * as ownerMessage from "@/app/api/owner/messages/[id]/route";

const body = async (r: Response) => ({ status: r.status, json: await r.json() });
const sign = (secret: string, data: string) => crypto.createHmac("sha256", secret).update(data).digest("hex");
const validPlace = { name: "Court 1", category: "Sports Ground", description: "Indoor badminton court", priceRupees: 300, slotMinutes: 60, capacity: 1, advanceDays: 30, isActive: true };

beforeEach(async () => {
  await resetDb();
  setSessionUser(null);
  rzp.orders.create.mockClear();
  rzp.payments.refund.mockClear();
  sentMail.length = 0;
});

describe("authorization matrix", () => {
  const ownerCalls = (id: string) => [
    () => ownerPlaces.POST(jsonRequest("/api/owner/places", validPlace)),
    () => ownerPlace.PATCH(jsonRequest(`/api/owner/places/${id}`, validPlace, { method: "PATCH" }), ctx(id)),
    () => ownerPlace.DELETE(jsonRequest(`/api/owner/places/${id}`, undefined, { method: "DELETE" }), ctx(id)),
    () => ownerSchedule.PUT(jsonRequest(`/api/owner/places/${id}/schedule`, { days: [] }, { method: "PUT" }), ctx(id)),
    () => ownerBlocked.POST(jsonRequest(`/api/owner/places/${id}/blocked`, { date: "2030-01-01" }), ctx(id)),
    () => ownerBlocked.DELETE(jsonRequest(`/api/owner/places/${id}/blocked?date=2030-01-01`, undefined, { method: "DELETE" }), ctx(id)),
    () => ownerTicket.POST(jsonRequest(`/api/owner/tickets/x`, { action: "approve" }), ctx("x")),
    () => ownerMessage.PATCH(jsonRequest(`/api/owner/messages/x`, undefined, { method: "PATCH" }), ctx("x")),
    () => ownerMessage.DELETE(jsonRequest(`/api/owner/messages/x`, undefined, { method: "DELETE" }), ctx("x")),
  ];

  it("anonymous users get 401 on every owner endpoint", async () => {
    const place = await makePlace();
    for (const call of ownerCalls(place.id)) expect((await call()).status).toBe(401);
  });

  it("customers get 403 on every owner endpoint", async () => {
    const place = await makePlace();
    setSessionUser(await makeUser("CUSTOMER"));
    for (const call of ownerCalls(place.id)) expect((await call()).status).toBe(403);
    expect(await prisma.place.count()).toBe(1); // nothing changed
  });

  it("anonymous users can't book, cancel, verify or edit a profile", async () => {
    expect((await bookings.POST(jsonRequest("/api/bookings", { placeId: "x", startAts: ["y"] }))).status).toBe(401);
    expect((await cancel.POST(jsonRequest("/api/bookings/x/cancel", { reason: "hello" }), ctx("x"))).status).toBe(401);
    expect((await verify.POST(jsonRequest("/api/payments/verify", {}))).status).toBe(401);
    expect((await profile.PATCH(jsonRequest("/api/profile", { name: "x" }, { method: "PATCH" }))).status).toBe(401);
  });

  it("owners can't book (prevents mixing roles)", async () => {
    const place = await makePlace();
    setSessionUser(await makeUser("OWNER"));
    const r = await body(await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: futureSlots(place, 3, 1) })));
    expect(r.status).toBe(403);
  });

  it("a customer cannot cancel someone else's booking (IDOR)", async () => {
    const place = await makePlace();
    const [a, b] = [await makeUser(), await makeUser()];
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), a.id);
    await confirmPaidOrder(r.orderId, "pay_1");
    setSessionUser(b);
    const res = await body(await cancel.POST(jsonRequest(`/api/bookings/${r.bookings[0].id}/cancel`, { reason: "not mine" }), ctx(r.bookings[0].id)));
    expect(res.status).toBe(404);
    expect(await prisma.cancellationTicket.count()).toBe(0);
  });

  it("a customer cannot confirm someone else's order", async () => {
    const place = await makePlace();
    const [a, b] = [await makeUser(), await makeUser()];
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), a.id);
    setSessionUser(b);
    const sig = sign("test_key_secret", `${r.orderId}|pay_z`);
    const res = await verify.POST(jsonRequest("/api/payments/verify", { razorpay_order_id: r.orderId, razorpay_payment_id: "pay_z", razorpay_signature: sig }));
    expect(res.status).toBe(404);
  });
});

describe("owner place management", () => {
  it("creates, updates and deactivates places; validates input", async () => {
    setSessionUser(await makeUser("OWNER"));
    const created = await body(await ownerPlaces.POST(jsonRequest("/api/owner/places", validPlace)));
    expect(created.status).toBe(201);
    const p = await prisma.place.findUniqueOrThrow({ where: { id: created.json.id }, include: { schedules: true } });
    expect(p.pricePaise).toBe(30000);
    expect(p.schedules).toHaveLength(7);

    const bad = await body(await ownerPlaces.POST(jsonRequest("/api/owner/places", { ...validPlace, imageUrl: "javascript:alert(1)" })));
    expect(bad.status).toBe(400);

    const upd = await ownerPlace.PATCH(jsonRequest(`/api/owner/places/${p.id}`, { ...validPlace, priceRupees: 450 }, { method: "PATCH" }), ctx(p.id));
    expect(upd.status).toBe(200);
    expect((await prisma.place.findUniqueOrThrow({ where: { id: p.id } })).pricePaise).toBe(45000);
  });

  it("returns 404 (not a 500 with internals) for unknown place ids", async () => {
    setSessionUser(await makeUser("OWNER"));
    const r = await body(await ownerPlace.PATCH(jsonRequest("/api/owner/places/nope", validPlace, { method: "PATCH" }), ctx("nope")));
    expect(r.status).toBe(404);
    expect(JSON.stringify(r.json)).not.toMatch(/prisma|invocation|stack/i);
  });

  it("keeps history: a place with bookings is deactivated, not deleted", async () => {
    const place = await makePlace();
    const c = await makeUser();
    await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    setSessionUser(await makeUser("OWNER"));
    const r = await ownerPlace.DELETE(jsonRequest(`/api/owner/places/${place.id}`, undefined, { method: "DELETE" }), ctx(place.id));
    expect(r.status).toBe(409);
    expect((await prisma.place.findUniqueOrThrow({ where: { id: place.id } })).isActive).toBe(false);
  });

  it("weekly hours and blocked dates change availability", async () => {
    const place = await makePlace();
    setSessionUser(await makeUser("OWNER"));
    const days = Array.from({ length: 7 }, (_, weekday) => ({ weekday, isOff: true, openTime: "09:00", closeTime: "18:00" }));
    expect((await ownerSchedule.PUT(jsonRequest(`/api/owner/places/${place.id}/schedule`, { days }, { method: "PUT" }), ctx(place.id))).status).toBe(200);
    const date = futureSlots(place, 3, 1)[0].slice(0, 10);
    const slots = await body(await slotsApi.GET(jsonRequest(`/api/places/${place.id}/slots?date=${date}`), ctx(place.id)));
    expect(slots.json.slots).toEqual([]);
    expect(slots.json.closed).toMatch(/off/i);

    const blocked = await body(await ownerBlocked.POST(jsonRequest(`/api/owner/places/${place.id}/blocked`, { date: "2030-05-05", reason: "Holiday" }), ctx(place.id)));
    expect(blocked.status).toBe(201);
    const dup = await ownerBlocked.POST(jsonRequest(`/api/owner/places/${place.id}/blocked`, { date: "2030-05-05" }), ctx(place.id));
    expect(dup.status).toBe(400);
  });
});

describe("registration & login security", () => {
  it("registers with a hashed password and normalized email", async () => {
    const r = await register.POST(jsonRequest("/api/register", { name: "Asha", email: " Asha@Example.com ", password: "Secur3pass" }));
    expect(r.status).toBe(201);
    const u = await prisma.user.findUniqueOrThrow({ where: { email: "asha@example.com" } });
    expect(u.role).toBe("CUSTOMER");
    expect(u.passwordHash).not.toContain("Secur3pass");
    expect(await bcrypt.compare("Secur3pass", u.passwordHash!)).toBe(true);
  });

  it("cannot self-register as owner (role is ignored)", async () => {
    await register.POST(jsonRequest("/api/register", { name: "Eve", email: "eve@x.com", password: "Secur3pass", role: "OWNER" }));
    expect((await prisma.user.findUniqueOrThrow({ where: { email: "eve@x.com" } })).role).toBe("CUSTOMER");
  });

  it("rejects weak passwords, bad emails and HTML names", async () => {
    for (const b of [
      { name: "Al", email: "a@x.com", password: "password" },
      { name: "Al", email: "a@x.com", password: "12345678" },
      { name: "Al", email: "not-an-email", password: "Secur3pass" },
      { name: "<img src=x>", email: "a@x.com", password: "Secur3pass" },
    ]) expect((await register.POST(jsonRequest("/api/register", b))).status).toBe(400);
  });

  it("rate-limits registrations per IP", async () => {
    const statuses = [];
    for (let i = 0; i < 7; i++) statuses.push((await register.POST(jsonRequest("/api/register", { name: "User", email: `r${i}@x.com`, password: "Secur3pass" }))).status);
    expect(statuses.slice(0, 5).every((s) => s === 201)).toBe(true);
    expect(statuses[5]).toBe(429);
  });

  it("login: correct password works, wrong/unknown fail, then gets rate-limited", async () => {
    const { verifyCredentials } = await import("@/lib/auth");
    const u = await makeUser("CUSTOMER", { email: "login@x.com" });
    expect(await verifyCredentials("LOGIN@x.com", PASSWORD, "1.1.1.1")).toMatchObject({ id: u.id });
    expect(await verifyCredentials("login@x.com", "wrong", "1.1.1.1")).toBeNull();
    expect(await verifyCredentials("ghost@x.com", "wrong", "1.1.1.1")).toBeNull();
    let error: Error | null = null;
    for (let i = 0; i < 12 && !error; i++) {
      try {
        await verifyCredentials("login@x.com", "wrong", "2.2.2.2");
      } catch (e) {
        error = e as Error;
      }
    }
    expect(error?.message).toBe("TooManyAttempts");
  });

  it("session is revoked after a password change (sessionVersion)", async () => {
    const { authOptions } = await import("@/lib/auth");
    const u = await makeUser("CUSTOMER", { email: "sv@x.com" });
    const jwt = authOptions.callbacks!.jwt!;
    const token = await jwt({ token: {}, user: { id: u.id, email: u.email } } as never);
    expect(token.id).toBe(u.id);
    await prisma.user.update({ where: { id: u.id }, data: { sessionVersion: { increment: 1 } } });
    const later = await jwt({ token: { ...token, checkedAt: 0 } } as never);
    expect(later.id).toBeUndefined();
  });

  it("redirect callback never leaves the site", async () => {
    const { authOptions } = await import("@/lib/auth");
    const redirect = authOptions.callbacks!.redirect!;
    const base = "http://localhost:3000";
    expect(await redirect({ url: "/dashboard", baseUrl: base })).toBe(`${base}/dashboard`);
    expect(await redirect({ url: "https://evil.com/phish", baseUrl: base })).toBe(base);
    expect(await redirect({ url: "//evil.com", baseUrl: base })).toBe(base);
  });
});

describe("password reset", () => {
  async function requestToken(email: string) {
    sentMail.length = 0;
    await forgot.POST(jsonRequest("/api/forgot-password", { email }));
    const m = sentMail.find((x) => x.to === email);
    return m?.body.match(/token=([a-f0-9]{64})/)?.[1];
  }

  it("does not reveal whether an email exists", async () => {
    await makeUser("CUSTOMER", { email: "known@x.com" });
    const a = await body(await forgot.POST(jsonRequest("/api/forgot-password", { email: "known@x.com" })));
    const b = await body(await forgot.POST(jsonRequest("/api/forgot-password", { email: "unknown@x.com" })));
    expect(a).toEqual(b);
  });

  it("stores only a hash of the token; token works once; old sessions are revoked", async () => {
    const u = await makeUser("CUSTOMER", { email: "reset@x.com" });
    const token = (await requestToken("reset@x.com"))!;
    expect(token).toBeTruthy();
    const row = await prisma.passwordResetToken.findFirstOrThrow({ where: { userId: u.id } });
    expect(row.tokenHash).not.toBe(token);

    const ok1 = await reset.POST(jsonRequest("/api/reset-password", { token, password: "N3wPassword" }));
    expect(ok1.status).toBe(200);
    const after = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(await bcrypt.compare("N3wPassword", after.passwordHash!)).toBe(true);
    expect(after.sessionVersion).toBe(1);

    const again = await reset.POST(jsonRequest("/api/reset-password", { token, password: "Another1pass" }));
    expect(again.status).toBe(400);
  });

  it("only the newest link works, and expired links fail", async () => {
    await makeUser("CUSTOMER", { email: "two@x.com" });
    const first = (await requestToken("two@x.com"))!;
    const second = (await requestToken("two@x.com"))!;
    expect((await reset.POST(jsonRequest("/api/reset-password", { token: first, password: "N3wPassword" }))).status).toBe(400);
    await prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await reset.POST(jsonRequest("/api/reset-password", { token: second, password: "N3wPassword" }))).status).toBe(400);
  });

  it("escapes the user's name in the email", async () => {
    await prisma.user.create({ data: { name: "<script>x</script>", email: "xss@x.com", passwordHash: "x" } });
    sentMail.length = 0;
    await forgot.POST(jsonRequest("/api/forgot-password", { email: "xss@x.com" }));
    expect(sentMail[0].body).toContain("&lt;script&gt;");
    expect(sentMail[0].body).not.toContain("<script>");
  });
});

describe("profile", () => {
  it("requires the current password to change it, and revokes sessions after", async () => {
    const u = await makeUser();
    setSessionUser(u);
    const wrong = await profile.PATCH(jsonRequest("/api/profile", { name: "New Name", currentPassword: "nope", newPassword: "Br4ndNewPass" }, { method: "PATCH" }));
    expect(wrong.status).toBe(400);
    const right = await body(await profile.PATCH(jsonRequest("/api/profile", { name: "New Name", currentPassword: PASSWORD, newPassword: "Br4ndNewPass" }, { method: "PATCH" })));
    expect(right).toEqual({ status: 200, json: { passwordChanged: true } });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).sessionVersion).toBe(1);
  });

  it("cannot escalate role via the profile endpoint", async () => {
    const u = await makeUser();
    setSessionUser(u);
    await profile.PATCH(jsonRequest("/api/profile", { name: "Mallory", role: "OWNER", email: "owner@x.com" }, { method: "PATCH" }));
    const after = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(after.role).toBe("CUSTOMER");
    expect(after.email).toBe(u.email);
  });
});

describe("booking & payment endpoints", () => {
  it("full happy path: hold → verify signature → cancel ticket", async () => {
    const place = await makePlace({ pricePaise: 20000 });
    const c = await makeUser();
    setSessionUser(c);
    const hold = await body(await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: futureSlots(place, 3, 2), notes: "hi" })));
    expect(hold.status).toBe(200);
    expect(hold.json).toMatchObject({ amount: 40000, currency: "INR" });
    expect(hold.json).not.toHaveProperty("keySecret");

    const sig = sign("test_key_secret", `${hold.json.orderId}|pay_ok`);
    const v = await body(await verify.POST(jsonRequest("/api/payments/verify", { razorpay_order_id: hold.json.orderId, razorpay_payment_id: "pay_ok", razorpay_signature: sig })));
    expect(v.status).toBe(200);
    const bs = await prisma.booking.findMany({ where: { paymentId: hold.json.paymentId } });
    expect(bs.every((b) => b.status === "CONFIRMED")).toBe(true);

    const t = await body(await cancel.POST(jsonRequest(`/api/bookings/${bs[0].id}/cancel`, { reason: "Change of plans" }), ctx(bs[0].id)));
    expect(t.json).toMatchObject({ refundPercent: 70, refundPaise: 14000 });
  });

  it("rejects a forged checkout signature", async () => {
    const place = await makePlace();
    const c = await makeUser();
    setSessionUser(c);
    const hold = await body(await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: futureSlots(place, 3, 1) })));
    const forged = sign("wrong_secret", `${hold.json.orderId}|pay_x`);
    const v = await verify.POST(jsonRequest("/api/payments/verify", { razorpay_order_id: hold.json.orderId, razorpay_payment_id: "pay_x", razorpay_signature: forged }));
    expect(v.status).toBe(400);
    expect(await prisma.booking.count({ where: { status: "CONFIRMED" } })).toBe(0);
  });

  it("rejects malformed and oversized bodies", async () => {
    setSessionUser(await makeUser());
    expect((await bookings.POST(jsonRequest("/api/bookings", "{not json"))).status).toBe(400);
    expect((await bookings.POST(jsonRequest("/api/bookings", { placeId: "x", startAts: [] }))).status).toBe(400);
    const huge = JSON.stringify({ placeId: "x", startAts: ["a"], notes: "x".repeat(70_000) });
    expect((await bookings.POST(jsonRequest("/api/bookings", huge))).status).toBe(413);
  });

  it("rate-limits booking attempts per customer", async () => {
    const place = await makePlace();
    setSessionUser(await makeUser());
    const statuses = [];
    for (let i = 0; i < 17; i++) statuses.push((await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: ["2000-01-01T00:00:00Z"] }))).status);
    expect(statuses).toContain(429);
  });

  it("slots API validates the date and hides inactive places", async () => {
    const place = await makePlace();
    const inactive = await makePlace({ isActive: false });
    expect((await slotsApi.GET(jsonRequest(`/api/places/${place.id}/slots?date=bad`), ctx(place.id))).status).toBe(400);
    expect((await slotsApi.GET(jsonRequest(`/api/places/${inactive.id}/slots?date=2030-01-01`), ctx(inactive.id))).status).toBe(404);
    const ok = await body(await slotsApi.GET(jsonRequest(`/api/places/${place.id}/slots?date=${futureSlots(place, 2, 1)[0].slice(0, 10)}`), ctx(place.id)));
    expect(ok.json.slots.length).toBeGreaterThan(0);
  });

  it("unexpected errors return a generic 500 without internals", async () => {
    const c = await makeUser();
    setSessionUser(c);
    const place = await makePlace();
    rzp.orders.create.mockImplementationOnce(() => { throw new TypeError("Cannot read secret_config of undefined"); });
    const r = await body(await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: futureSlots(place, 3, 1) })));
    expect(r.status).toBe(502);
    expect(JSON.stringify(r.json)).not.toContain("secret_config");
  });
});

describe("Razorpay webhook", () => {
  const send = (payload: object, secret = "test_webhook_secret") => {
    const raw = JSON.stringify(payload);
    return webhook.POST(new Request("http://localhost:3000/api/payments/webhook", { method: "POST", headers: { "x-razorpay-signature": sign(secret, raw) }, body: raw }));
  };

  it("confirms the order on payment.captured with a valid signature", async () => {
    const place = await makePlace({ pricePaise: 15000 });
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    const res = await send({ event: "payment.captured", payload: { payment: { entity: { id: "pay_wh", order_id: r.orderId, amount: 15000, currency: "INR" } } } });
    expect(res.status).toBe(200);
    expect((await prisma.booking.findFirstOrThrow({ where: { paymentId: r.payment.id } })).status).toBe("CONFIRMED");
  });

  it("rejects an invalid signature", async () => {
    const res = await send({ event: "payment.captured" }, "attacker_secret");
    expect(res.status).toBe(400);
  });

  it("ignores events whose amount doesn't match the order", async () => {
    const place = await makePlace({ pricePaise: 15000 });
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    await send({ event: "payment.captured", payload: { payment: { entity: { id: "pay_cheap", order_id: r.orderId, amount: 100, currency: "INR" } } } });
    expect((await prisma.booking.findFirstOrThrow({ where: { paymentId: r.payment.id } })).status).toBe("PENDING");
  });

  it("marks payment.failed and is safe for unknown orders", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    await send({ event: "payment.failed", payload: { payment: { entity: { id: "pay_f", order_id: r.orderId } } } });
    expect((await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } })).status).toBe("FAILED");
    expect((await send({ event: "payment.captured", payload: { payment: { entity: { id: "p", order_id: "order_unknown", amount: 1 } } } })).status).toBe(200);
  });
});

describe("contact form", () => {
  it("stores valid messages, silently drops honeypot spam, rate-limits", async () => {
    const msg = { name: "Ravi", email: "ravi@x.com", subject: "Hello there", message: "Is parking available nearby?" };
    expect((await contact.POST(jsonRequest("/api/contact", msg))).status).toBe(201);
    expect((await contact.POST(jsonRequest("/api/contact", { ...msg, website: "http://spam" }))).status).toBe(201);
    expect(await prisma.contactMessage.count()).toBe(1);
    const statuses = [];
    for (let i = 0; i < 5; i++) statuses.push((await contact.POST(jsonRequest("/api/contact", msg))).status);
    expect(statuses).toContain(429);
  });
});
