import { Ticket } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { TicketActions } from "@/components/dashboard/ticket-actions";
import { Stagger, StaggerItem } from "@/components/motion";
import { StatusBadge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";
import { cn, fmtDate, fmtTime, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Cancellations" };

export default async function TicketsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  // each page checks access itself: layouts are not re-run on client navigation
  await requireOwner();
  const { show } = await searchParams;
  const resolved = show === "resolved";
  const tickets = await prisma.cancellationTicket.findMany({
    where: resolved ? { status: { not: "OPEN" } } : { status: "OPEN" },
    orderBy: { createdAt: resolved ? "desc" : "asc" },
    take: 100,
    include: { booking: { include: { place: true, payment: true } }, customer: true },
  });

  const tab = (key: string, text: string, active: boolean) => (
    <a href={`/dashboard/tickets?show=${key}`} aria-current={active ? "page" : undefined} className={cn("rounded-lg px-4 py-2 text-sm font-medium transition-colors", active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
      {text}
    </a>
  );

  return (
    <div>
      <PageHeader title="Cancellation tickets" description="Approve to refund the customer through Razorpay (70% if raised more than 1 hour before the slot, otherwise 50%)." />
      <div className="mb-6 flex gap-2">
        {tab("open", "Open", !resolved)}
        {tab("resolved", "Resolved", resolved)}
      </div>
      {tickets.length === 0 ? (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-border p-16 text-muted-foreground">
          <Ticket className="h-8 w-8" />
          <p className="mt-2 text-sm">{resolved ? "No resolved tickets yet" : "No open tickets"}</p>
        </div>
      ) : (
        <Stagger when="mount" className="space-y-4">
          {tickets.map((t) => (
            <StaggerItem key={t.id}>
              <article data-ticket={t.booking.code} className="rounded-lg border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono">{t.booking.code}</span>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="mt-2 font-medium">
                      {t.customer.name} · {t.customer.email}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t.booking.place.name} · {fmtDate(t.booking.startAt)} at {fmtTime(t.booking.startAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">
                      Refund ({t.refundPercent}% of {formatINR(t.booking.amountPaise)})
                    </p>
                    <p className="font-display text-3xl">{formatINR(t.refundPaise)}</p>
                  </div>
                </div>
                <div className="mt-4 rounded-lg bg-muted/60 p-4 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Reason</p>
                  <p className="mt-1">{t.reason}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Raised {fmtDate(t.createdAt, "d MMM yyyy, h:mm a")}
                    {t.resolvedAt ? ` · resolved ${fmtDate(t.resolvedAt, "d MMM yyyy, h:mm a")}` : ""}
                  </p>
                  {t.ownerNote && <p className="mt-2 text-muted-foreground">Your note: {t.ownerNote}</p>}
                </div>
                {t.status === "OPEN" && (
                  <div className="mt-4">
                    <TicketActions ticketId={t.id} code={t.booking.code} refundPaise={t.refundPaise} percent={t.refundPercent} />
                  </div>
                )}
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}
