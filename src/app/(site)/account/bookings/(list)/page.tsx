import type { Metadata } from "next";
import { BookingsTabs, type BookingRow } from "@/components/account/bookings-tabs";
import { Reveal } from "@/components/motion";
import { displayStatus, expireStaleHolds } from "@/lib/booking";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { fmtDate, fmtTime, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My bookings" };

export default async function MyBookingsPage() {
  const user = await requireUser("/account/bookings");
  await expireStaleHolds();
  const bookings = await prisma.booking.findMany({
    where: { customerId: user.id, status: { not: "EXPIRED" } },
    include: { place: true },
    orderBy: { startAt: "desc" },
  });
  const now = new Date();
  const rows: BookingRow[] = bookings.map((b) => ({
    id: b.id,
    code: b.code,
    placeName: b.place.name,
    category: b.place.category,
    date: fmtDate(b.startAt, "EEE d MMM yyyy"),
    time: `${fmtTime(b.startAt)} - ${fmtTime(b.endAt)}`,
    amount: formatINR(b.amountPaise),
    status: displayStatus(b),
    group: b.status === "CANCELLED" ? "cancelled" : b.endAt < now ? "past" : "upcoming",
  }));
  const upcoming = rows.filter((r) => r.group === "upcoming").reverse();
  const others = rows.filter((r) => r.group !== "upcoming");
  return (
    <div className="mx-auto max-w-4xl px-4 pb-10 pt-6">
      <Reveal>
        <h1 className="text-4xl sm:text-5xl">My bookings</h1>
        <p className="mt-2 text-muted-foreground">Hi {user.name?.split(" ")[0]}, here are all your appointments.</p>
      </Reveal>
      <div className="mt-8">
        <BookingsTabs rows={[...upcoming, ...others]} />
      </div>
    </div>
  );
}
