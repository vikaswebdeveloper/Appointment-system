"use client";

import { ArrowRight, ChevronLeft, ChevronRight, Clock, Info, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useLive, type LiveMessage } from "@/components/live/use-live";
import { Dropdown } from "@/components/ui/dropdown";
import { Skeleton } from "@/components/ui/skeleton";
import type { NextAvailable, Slot } from "@/lib/slots";
import { cn, formatDateString, formatINR } from "@/lib/utils";

export type QuickPlace = {
  id: string;
  slug: string;
  name: string;
  category: string;
  slotMinutes: number;
  pricePaise: number;
  capacity: number;
  prepNotes: string | null;
  maxDate: string;
  offWeekdays: number[];
  blocked: string[];
};

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const addDays = (d: string, n: number) => {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day + n)).toISOString().slice(0, 10);
};
const wdOf = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();

type Resp = { closed: string | null; slots: Slot[]; nextAvailable: NextAvailable };

export function QuickBook({ places, today }: { places: QuickPlace[]; today: string }) {
  const [placeId, setPlaceId] = useState(places[0]?.id ?? "");
  const [weekStart, setWeekStart] = useState(today);
  const [date, setDate] = useState(today);
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(true);
  const [pick, setPick] = useState<Slot | null>(null);
  const counter = useRef(0);
  const pickRef = useRef<Slot | null>(null);
  pickRef.current = pick;
  const place = places.find((p) => p.id === placeId);

  const load = useCallback(
    async (silent = false) => {
      if (!place) return;
      const n = ++counter.current;
      if (!silent) {
        setLoading(true);
        setData(null);
        setPick(null);
      }
      try {
        const res = await fetch(`/api/places/${place.id}/slots?date=${date}`, { cache: "no-store" });
        const json = await res.json();
        if (n !== counter.current) return;
        if (!res.ok) throw new Error(json.error || "Could not load slots");
        setData(json);
        const cur = pickRef.current;
        if (silent && cur) {
          const s = (json as Resp).slots.find((x) => x.startAt === cur.startAt);
          if (!s || s.isPast || s.available <= 0) {
            setPick(null);
            toast.info(`${cur.label} was just booked by someone else. Please pick another time.`);
          }
        }
      } catch (e) {
        if (n !== counter.current) return;
        toast.error((e as Error).message || "Could not load slots");
        setData({ closed: null, slots: [], nextAvailable: null });
      } finally {
        if (n === counter.current) setLoading(false);
      }
    },
    [place, date],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useLive(place ? `/api/live?place=${place.id}` : null, (events: LiveMessage[]) => {
    if (events.length === 0 || events.some((e) => !e.dates || e.dates.length === 0 || e.dates.includes(date))) void load(true);
  });

  if (!place) {
    return <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">Nothing is open for booking yet. Please check back soon.</div>;
  }

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const closedDay = (d: string) => place.offWeekdays.includes(wdOf(d)) || place.blocked.includes(d) || d > place.maxDate;
  const nextWeek = addDays(weekStart, 7);
  const canPrev = weekStart > today;
  const canNext = nextWeek <= place.maxDate;
  const hasSlots = (data?.slots ?? []).some((s) => !s.isPast && s.available > 0);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="space-y-7 p-4 sm:p-6">
        <section>
          <h2 className="mb-3 font-display text-lg">1 · Place</h2>
          <Dropdown
            label="Place"
            value={placeId}
            onChange={(v) => {
              setPlaceId(v);
              setWeekStart(today);
              setDate(today);
            }}
            options={places.map((p) => ({ value: p.id, label: p.name, hint: `${p.category} · ${p.slotMinutes} min · ${formatINR(p.pricePaise)}` }))}
          />
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {place.slotMinutes} min per slot
            </span>
            <span className="font-semibold text-foreground">{formatINR(place.pricePaise)} per slot</span>
            {place.capacity > 1 && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {place.capacity} people per slot
              </span>
            )}
          </div>
          {place.prepNotes && <p className="mt-2 text-sm italic text-muted-foreground">Before you come: {place.prepNotes}</p>}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg">2 · Day</h2>
            <div className="flex gap-1">
              <button type="button" aria-label="Previous week" disabled={!canPrev} onClick={() => setWeekStart((w) => (addDays(w, -7) < today ? today : addDays(w, -7)))} className="rounded-lg border border-border p-1.5 transition hover:bg-muted disabled:opacity-40">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" aria-label="Next week" disabled={!canNext} onClick={() => setWeekStart(nextWeek)} className="rounded-lg border border-border p-1.5 transition hover:bg-muted disabled:opacity-40">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {days.map((d) => {
              const closed = closedDay(d);
              const sel = d === date;
              const [y, m, n] = d.split("-").map(Number);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={sel}
                  onClick={() => setDate(d)}
                  className={cn(
                    "flex min-w-0 flex-col items-center rounded-lg border px-0 py-2 text-center transition-all",
                    sel ? "border-primary bg-primary text-primary-foreground" : "border-border hover:-translate-y-px hover:border-foreground/40",
                  )}
                >
                  <span className="text-[11px] font-medium opacity-75">{WD[wdOf(d)]}</span>
                  <span className="text-lg font-semibold leading-tight">{n}</span>
                  <span className={cn("text-[9px] sm:text-[10px]", closed ? "text-danger" : "opacity-75", sel && closed && "text-primary-foreground")}>{closed ? "Closed" : MO[m - 1]}</span>
                  <span className="sr-only">
                    {" "}
                    {WD[wdOf(d)]} {n} {closed ? "Closed, " : ""}
                    {MO[m - 1]} {y}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-3 font-display text-lg">3 · Time · {formatDateString(date)}</h2>
          {loading ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : !data || data.closed || !hasSlots ? (
            <div className="flex flex-col items-center rounded-lg border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
              <Info className="mb-2 h-5 w-5" />
              <p>
                {data?.closed ? `${data.closed.replace(/\.$/, "")}.` : "Fully booked."}{" "}
                {data?.nextAvailable ? (
                  <>
                    Next opening is{" "}
                    <strong>
                      {data.nextAvailable.dateLabel} at {data.nextAvailable.label}
                    </strong>
                    .
                  </>
                ) : (
                  "No openings in the booking window right now."
                )}
              </p>
              {data?.nextAvailable && (
                <button
                  type="button"
                  onClick={() => {
                    setWeekStart(data.nextAvailable!.date);
                    setDate(data.nextAvailable!.date);
                  }}
                  className="mt-2 inline-flex items-center gap-1 font-medium text-accent hover:underline"
                >
                  Show {data.nextAvailable.dateLabel}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <div data-lenis-prevent className="grid max-h-60 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
              {data.slots.map((s) => {
                const sel = pick?.startAt === s.startAt;
                const full = s.available <= 0;
                const off = s.isPast || full;
                return (
                  <button
                    key={s.startAt}
                    type="button"
                    aria-pressed={sel}
                    disabled={off}
                    onClick={() => setPick(sel ? null : s)}
                    className={cn(
                      "rounded-lg border px-2 py-2 text-center text-sm transition-all",
                      sel ? "border-primary bg-primary text-primary-foreground" : "border-border hover:-translate-y-px hover:border-foreground/40",
                      off && "cursor-not-allowed opacity-50 line-through hover:translate-y-0",
                    )}
                  >
                    <span className="block font-semibold">{s.label}</span>
                    <span className="block text-[11px] opacity-75">{s.isPast ? "Passed" : full ? "Booked" : place.capacity > 1 ? `${s.available} left` : "Open"}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/50 px-4 py-4 sm:px-6">
        <p className="text-sm text-muted-foreground">
          {pick ? (
            <>
              <strong className="text-foreground">{formatDateString(date, "short")}</strong>, <strong className="text-foreground">{pick.label}</strong> · {place.slotMinutes} min ·{" "}
              <strong className="text-foreground">{formatINR(place.pricePaise)}</strong>
            </>
          ) : (
            "Choose a time to continue"
          )}
        </p>
        {pick ? (
          <Link href={`/places/${place.slug}?date=${date}&slot=${encodeURIComponent(pick.startAt)}`} className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent/90">
            Continue
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className="inline-flex h-11 cursor-not-allowed items-center gap-2 rounded-lg bg-muted px-5 text-sm font-semibold text-muted-foreground">
            Continue
            <ArrowRight className="h-4 w-4" />
          </span>
        )}
      </div>
    </div>
  );
}
