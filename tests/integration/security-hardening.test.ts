import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { rzp, setSessionUser } from "../helpers/integration-setup";
import { ctx, futureSlots, jsonRequest, makePlace, makeUser, resetDb } from "../helpers/factories";
import { prisma } from "@/lib/prisma";
import { confirmPaidOrder, createHoldAndOrder, expireStaleHolds, REFUND_PENDING_NOTE } from "@/lib/booking";
import { readBodyCapped } from "@/lib/api";
import { verifyCheckoutSignature } from "@/lib/razorpay";
import { resetRateLimits } from "@/lib/security";
import { authOptions } from "@/lib/auth";
import { bookingCode } from "@/lib/utils";
import * as live from "@/app/api/live/route";
import * as register from "@/app/api/register/route";
import * as bookings from "@/app/api/bookings/route";
import * as webhook from "@/app/api/payments/webhook/route";
import * as refunded from "@/app/api/owner/bookings/[id]/refunded/route";

beforeEach(async () => {
  await resetDb();
  resetRateLimits();
  setSessionUser(null);
  rzp.payments.refund.mockClear();
});

/** A request body sent in chunks with no Content-Length header. */
function chunkedRequest(url: string, totalBytes: number, headers: Record<string, string> = {}) {
  let sent = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(c) {
      if (sent >= totalBytes) return c.close();
      const n = Math.min(16 * 1024, totalBytes - sent);
      sent += n;
      c.enqueue(new Uint8Array(n).fill(0x61));
    },
  });
  return new Request(url, { method: "POST", body, headers: { origin: "http://localhost:3000", ...headers }, duplex: "half" } as RequestInit);
}

describe("request size limits (no Content-Length)", () => {
  it("readBodyCapped stops reading as soon as the cap is passed", async () => {
    await expect(readBodyCapped(chunkedRequest("http://localhost:3000/x", 200_000), 64 * 1024)).rejects.toMatchObject({ status: 413 });
    expect((await readBodyCapped(chunkedRequest("http://localhost:3000/x", 1000), 64 * 1024)).byteLength).toBe(1000);
  });
  it("JSON endpoints answer 413 to an oversized chunked body", async () => {
    const res = await register.POST(chunkedRequest("http://localhost:3000/api/register", 300_000, { "content-type": "application/json" }));
    expect(res.status).toBe(413);
  });
  it("the webhook answers 413 to an oversized chunked body", async () => {
    const res = await webhook.POST(chunkedRequest("http://localhost:3000/api/payments/webhook", 400_000));
    expect(res.status).toBe(413);
  });
});

describe("payment signature", () => {
  it("fails closed when the Razorpay secret is not configured", () => {
    const saved = process.env.RAZORPAY_KEY_SECRET;
    try {
      delete process.env.RAZORPAY_KEY_SECRET;
      // Anyone can compute an HMAC with an empty key; before the fix this signature was accepted.
      const forged = crypto.createHmac("sha256", "").update("order_1|pay_1").digest("hex");
      expect(verifyCheckoutSignature("order_1", "pay_1", forged)).toBe(false);
    } finally {
      process.env.RAZORPAY_KEY_SECRET = saved;
    }
  });
});

describe("live updates (SSE) connection limits", () => {
  const streams: AbortController[] = [];
  afterEach(() => streams.splice(0).forEach((c) => c.abort()));
  const open = (ip: string) => {
    const c = new AbortController();
    streams.push(c);
    return live.GET(new Request("http://localhost:3000/api/live?place=abcdefgh12", { headers: { "x-forwarded-for": ip }, signal: c.signal }));
  };

  it("allows a few streams per IP, refuses more, and frees a slot when one closes", async () => {
    const ok = [];
    for (let i = 0; i < 6; i++) ok.push((await open("203.0.113.7")).status);
    expect(ok.every((s) => s === 200)).toBe(true);
    expect((await open("203.0.113.7")).status).toBe(429);
    expect((await open("203.0.113.8")).status).toBe(200); // other clients are unaffected
    streams[0].abort();
    await new Promise((r) => setTimeout(r, 10));
    expect((await open("203.0.113.7")).status).toBe(200);
  });
});

describe("booking holds per IP", () => {
  it("many accounts from one IP cannot keep creating holds", async () => {
    const place = await makePlace({ capacity: 500 });
    const slots = futureSlots(place, 3, 10);
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const u = await makeUser("CUSTOMER", { email: `bulk${i}@x.com` });
      setSessionUser({ id: u.id, name: u.name, email: u.email, role: "CUSTOMER" });
      for (const s of slots) {
        const res = await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: [s] }, { headers: { "x-forwarded-for": "198.51.100.9" } }));
        statuses.push(res.status);
      }
    }
    expect(statuses.filter((s) => s === 200)).toHaveLength(40);
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThan(0);
  }, 600_000); // ~45 sequential holds: slow against a remote database
});

describe("failed automatic refund", () => {
  async function lateTakenPayment() {
    const place = await makePlace({ pricePaise: 30000 });
    const [a, b] = [await makeUser(), await makeUser()];
    const slot = futureSlots(place, 3, 1);
    const r = await createHoldAndOrder(place.id, slot, a.id);
    await prisma.booking.updateMany({ data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    await expireStaleHolds();
    const other = await createHoldAndOrder(place.id, slot, b.id);
    await confirmPaidOrder(other.orderId, "pay_b");
    return r;
  }

  it("is recorded for the owner instead of being lost, and can be marked refunded once", async () => {
    const r = await lateTakenPayment();
    rzp.payments.refund.mockRejectedValueOnce(new Error("Razorpay unavailable"));
    await confirmPaidOrder(r.orderId, "pay_a");

    const b = await prisma.booking.findFirstOrThrow({ where: { paymentId: r.payment.id } });
    expect(b.status).toBe("CANCELLED");
    expect(b.notes?.startsWith(REFUND_PENDING_NOTE)).toBe(true);
    expect((await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } })).status).toBe("PAID");

    // customers cannot mark it
    const cust = await makeUser();
    setSessionUser({ id: cust.id, name: cust.name, email: cust.email, role: "CUSTOMER" });
    expect((await refunded.POST(jsonRequest(`/api/owner/bookings/${b.id}/refunded`, {}), ctx(b.id))).status).toBe(403);

    const owner = await makeUser("OWNER");
    setSessionUser({ id: owner.id, name: owner.name, email: owner.email, role: "OWNER" });
    const [first, second] = await Promise.all([
      refunded.POST(jsonRequest(`/api/owner/bookings/${b.id}/refunded`, {}), ctx(b.id)),
      refunded.POST(jsonRequest(`/api/owner/bookings/${b.id}/refunded`, {}), ctx(b.id)),
    ]);
    expect([first.status, second.status].sort()).toEqual([200, 409]);
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } });
    expect(p).toMatchObject({ refundedPaise: 30000, status: "REFUNDED" });
  });

  it("the endpoint refuses bookings that do not need a manual refund", async () => {
    const owner = await makeUser("OWNER");
    setSessionUser({ id: owner.id, name: owner.name, email: owner.email, role: "OWNER" });
    const place = await makePlace();
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    const id = r.bookings[0].id;
    expect((await refunded.POST(jsonRequest(`/api/owner/bookings/${id}/refunded`, {}), ctx(id))).status).toBe(404);
  });
});

describe("Google sign-in rules", () => {
  const signIn = authOptions.callbacks!.signIn!;
  const google = (email: string, verified?: boolean) =>
    signIn({ user: { id: "g", email, name: "G" }, account: { provider: "google", type: "oauth", providerAccountId: "g" }, profile: { email_verified: verified } as never } as never);

  it("requires a verified email (missing flag is refused)", async () => {
    expect(await google("new@x.com", undefined)).toBe(false);
    expect(await google("new@x.com", false)).toBe(false);
    expect(await google("new@x.com", true)).toBe(true);
  });
  it("never signs in the owner through Google", async () => {
    const owner = await makeUser("OWNER", { email: "boss@x.com" });
    expect(await google(owner.email, true)).toBe("/login?error=OwnerPasswordOnly");
  });
});

describe("hardening guards", () => {
  it("every dashboard page checks the owner role itself", () => {
    const root = path.join(process.cwd(), "src/app/dashboard");
    const pages: string[] = [];
    const walk = (d: string) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name === "page.tsx" && pages.push(path.join(d, e.name))));
    walk(root);
    expect(pages.length).toBeGreaterThan(5);
    for (const p of pages) expect(fs.readFileSync(p, "utf8"), p).toMatch(/await requireOwner\(\)/);
  });
  it("booking codes keep their format and use the full alphabet", () => {
    const codes = new Set(Array.from({ length: 2000 }, bookingCode));
    expect(codes.size).toBe(2000);
    for (const c of codes) expect(c).toMatch(/^BK-[A-HJ-NP-Z2-9]{8}$/);
  });
});
