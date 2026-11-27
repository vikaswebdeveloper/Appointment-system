import { CalendarX, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingWidget } from "@/components/booking/booking-widget";
import { Reveal } from "@/components/motion";
import { PlaceVisual } from "@/components/places/place-visual";
import { siteConfig } from "@/lib/config";
import { getActivePlaceBySlug } from "@/lib/queries";
import { addDaysToDateString, todayInTz } from "@/lib/slots";
import { formatDateString, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const place = await getActivePlaceBySlug(slug);
  return { title: place?.name ?? "Place", description: place?.description.slice(0, 150) };
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function to12(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export default async function PlacePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ date?: string; slot?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const place = await getActivePlaceBySlug(slug);
  if (!place) notFound();

  const today = todayInTz();
  const maxDate = addDaysToDateString(today, place.advanceDays);
  const byDay = new Map(place.schedules.map((s) => [s.weekday, s]));
  const offWeekdays = [0, 1, 2, 3, 4, 5, 6].filter((d) => !byDay.get(d) || byDay.get(d)!.isOff);
  const blocked = place.blockedDates.map((b) => b.date);
  const closures = [...place.blockedDates].filter((b) => b.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);

  const initialDate = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) && sp.date >= today && sp.date <= maxDate ? sp.date : undefined;
  let initialSlot: string | undefined;
  if (initialDate && sp.slot && !Number.isNaN(Date.parse(sp.slot))) initialSlot = new Date(sp.slot).toISOString();

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <Reveal immediate>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <span aria-hidden className="h-px w-6 bg-accent" />
            {place.category}
          </p>
          <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">{place.name}</h1>
          <p className="mt-5 whitespace-pre-line text-muted-foreground">{place.description}</p>
          <dl className="mt-8 grid grid-cols-2 gap-4 border-y border-border py-5 sm:grid-cols-4">
            <Fact label="Duration" value={`${place.slotMinutes} min`} />
            <Fact label="Price" value={`${formatINR(place.pricePaise)} / slot`} />
            <Fact label="Per slot" value={place.capacity > 1 ? `${place.capacity} people` : "Just you"} />
            <Fact label="Book ahead" value={`Up to ${place.advanceDays} days`} />
          </dl>
          {place.address && (
            <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {place.address}
            </p>
          )}
        </Reveal>
        <Reveal>
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="aspect-[4/3]">
              <PlaceVisual name={place.name} category={place.category} imageUrl={place.imageUrl} />
            </div>
            <div className="space-y-6 p-6">
              {place.prepNotes && (
                <div>
                  <h2 className="font-display text-xl">Before you come</h2>
                  <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{place.prepNotes}</p>
                </div>
              )}
              <div>
                <h2 className="font-display text-xl">Opening hours</h2>
                <ul className="mt-2 divide-y divide-border text-sm">
                  {DAYS.map((name, i) => {
                    const s = byDay.get(i);
                    return (
                      <li key={name} className="flex justify-between py-2">
                        <span>{name}</span>
                        <span className="text-muted-foreground">{!s || s.isOff ? "Closed" : `${to12(s.openTime)} - ${to12(s.closeTime)}`}</span>
                      </li>
                    );
                  })}
                </ul>
                {closures.length > 0 && (
                  <div className="mt-4 border-t border-border pt-4">
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <CalendarX className="h-4 w-4 text-accent" />
                      Upcoming closures
                    </p>
                    <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                      {closures.map((c) => (
                        <li key={c.id}>
                          {formatDateString(c.date)}
                          {c.reason ? ` - ${c.reason}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
      <div className="mt-12">
        <BookingWidget
          place={{ id: place.id, name: place.name, pricePaise: place.pricePaise, slotMinutes: place.slotMinutes, capacity: place.capacity }}
          rules={{ today, maxDate, offWeekdays, blocked }}
          businessName={siteConfig.name}
          initialDate={initialDate}
          initialSlot={initialSlot}
        />
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  );
}
