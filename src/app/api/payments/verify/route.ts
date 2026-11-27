import { z } from "zod";
import { fail, handle, limitOrThrow, ok, parseBody, userOrThrow } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { confirmPaidOrder } from "@/lib/booking";
import { verifyCheckoutSignature } from "@/lib/razorpay";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  razorpay_order_id: z.string().min(1).max(64),
  razorpay_payment_id: z.string().min(1).max(64),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/, "Payment signature verification failed"),
});

export function POST(req: Request) {
  return handle(async () => {
    const user = await userOrThrow();
    limitOrThrow(`verify:${user.id}`, LIMITS.verifyPayment);
    const body = await parseBody(req, schema);
    if (!verifyCheckoutSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
      return fail("Payment signature verification failed", 400);
    }
    const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: body.razorpay_order_id } });
    if (!payment || payment.customerId !== user.id) return fail("Order not found", 404);
    await confirmPaidOrder(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature);
    return ok({ paymentId: payment.id });
  });
}
