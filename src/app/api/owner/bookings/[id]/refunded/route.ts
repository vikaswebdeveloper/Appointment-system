import { prisma } from "@/lib/prisma";
import { fail, handle, ok, ownerOrThrow } from "@/lib/api";
import { REFUND_PENDING_NOTE } from "@/lib/booking";

/** Owner: a failed automatic refund was paid back by hand from the Razorpay dashboard. */
export function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const b = await prisma.booking.findUnique({ where: { id }, include: { payment: true } });
    if (!b || !b.notes?.startsWith(REFUND_PENDING_NOTE)) return fail("Not found", 404);
    // Claim first so a double click cannot count the refund twice.
    const claimed = await prisma.booking.updateMany({
      where: { id, notes: b.notes },
      data: { notes: "Refunded manually: this slot was taken after the payment hold expired." },
    });
    if (claimed.count === 0) return fail("Already marked as refunded", 409);
    if (b.payment) {
      const refunded = b.payment.refundedPaise + b.amountPaise;
      await prisma.payment.update({
        where: { id: b.payment.id },
        data: { refundedPaise: refunded, status: refunded >= b.payment.amountPaise ? "REFUNDED" : "PARTIALLY_REFUNDED" },
      });
    }
    return ok();
  });
}
