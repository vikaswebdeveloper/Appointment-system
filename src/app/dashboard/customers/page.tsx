import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pagination } from "@/components/dashboard/pagination";
import { Table } from "@/components/dashboard/table";
import { Tooltip } from "@/components/ui/tooltip";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";
import { formatINR, initials } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Customers" };

const PAGE = 25;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  // each page checks access itself: layouts are not re-run on client navigation
  await requireOwner();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100);
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.UserWhereInput = { role: "CUSTOMER", ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q, mode: "insensitive" } }] } : {}) };

  const [total, users] = await Promise.all([prisma.user.count({ where }), prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE })]);
  const stats = await prisma.booking.groupBy({
    by: ["customerId"],
    where: { customerId: { in: users.map((u) => u.id) }, status: { in: ["CONFIRMED", "CANCEL_REQUESTED"] } },
    _count: { _all: true },
    _sum: { amountPaise: true },
  });
  const byUser = new Map(stats.map((s) => [s.customerId, s]));

  return (
    <div>
      <PageHeader title="Customers" description={`${total} registered customer${total === 1 ? "" : "s"}`} />
      <Suspense>
        <FilterBar placeholder="Search name, email or phone…" />
      </Suspense>
      <Table
        columns={[{ label: "Customer" }, { label: "Phone" }, { label: "Joined" }, { label: "Active bookings" }, { label: "Spent" }]}
        rows={users.map((u) => {
          const s = byUser.get(u.id);
          return [
            <div key="a" className="flex items-center gap-3">
              <span className="bg-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold">{initials(u.name)}</span>
              <div className="min-w-0">
                <p className="font-medium">{u.name}</p>
                <Tooltip side="top" content={u.email} className="block max-w-64">
                  <p tabIndex={0} className="truncate text-xs text-muted-foreground outline-none">
                    {u.email}
                  </p>
                </Tooltip>
              </div>
            </div>,
            u.phone ?? "-",
            u.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
            s?._count._all ?? 0,
            <span key="e" className="font-semibold">
              {formatINR(s?._sum.amountPaise ?? 0)}
            </span>,
          ];
        })}
      />
      <Pagination page={page} pages={Math.ceil(total / PAGE)} basePath="/dashboard/customers" params={sp} />
    </div>
  );
}
