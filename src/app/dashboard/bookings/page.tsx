import type { Metadata } from "next";
import Link from "next/link";
import { fromZonedTime } from "date-fns-tz";
import { Suspense } from "react";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pagination } from "@/components/dashboard/pagination";
import { Table } from "@/components/dashboard/table";
import { StatusBadge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";
import { displayStatus, expireStaleHolds } from "@/lib/booking";
import { BUSINESS_TZ } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";
import { addDaysToDateString } from "@/lib/slots";
import { fmtDate, fmtTime, formatINR } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Bookings" };

const PAGE = 20;
const STATUSES = ["CONFIRMED", "CANCEL_REQUESTED", "CANCELLED", "PENDING", "EXPIRED"] as const;
const label = (s: string) => {
  const t = s.replace("_", " ").toLowerCase();
  return t[0].toUpperCase() + t.slice(1);
};
const isDate = (s?: string) => Boolean(s && /^\d{4}-\d{2}-\d{2}$/.test(s));

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  // each page checks access itself: layouts are not re-run on client navigation
  await requireOwner();
  await expireStaleHolds();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100);
  const status = STATUSES.find((s) => s === sp.status);
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.BookingWhereInput = {
    status: status ? status : { not: "EXPIRED" },
    ...(sp.place ? { placeId: sp.place } : {}),
    ...(q ? { OR: [{ code: { contains: q, mode: "insensitive" } }, { customer: { name: { contains: q, mode: "insensitive" } } }, { customer: { email: { contains: q, mode: "insensitive" } } }] } : {}),
    ...((isDate(sp.from) || isDate(sp.to)) && {
      startAt: {
        ...(isDate(sp.from) ? { gte: fromZonedTime(`${sp.from}T00:00:00`, BUSINESS_TZ) } : {}),
        ...(isDate(sp.to) ? { lt: fromZonedTime(`${addDaysToDateString(sp.to!, 1)}T00:00:00`, BUSINESS_TZ) } : {}),
      },
    }),
  };

  const [total, rows, places] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({ where, orderBy: { startAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { customer: true, place: true } }),
    prisma.place.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div>
      <PageHeader title="Bookings" description={`${total} booking${total === 1 ? "" : "s"} found`} />
      <Suspense>
        <FilterBar
          placeholder="Search booking ID, name or email…"
          dates
          selects={[
            { key: "status", label: "Status", options: [{ value: "", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: label(s) }))] },
            { key: "place", label: "Place", options: [{ value: "", label: "All" }, ...places.map((p) => ({ value: p.id, label: p.name }))] },
          ]}
        />
      </Suspense>
      <Table
        columns={[{ label: "Booking" }, { label: "Customer" }, { label: "Place" }, { label: "Slot" }, { label: "Status" }, { label: "Amount" }]}
        rows={rows.map((b) => [
          <div key="a">
            <Link href={`/account/bookings/${b.id}`} className="font-mono text-primary underline">
              {b.code}
            </Link>
            <p className="text-xs text-muted-foreground">Booked {fmtDate(b.createdAt, "d MMM, h:mm a")}</p>
          </div>,
          <div key="b">
            <p className="font-medium">{b.customer.name}</p>
            <Tooltip side="top" content={b.customer.email} className="block max-w-56">
              <p tabIndex={0} className="truncate text-xs text-muted-foreground outline-none">
                {b.customer.email}
              </p>
            </Tooltip>
            {b.customer.phone && <p className="text-xs text-muted-foreground">{b.customer.phone}</p>}
          </div>,
          b.place.name,
          <div key="d">
            <p>{fmtDate(b.startAt, "EEE d MMM yyyy")}</p>
            <p className="text-xs text-muted-foreground">
              {fmtTime(b.startAt)} - {fmtTime(b.endAt)}
            </p>
          </div>,
          <StatusBadge key="e" status={displayStatus(b)} />,
          <span key="f" className="font-semibold">
            {formatINR(b.amountPaise)}
          </span>,
        ])}
      />
      <Pagination page={page} pages={Math.ceil(total / PAGE)} basePath="/dashboard/bookings" params={sp} />
    </div>
  );
}
