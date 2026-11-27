import { Clock, MapPinned, Pencil, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import { Stagger, StaggerItem } from "@/components/motion";
import { CategoryIcon } from "@/components/places/category-icon";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Places" };

export default async function PlacesPage() {
  // each page checks access itself: layouts are not re-run on client navigation
  await requireOwner();
  const [places, counts] = await Promise.all([
    prisma.place.findMany({ orderBy: { createdAt: "desc" }, include: { schedules: true } }),
    prisma.booking.groupBy({ by: ["placeId"], where: { status: { in: ["CONFIRMED", "CANCEL_REQUESTED"] } }, _count: { _all: true } }),
  ]);
  const byPlace = new Map(counts.map((c) => [c.placeId, c._count._all]));

  return (
    <div>
      <PageHeader title="Places" description="Create places, set their prices, hours and off days." action={<LinkButton href="/dashboard/places/new" size="sm">+ New place</LinkButton>} />
      {places.length === 0 ? (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-border p-16 text-center">
          <MapPinned className="h-10 w-10 text-muted-foreground" />
          <h3 className="mt-4 text-xl font-semibold">Create your first place</h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">A place is anything customers can book: a doctor&apos;s consultation, a turf, a studio room…</p>
          <LinkButton href="/dashboard/places/new" className="mt-6">
            + New place
          </LinkButton>
        </div>
      ) : (
        <Stagger when="mount" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {places.map((p) => (
            <StaggerItem key={p.id}>
              <Link href={`/dashboard/places/${p.id}`} className="group block h-full rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/40">
                <div className="flex items-start justify-between">
                  <span className="bg-brand flex h-11 w-11 items-center justify-center rounded-lg">
                    <CategoryIcon category={p.category} />
                  </span>
                  <Badge tone={p.isActive ? "success" : "neutral"}>{p.isActive ? "Live" : "Inactive"}</Badge>
                </div>
                <h3 className="mt-4 font-display text-xl">{p.name}</h3>
                <p className="text-sm text-muted-foreground">{p.category}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">{formatINR(p.pricePaise)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {p.slotMinutes} min
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {p.capacity}/slot
                  </span>
                  <span>{p.schedules.filter((s) => !s.isOff).length} open days/week</span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm text-muted-foreground">
                  <span>{byPlace.get(p.id) ?? 0} active bookings</span>
                  <span className="inline-flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <Pencil className="h-3.5 w-3.5" />
                    Manage
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}
