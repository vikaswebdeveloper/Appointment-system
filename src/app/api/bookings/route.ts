import { z } from "zod";
import { handle, ipOf, limitOrThrow, ok, parseBody, userOrThrow } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { createHoldAndOrder, BookingError, MAX_SLOTS_PER_ORDER } from "@/lib/booking";
import { prisma } from "@/lib/prisma";
import { HOLD_MINUTES } from "@/lib/config";

const schema = z.object({
  placeId: z.string().min(1).max(40),
  startAts: z.array(z.string().min(1).max(40)).min(1, "Select at least one slot").max(MAX_SLOTS_PER_ORDER, `You can book up to ${MAX_SLOTS_PER_ORDER} slots at a time`),
  notes: z.string().max(500).optional(),
});

export function POST(req: Request) {
  return handle(async () => {
    const user = await userOrThrow();
    if (user.role === "OWNER") throw new BookingError("Owner accounts cannot book. Use a customer account.", 403);
    limitOrThrow(`booking:${user.id}`, LIMITS.createBooking);
    limitOrThrow(`booking:ip:${ipOf(req)}`, LIMITS.createBookingPerIp);
    const { placeId, startAts, notes } = await parseBody(req, schema);
    const { bookings, payment, orderId, place, total } = await createHoldAndOrder(placeId, startAts, user.id);
    if (notes) await prisma.booking.updateMany({ where: { id: { in: bookings.map((b) => b.id) } }, data: { notes } });
    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    return ok({
      paymentId: payment.id,
      bookingCodes: bookings.map((b) => b.code),
      orderId,
      amount: total,
      currency: "INR",
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
      placeName: place.name,
      holdMinutes: HOLD_MINUTES,
      prefill: { name: dbUser?.name, email: dbUser?.email, contact: dbUser?.phone ?? undefined },
    });
  });
}
