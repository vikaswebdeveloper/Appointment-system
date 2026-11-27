import { CalendarDays, Clock, CreditCard, MapPin, StickyNote, Ticket } from "lucide-react";
import { notFound } from "next/navigation";
import { CancelRequest } from "@/components/account/cancel-request";
import { Reveal } from "@/components/motion";
import { StatusBadge } from "@/components/ui/badge";
import { displayStatus, expireStaleHolds } from "@/lib/booking";
import { getBookingDetail } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { fmtDate, fmtTime, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/account/bookings/${id}`);
  await expireStaleHolds();
  const b = await getBookingDetail(id);
  if (!b || (b.customerId !== user.id && user.role !== "OWNER")) notFound();

  const status = displayStatus(b);
  const pay = b.payment;
  const payText = !pay ? "-" : pay.status === "PAID" ? `${formatINR(b.amountPaise)} · Paid` : pay.status.replace("_", " ").toLowerCase();
  const canCancel = b.customerId === user.id && b.status === "CONFIRMED" && b.startAt > new Date();

  const info = [
    { icon: CalendarDays, label: "Date", value: fmtDate(b.startAt) },
    { icon: Clock, label: "Time", value: `${fmtTime(b.startAt)} - ${fmtTime(b.endAt)}` },
    ...(b.place.address ? [{ icon: MapPin, label: "Address", value: b.place.address }] : []),
    { icon: CreditCard, label: "Payment", value: payText },
    ...(b.notes ? [{ icon: StickyNote, label: "Your notes", value: b.notes }] : []),
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-6">
      <Reveal>
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="bg-band p-6 text-white">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-white/70">Booking ID</p>
                <p className="mt-1 font-mono text-2xl">{b.code}</p>
              </div>
              <span className="rounded-full bg-white p-0.5">
                <StatusBadge status={status} />
              </span>
            </div>
            <h1 className="mt-6 text-3xl sm:text-4xl">{b.place.name}</h1>
            <p className="mt-1 text-sm text-white/70">{b.place.category}</p>
          </div>
          <div className="grid gap-5 p-6 sm:grid-cols-2">
            {info.map((i) => (
              <div key={i.label} className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <i.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs text-muted-foreground">{i.label}</p>
                  <p className="font-medium">{i.value}</p>
                </div>
              </div>
            ))}
          </div>
          {b.ticket && (
            <div className="mx-6 mb-6 rounded-lg border border-border bg-muted/50 p-4 text-sm">
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4" />
                <p className="font-semibold">Cancellation ticket</p>
                <StatusBadge status={b.ticket.status} />
              </div>
              <p className="mt-2 text-muted-foreground">Reason: {b.ticket.reason}</p>
              <p className="mt-1 text-muted-foreground">
                {b.ticket.status === "APPROVED" ? "Refund issued" : "Refund if approved"}: <strong className="text-foreground">{formatINR(b.ticket.refundPaise)}</strong> ({b.ticket.refundPercent}%)
              </p>
              {b.ticket.ownerNote && <p className="mt-1 text-muted-foreground">Note from us: {b.ticket.ownerNote}</p>}
            </div>
          )}
          {canCancel && (
            <div className="border-t border-border p-6">
              <CancelRequest bookingId={b.id} startAt={b.startAt.toISOString()} amountPaise={b.amountPaise} />
            </div>
          )}
        </div>
      </Reveal>
    </div>
  );
}
