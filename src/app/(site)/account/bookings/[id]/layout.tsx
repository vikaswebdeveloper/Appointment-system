import { notFound } from "next/navigation";
import { getBookingDetail } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export default async function BookingLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/account/bookings/${id}`);
  const booking = await getBookingDetail(id);
  if (!booking || (booking.customerId !== user.id && user.role !== "OWNER")) notFound();
  return <>{children}</>;
}
