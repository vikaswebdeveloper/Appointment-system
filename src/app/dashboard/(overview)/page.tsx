import { CalendarRange, CalendarX2, Mail, Phone, Ticket } from "lucide-react";
import Link from "next/link";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { ArrowRight } from "lucide-react";
import { OverviewCharts, type ChartPlace, type ChartRecord, type DayBucket } from "@/components/dashboard/charts";
import { FailedEmails } from "@/components/dashboard/failed-emails";
import { PendingRefunds } from "@/components/dashboard/pending-refunds";
import { StatCard } from "@/components/dashboard/stat-card";
import { LinkButton } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";
import { Scribble } from "@/components/motion";
import { REFUND_PENDING_NOTE, displayStatus, expireStaleHolds } from "@/lib/booking";
import { BUSINESS_TZ } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";
import { addDaysToDateString, todayInTz } from "@/lib/slots";
import { fmtDate, fmtTime, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  // each page checks access itself: layouts are not re-run on client navigation
  const user = await requireOwner();
  await expireStaleHolds();

  const now = new Date();
  const today = todayInTz();
  const hour = Number(formatInTimeZone(now, BUSINESS_TZ, "H"));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = user.name?.split(" ")[0] || "there";

  const dayStart = fromZonedTime(`${today}T00:00:00`, BUSINESS_TZ);
  const dayEnd = fromZonedTime(`${addDaysToDateString(today, 1)}T00:00:00`, BUSINESS_TZ);
  const since = new Date(now.getTime() - 91 * 86_400_000);

  const [failedEmails, failedTotal, pendingRefunds, chartRows, todays, upcoming, openTickets, places] = await Promise.all([
    prisma.emailOutbox.findMany({ where: { status: "FAILED" }, orderBy: { updatedAt: "desc" }, take: 5 }),
    prisma.emailOutbox.count({ where: { status: "FAILED" } }),
    prisma.booking.findMany({
      where: { status: "CANCELLED", notes: { startsWith: REFUND_PENDING_NOTE } },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: { customer: true, place: true, payment: true },
    }),
    prisma.booking.findMany({
      where: { payment: { paidAt: { gte: since } }, status: { notIn: ["PENDING", "EXPIRED"] } },
      include: { payment: true, ticket: true },
    }),
    prisma.booking.findMany({
      where: { status: { in: ["CONFIRMED", "CANCEL_REQUESTED"] }, startAt: { gte: dayStart, lt: dayEnd } },
      orderBy: { startAt: "asc" },
      include: { customer: true, place: true },
    }),
    prisma.booking.count({ where: { status: "CONFIRMED", startAt: { gt: now } } }),
    prisma.cancellationTicket.count({ where: { status: "OPEN" } }),
    prisma.place.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true } }),
  ]);

  const records: ChartRecord[] = chartRows.map((b) => {
    const refund = b.ticket?.status === "APPROVED" ? b.ticket.refundPaise : b.status === "CANCELLED" && !b.ticket ? b.amountPaise : 0;
    return { day: formatInTimeZone(b.payment!.paidAt!, BUSINESS_TZ, "yyyy-MM-dd"), status: displayStatus(b), placeId: b.placeId, net: (b.amountPaise - refund) / 100 };
  });
  const days: DayBucket[] = Array.from({ length: 90 }, (_, i) => {
    const day = addDaysToDateString(today, i - 89);
    return { day, label: new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }) };
  });
  const chartPlaces: ChartPlace[] = places.map((p, i) => ({ id: p.id, name: p.name, colorIndex: i % 8 }));

  const monthStart = `${today.slice(0, 8)}01`;
  const revenue = Math.round(records.filter((r) => r.day >= monthStart).reduce((s, r) => s + r.net, 0));

  return (
    <div className="space-y-6">
      <section className="rounded-lg bg-band p-8 text-white sm:p-10">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/70">
          <span aria-hidden className="h-0.5 w-5 rounded-full bg-accent" />
          {formatInTimeZone(now, BUSINESS_TZ, "EEEE, d MMMM")}
        </p>
        <h1 className="mt-4 text-4xl font-bold sm:text-5xl">
          {greeting}, <Scribble>{firstName}</Scribble>
        </h1>
        <p className="mt-3 text-white/70">
          {todays.length === 0 ? "No appointments today." : `${todays.length} appointment${todays.length === 1 ? "" : "s"} on today's schedule.`}{" "}
          {openTickets > 0 ? `${openTickets} cancellation ticket${openTickets === 1 ? " is" : "s are"} waiting for your review.` : "No cancellation tickets waiting."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {openTickets > 0 && (
            <LinkButton href="/dashboard/tickets" variant="accent">
              <Ticket className="h-4 w-4" />
              Review tickets
            </LinkButton>
          )}
          <LinkButton href="/dashboard/bookings" className="bg-white/10 text-white hover:bg-white/20">
            <CalendarRange className="h-4 w-4" />
            All bookings
          </LinkButton>
        </div>
      </section>

      <PendingRefunds
        items={pendingRefunds.map((b) => ({ id: b.id, customer: b.customer.name, place: b.place.name, code: b.code, paymentId: b.payment?.razorpayPaymentId ?? null, amount: formatINR(b.amountPaise) }))}
      />
      <FailedEmails
        total={failedTotal}
        items={failedEmails.map((e) => ({ id: e.id, subject: e.subject, to: e.to, when: fmtDate(e.updatedAt, "d MMM, h:mm a"), error: e.lastError, attempts: e.attempts }))}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} label="Today's appointments" value={todays.length} icon="calendar" hint="Confirmed for today" />
        <StatCard index={1} label="Revenue this month" value={revenue} prefix="₹" icon="rupee" hint="Net of refunds" />
        <StatCard index={2} label="Upcoming bookings" value={upcoming} icon="check" hint="Confirmed, not started" />
        <StatCard index={3} label="Open cancellation tickets" value={openTickets} icon="ticket" hint={openTickets > 0 ? "Waiting for your review" : "All caught up"} />
      </div>

      <OverviewCharts records={records} days={days} places={chartPlaces} today={today} />

      <section className="rounded-lg border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-bold">Today&apos;s schedule</h3>
          <Link href="/dashboard/bookings" className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
            All bookings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {todays.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-muted-foreground">
            <CalendarX2 className="h-8 w-8" />
            <p className="mt-2 text-sm">No appointments today</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {todays.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-4 py-3">
                <span className="w-20 font-mono text-sm">{fmtTime(b.startAt)}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{b.customer.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {b.place.name} · {b.code}
                  </p>
                </div>
                <div className="min-w-0 max-w-48 text-sm">
                  {b.customer.phone ? (
                    <a href={`tel:${b.customer.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 hover:underline">
                      <Phone className="h-3.5 w-3.5" />
                      {b.customer.phone}
                    </a>
                  ) : (
                    <Tooltip side="top" content={b.customer.email} className="max-w-full">
                      <a href={`mailto:${b.customer.email}`} className="inline-flex max-w-full items-center gap-1.5 hover:underline">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{b.customer.email}</span>
                      </a>
                    </Tooltip>
                  )}
                </div>
                <span className="font-semibold">{formatINR(b.amountPaise)}</span>
                <StatusBadge status={b.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
