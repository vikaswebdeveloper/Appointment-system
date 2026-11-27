import crypto from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { verifyCheckoutSignature, verifyWebhookSignature } from "@/lib/razorpay";

beforeAll(() => {
  process.env.RAZORPAY_KEY_SECRET = "unit_secret";
  process.env.RAZORPAY_WEBHOOK_SECRET = "unit_webhook";
});

const hmac = (secret: string, data: string) => crypto.createHmac("sha256", secret).update(data).digest("hex");

describe("checkout signature", () => {
  it("accepts a valid signature", () => {
    expect(verifyCheckoutSignature("order_1", "pay_1", hmac("unit_secret", "order_1|pay_1"))).toBe(true);
  });
  it("rejects tampered order/payment ids or signature", () => {
    const sig = hmac("unit_secret", "order_1|pay_1");
    expect(verifyCheckoutSignature("order_2", "pay_1", sig)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_2", sig)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", sig.replace(/.$/, (c) => (c === "0" ? "1" : "0")))).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", "short")).toBe(false);
  });
  it("rejects signatures made with another secret", () => {
    expect(verifyCheckoutSignature("order_1", "pay_1", hmac("other", "order_1|pay_1"))).toBe(false);
  });
});

describe("webhook signature", () => {
  const body = JSON.stringify({ event: "payment.captured" });
  it("accepts the exact raw body", () => expect(verifyWebhookSignature(body, hmac("unit_webhook", body))).toBe(true));
  it("rejects a modified body", () => expect(verifyWebhookSignature(body + " ", hmac("unit_webhook", body))).toBe(false));
  it("rejects when no webhook secret is configured", () => {
    const saved = process.env.RAZORPAY_WEBHOOK_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    expect(verifyWebhookSignature(body, hmac("", body))).toBe(false);
    process.env.RAZORPAY_WEBHOOK_SECRET = saved;
  });
});
