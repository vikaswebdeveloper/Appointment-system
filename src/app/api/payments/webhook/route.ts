import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { confirmPaidOrder } from "@/lib/booking";
import { prisma } from "@/lib/prisma";
import { readBodyCapped } from "@/lib/api";

/**
 * Razorpay webhook (backup path if the browser closes before /verify).
 * Configure in Razorpay Dashboard → Webhooks with events: payment.captured, payment.failed.
 */
export async function POST(req: Request) {
  let raw: string;
  try {
    raw = new TextDecoder().decode(await readBodyCapped(req, 256 * 1024));
  } catch {
    return NextResponse.json({ error: "Too large" }, { status: 413 });
  }
  const signature = req.headers.get("x-razorpay-signature") || "";
  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
  try {
    const event = JSON.parse(raw);
    const entity = event?.payload?.payment?.entity;
    if (event.event === "payment.captured" && entity?.order_id) {
      const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: String(entity.order_id) } });
      // Never confirm if the captured amount/currency doesn't match what we charged.
      if (!payment || Number(entity.amount) !== payment.amountPaise || (entity.currency && entity.currency !== "INR")) {
        console.warn("[webhook] amount/order mismatch, ignoring", entity.order_id);
        return NextResponse.json({ ok: true });
      }
      await confirmPaidOrder(entity.order_id, entity.id);
    } else if (event.event === "payment.failed" && entity?.order_id) {
      await prisma.payment.updateMany({ where: { razorpayOrderId: entity.order_id, status: "CREATED" }, data: { status: "FAILED" } });
    }
  } catch (e) {
    console.error("[webhook]", e);
    // Return 200 for unknown orders so Razorpay doesn't retry forever.
  }
  return NextResponse.json({ ok: true });
}
