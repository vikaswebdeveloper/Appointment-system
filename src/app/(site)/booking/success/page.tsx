import { CalendarDays, ChevronRight, Clock, MapPin, Receipt } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnimatedCheck } from "@/components/booking/animated-check";
import { AutoRefresh } from "@/components/booking/auto-refresh";
import { Reveal } from "@/components/motion";
import { StatusBadge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { displayStatus } from "@/lib/booking";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { fmtDate, fmtTime, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const user = await requireUser("/account/bookings");
  const { payment: paymentId } = await searchParams;
  if (!paymentId) notFound();
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { bookings: { include: { place: true }, orderBy: { startAt: "asc" } } },
  });
  if (!payment || payment.customerId !== user.id || payment.bookings.length === 0) notFound();

  const processing = payment.bookings.some((b) => b.status === "PENDING");
  const place = payment.bookings[0].place;
  const confirmed = payment.bookings.filter((b) => b.status !== "PENDING" && b.status !== "EXPIRED" && b.status !== "CANCELLED").length;

  return (
    <div className="mx-auto max-w-xl px-4 pb-10 pt-6 text-center">
      {processing && <AutoRefresh />}
      <AnimatedCheck />
      <Reveal>
        <h1 className="mt-6 text-4xl">{processing ? "Confirming your payment…" : "You're booked"}</h1>
        <p className="mt-3 text-muted-foreground">
          {processing ? "This usually takes a few seconds. This page refreshes automatically." : `${confirmed} slot${confirmed === 1 ? "" : "s"} confirmed. A confirmation has been sent to your email.`}
        </p>
      </Reveal>
      <Reveal delay={0.05}>
        <div className="mt-8 rounded-lg border border-border bg-card p-6 text-left">
          <h2 className="text-2xl">{place.name}</h2>
          {place.address && (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {place.address}
            </p>
          )}
          <div className="my-4 border-t border-dashed border-border" />
          <ul className="space-y-2">
            {payment.bookings.map((b) => (
              <li key={b.id}>
                <Link href={`/account/bookings/${b.id}`} className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/40">
                  <div className="min-w-0 flex-1 space-y-1 text-sm">
                    <p className="flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4 text-muted-foreground" />
                      {fmtDate(b.startAt)}
                    </p>
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      {fmtTime(b.startAt)} - {fmtTime(b.endAt)} · {b.code}
                    </p>
                  </div>
                  <StatusBadge status={displayStatus(b)} />
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-center gap-2 text-sm">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            Paid <strong>{formatINR(payment.amountPaise)}</strong>
          </p>
          {payment.refundedPaise > 0 && <p className="mt-1 text-sm text-muted-foreground">{formatINR(payment.refundedPaise)} refunded automatically for slots that were no longer available.</p>}
        </div>
      </Reveal>
      <div className="mt-8 flex justify-center gap-3">
        <LinkButton href="/account/bookings">My bookings</LinkButton>
        <LinkButton href={`/places/${place.slug}`} variant="outline">
          Book more
        </LinkButton>
      </div>
    </div>
  );
}
