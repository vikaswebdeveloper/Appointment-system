import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pagination } from "@/components/dashboard/pagination";
import { StatCard } from "@/components/dashboard/stat-card";
import { Table } from "@/components/dashboard/table";
import { StatusBadge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";
import { fmtDate, formatINR } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payments" };

const PAGE = 25;
const STATUSES = ["PAID", "PARTIALLY_REFUNDED", "REFUNDED", "CREATED", "FAILED"] as const;

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  // each page checks access itself: layouts are not re-run on client navigation
  await requireOwner();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100);
  const status = STATUSES.find((s) => s === sp.status);
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.PaymentWhereInput = {
    status: status ? status : { not: "CREATED" },
    ...(q
      ? {
          OR: [
            { razorpayPaymentId: { contains: q, mode: "insensitive" } },
            { razorpayOrderId: { contains: q, mode: "insensitive" } },
            { bookings: { some: { code: { contains: q, mode: "insensitive" } } } },
            { bookings: { some: { customer: { name: { contains: q, mode: "insensitive" } } } } },
          ],
        }
      : {}),
  };

  const [total, rows, sums] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: { bookings: { include: { customer: true, place: true }, orderBy: { startAt: "asc" } } },
    }),
    prisma.payment.aggregate({ where: { paidAt: { not: null } }, _sum: { amountPaise: true, refundedPaise: true } }),
  ]);
  const gross = sums._sum.amountPaise ?? 0;
  const refunded = sums._sum.refundedPaise ?? 0;

  return (
    <div>
      <PageHeader title="Payments" description="All Razorpay transactions and refunds." />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard index={0} label="Gross collected" value={Math.round(gross / 100)} prefix="₹" icon="rupee" />
        <StatCard index={1} label="Refunded" value={Math.round(refunded / 100)} prefix="₹" icon="ticket" />
        <StatCard index={2} label="Net revenue" value={Math.round((gross - refunded) / 100)} prefix="₹" icon="check" />
      </div>
      <Suspense>
        <FilterBar
          placeholder="Search payment ID, order ID, booking or customer…"
          selects={[{ key: "status", label: "Status", options: [{ value: "", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: s.replace("_", " ").toLowerCase() }))] }]}
        />
      </Suspense>
      <Table
        columns={[{ label: "Date" }, { label: "Customer" }, { label: "Booking" }, { label: "Razorpay IDs" }, { label: "Status" }, { label: "Amount" }]}
        rows={rows.map((p) => {
          const first = p.bookings[0];
          const when = p.paidAt ?? p.createdAt;
          return [
            <div key="a">
              <p>{fmtDate(when, "d MMM yyyy")}</p>
              <p className="text-xs text-muted-foreground">{fmtDate(when, "h:mm a")}</p>
            </div>,
            first?.customer.name ?? "-",
            <div key="c">
              <p className="flex items-center gap-2">
                <span className="font-mono text-xs">{first?.code ?? "-"}</span>
                {p.bookings.length > 1 && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px]">+{p.bookings.length - 1} more</span>}
              </p>
              {first && (
                <p className="text-xs text-muted-foreground">
                  {first.place.name}
                  {p.bookings.length > 1 ? ` · ${p.bookings.length} slots` : ""}
                </p>
              )}
            </div>,
            <div key="d" className="space-y-0.5 font-mono text-[11px] text-muted-foreground">
              <p>{p.razorpayPaymentId ?? "-"}</p>
              <p>{p.razorpayOrderId}</p>
              {p.razorpayRefundId && <p>Refund: {p.razorpayRefundId}</p>}
            </div>,
            <StatusBadge key="e" status={p.status} />,
            <div key="f">
              <p className="font-semibold">{formatINR(p.amountPaise)}</p>
              {p.refundedPaise > 0 && <p className="text-xs text-danger">−{formatINR(p.refundedPaise)}</p>}
            </div>,
          ];
        })}
      />
      <Pagination page={page} pages={Math.ceil(total / PAGE)} basePath="/dashboard/payments" params={sp} />
    </div>
  );
}
