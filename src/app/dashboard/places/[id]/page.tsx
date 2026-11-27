import { ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { BlockedDates } from "@/components/dashboard/blocked-dates";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlaceForm } from "@/components/dashboard/place-form";
import { PlaceTabs } from "@/components/dashboard/place-tabs";
import { ScheduleEditor } from "@/components/dashboard/schedule-editor";
import { LinkButton } from "@/components/ui/button";
import { getPlaceForOwner } from "@/lib/queries";
import { requireOwner } from "@/lib/session";
import { todayInTz } from "@/lib/slots";

export const dynamic = "force-dynamic";

export default async function EditPlacePage({ params }: { params: Promise<{ id: string }> }) {
  // each page checks access itself: layouts are not re-run on client navigation
  await requireOwner();
  const { id } = await params;
  const place = await getPlaceForOwner(id);
  if (!place) notFound();

  return (
    <div>
      <PageHeader
        title={place.name}
        description={place.category}
        action={
          place.isActive ? (
            <LinkButton href={`/places/${place.slug}`} variant="outline" size="sm">
              <ExternalLink className="h-4 w-4" />
              View public page
            </LinkButton>
          ) : undefined
        }
      />
      <PlaceTabs
        details={
          <PlaceForm
            placeId={place.id}
            initial={{
              name: place.name,
              category: place.category,
              description: place.description,
              address: place.address ?? "",
              imageUrl: place.imageUrl ?? "",
              prepNotes: place.prepNotes ?? "",
              priceRupees: place.pricePaise / 100,
              slotMinutes: place.slotMinutes,
              capacity: place.capacity,
              advanceDays: place.advanceDays,
              isActive: place.isActive,
            }}
          />
        }
        hours={<ScheduleEditor placeId={place.id} slotMinutes={place.slotMinutes} initial={place.schedules.map((s) => ({ weekday: s.weekday, isOff: s.isOff, openTime: s.openTime, closeTime: s.closeTime }))} />}
        off={<BlockedDates placeId={place.id} today={todayInTz()} items={place.blockedDates.map((b) => ({ id: b.id, date: b.date, reason: b.reason }))} />}
      />
    </div>
  );
}
