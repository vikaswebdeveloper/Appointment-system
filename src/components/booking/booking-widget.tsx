"use client";

import { CalendarDays, CreditCard, Info, Lock, Users, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Calendar, type CalendarRules } from "./calendar";
import { Counter } from "@/components/motion";
import { useLive, type LiveMessage } from "@/components/live/use-live";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/input";
import type { NextAvailable, Slot } from "@/lib/slots";
import { cn, formatDateString, formatINR } from "@/lib/utils";

type RazorpayCtor = new (opts: Record<string, unknown>) => { open: () => void; on: (ev: string, cb: () => void) => void };
declare global {
  interface Window {
    Razorpay?: RazorpayCtor;
  }
}

let rzpPromise: Promise<void> | null = null;
function loadRazorpay(): Promise<void> {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve();
  if (rzpPromise) return rzpPromise;
  rzpPromise = new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      s.remove();
      rzpPromise = null;
      reject(new Error("Could not load the payment page. Check your connection and try again."));
    };
    document.body.appendChild(s);
  });
  return rzpPromise;
}

type Place = { id: string; name: string; pricePaise: number; slotMinutes: number; capacity: number };
type Picked = { date: string; startAt: string; label: string };
type SlotsResponse = { closed: string | null; slots: Slot[]; nextAvailable: NextAvailable; error?: string };

const shortDate = (d: string) => formatDateString(d, "short").replace(/ \d{4}$/, "");

export function BookingWidget({
  place,
  rules,
  businessName,
  initialDate,
  initialSlot,
}: {
  place: Place;
  rules: CalendarRules;
  businessName: string;
  initialDate?: string;
  initialSlot?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const [date, setDate] = useState(initialDate ?? "");
  const [data, setData] = useState<SlotsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Picked[]>([]);
  const [notes, setNotes] = useState("");
  const [paying, setPaying] = useState(false);
  const [mounted, setMounted] = useState(false);
  const counter = useRef(0);
  const preselect = useRef(initialSlot);
  const payingRef = useRef(false);
  payingRef.current = paying;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  useEffect(() => setMounted(true), []);

  const load = useCallback(
    async (d: string, silent = false) => {
      if (!d) return;
      const n = ++counter.current;
      if (!silent) setLoading(true);
      try {
        const res = await fetch(`/api/places/${place.id}/slots?date=${d}`, { cache: "no-store" });
        const json = (await res.json()) as SlotsResponse;
        if (n !== counter.current) return;
        if (!res.ok) throw new Error(json.error || "Could not load slots");
        setData(json);
        if (silent) {
          if (payingRef.current) return;
          const gone = selectedRef.current.filter((s) => s.date === d && !json.slots.some((x) => x.startAt === s.startAt && !x.isPast && x.available > 0));
          if (gone.length) {
            setSelected((cur) => cur.filter((s) => !gone.includes(s)));
            toast.info(`${gone.map((g) => g.label).join(", ")} ${gone.length > 1 ? "were" : "was"} just booked by someone else.`);
          }
        } else if (preselect.current) {
          const want = preselect.current;
          preselect.current = undefined;
          const s = json.slots.find((x) => x.startAt === want);
          if (s && !s.isPast && s.available > 0) setSelected((cur) => (cur.some((c) => c.startAt === s.startAt) ? cur : [...cur, { date: d, startAt: s.startAt, label: s.label }]));
          else toast.info("That time was just taken. Please pick another slot.");
        }
      } catch (e) {
        if (n !== counter.current) return;
        toast.error((e as Error).message || "Could not load slots");
        setData({ closed: null, slots: [], nextAvailable: null });
      } finally {
        if (n === counter.current && !silent) setLoading(false);
      }
    },
    [place.id],
  );

  useEffect(() => {
    if (date) void load(date);
  }, [date, load]);

  useLive(`/api/live?place=${place.id}`, (events: LiveMessage[]) => {
    if (!date) return;
    if (events.length === 0 || events.some((e) => !e.dates || e.dates.length === 0 || e.dates.includes(date))) void load(date, true);
  });

  useEffect(() => {
    if (selected.length > 0) loadRazorpay().catch(() => {});
  }, [selected.length]);

  const toggle = (s: Slot) => {
    const exists = selected.some((x) => x.startAt === s.startAt);
    if (exists) return setSelected((cur) => cur.filter((x) => x.startAt !== s.startAt));
    if (selected.length >= 10) return void toast.info("You can book up to 10 slots at a time");
    setSelected((cur) => [...cur, { date, startAt: s.startAt, label: s.label }].sort((a, b) => a.startAt.localeCompare(b.startAt)));
  };

  const total = place.pricePaise * selected.length;

  async function pay() {
    if (!selected.length) return;
    if (!session?.user) {
      toast.info("Please log in to continue");
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    if (session.user.role === "OWNER") return void toast.error("You're logged in as the owner. Use a customer account to book.");
    setPaying(true);
    try {
      await loadRazorpay();
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placeId: place.id, startAts: selected.map((s) => s.startAt), notes: notes || undefined }),
      });
      const o = await res.json();
      if (!res.ok) throw new Error(o.error || "Could not start payment");
      const Rzp = window.Razorpay!;
      const rzp = new Rzp({
        key: o.keyId,
        amount: o.amount,
        currency: o.currency,
        name: businessName,
        description: `${o.placeName} · ${o.bookingCodes.length} slot${o.bookingCodes.length > 1 ? "s" : ""}`,
        order_id: o.orderId,
        prefill: o.prefill,
        notes: { bookings: o.bookingCodes.join(",") },
        theme: { color: "#bf532d" },
        handler: async (response: Record<string, string>) => {
          const v = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const vj = await v.json();
          if (!v.ok) {
            toast.error(vj.error || "Payment verification failed");
            router.push("/booking/failed");
            return;
          }
          router.push(`/booking/success?payment=${vj.paymentId}`);
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
            toast.info(`Payment not completed. Your slots are held for ${o.holdMinutes} minutes, so you can try again.`);
          },
        },
      });
      rzp.on("payment.failed", () => toast.error("Payment failed. You can try again."));
      rzp.open();
    } catch (e) {
      toast.error((e as Error).message || "Could not start payment");
      setPaying(false);
      void load(date, true);
    }
  }

  const payLabel = selected.length ? `Pay ${formatINR(total)}` : "Select a slot";
  const open = (data?.slots ?? []).some((s) => !s.isPast && s.available > 0);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-bottom-bar", selected.length > 0);
    return () => document.documentElement.removeAttribute("data-bottom-bar");
  }, [selected.length]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="grid gap-8 rounded-lg border border-border bg-card p-5 sm:p-6 md:grid-cols-2">
        <div>
          <h2 className="mb-4 font-display text-xl">1 · Pick a date</h2>
          <Calendar value={date} onChange={setDate} rules={rules} />
        </div>
        <div>
          <h2 className="font-display text-xl">2 · Pick time slots</h2>
          <p className="mb-4 mt-1 text-xs text-muted-foreground">Tap to select one or more slots. Tap again to remove.</p>
          {!date ? (
            <Empty icon={<CalendarDays className="h-5 w-5" />}>Choose a date to see open slots</Empty>
          ) : loading ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Array.from({ length: 9 }, (_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : !data || data.closed || data.slots.length === 0 || !open ? (
            <Empty icon={<Info className="h-5 w-5" />}>
              <span>
                {data?.closed ? `${data.closed.replace(/\.$/, "")}.` : "Fully booked on this day."}{" "}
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
              </span>
              {data?.nextAvailable && (
                <button type="button" onClick={() => setDate(data.nextAvailable!.date)} className="mt-2 block font-medium text-accent hover:underline">
                  Show {data.nextAvailable.dateLabel} &rarr;
                </button>
              )}
            </Empty>
          ) : (
            <div data-lenis-prevent className="grid max-h-[392px] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
              {data.slots.map((s) => {
                const sel = selected.some((x) => x.startAt === s.startAt);
                const full = s.available <= 0;
                const off = s.isPast || full;
                return (
                  <button
                    key={s.startAt}
                    type="button"
                    data-slot={s.startAt}
                    aria-pressed={sel}
                    disabled={off}
                    onClick={() => toggle(s)}
                    className={cn(
                      "relative rounded-lg border px-3 py-2.5 text-left text-sm transition-all",
                      sel ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:-translate-y-px hover:border-foreground/40",
                      off && "cursor-not-allowed opacity-50 line-through hover:translate-y-0",
                    )}
                  >
                    {sel && <span className="absolute right-2 top-2 text-xs">✓</span>}
                    <span className="block font-semibold">{s.label}</span>
                    <span className="block text-xs opacity-75">{s.isPast ? "Passed" : full ? "Booked" : place.capacity > 1 ? `${s.available} left` : "Available"}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <aside className="h-fit rounded-lg border border-border bg-card p-5 sm:p-6 lg:sticky lg:top-24">
        <h2 className="font-display text-xl">3 · Your booking</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <Row label="Place" value={place.name} />
          <Row label="Duration" value={`${place.slotMinutes} minutes each`} />
          {place.capacity > 1 && (
            <Row
              label="Seats per slot"
              value={
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {place.capacity}
                </span>
              }
            />
          )}
        </dl>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="font-medium">Selected slots</span>
          {selected.length > 0 && (
            <span className="text-muted-foreground">
              {selected.length} × {formatINR(place.pricePaise)}
            </span>
          )}
        </div>
        {selected.length === 0 ? (
          <p className="mt-2 rounded-lg border border-dashed border-border p-3 text-center text-sm text-muted-foreground">No slots selected yet</p>
        ) : (
          <ul data-lenis-prevent className="mt-2 flex max-h-40 flex-wrap gap-2 overflow-y-auto">
            {selected.map((s) => (
              <li key={s.startAt} className="flex items-center gap-1.5 rounded-full bg-muted py-1 pl-3 pr-1.5 text-xs">
                {shortDate(s.date)} · {s.label}
                <button type="button" aria-label={`Remove ${s.label}`} onClick={() => setSelected((c) => c.filter((x) => x.startAt !== s.startAt))} className="rounded-full p-0.5 hover:bg-border">
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="font-display text-3xl">
            <Counter key={total} to={total / 100} prefix="₹" decimals={total % 100 ? 2 : 0} />
            <span className="sr-only">{formatINR(total)}</span>
          </span>
        </div>
        <Textarea value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} placeholder="Notes for the business (optional)" className="mt-4 min-h-20" aria-label="Notes" />
        <Button variant="accent" size="lg" className="mt-4 w-full" disabled={!selected.length} loading={paying} onClick={pay}>
          {!paying && <CreditCard className="h-4 w-4" />}
          {payLabel}
        </Button>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5" />
          Secure payment via Razorpay
        </p>
      </aside>

      {selected.length > 0 && <div className="h-16 lg:hidden" aria-hidden />}
      {mounted &&
        selected.length > 0 &&
        createPortal(
          <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-border bg-card px-4 py-3 lg:hidden">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                {selected.length} slot{selected.length > 1 ? "s" : ""} · {formatINR(total)}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {selected.map((s) => `${shortDate(s.date)} ${s.label}`).join(", ")} · {place.slotMinutes} min each
              </p>
            </div>
            <Button variant="accent" loading={paying} onClick={pay}>
              Pay {formatINR(total)}
            </Button>
          </div>,
          document.body,
        )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function Empty({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
      <span className="mb-2">{icon}</span>
      <div>{children}</div>
    </div>
  );
}
