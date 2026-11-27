import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ClosingBand } from "@/components/home/closing-band";
import { QuickBook, type QuickPlace } from "@/components/home/quick-book";
import { Reveal, Scribble } from "@/components/motion";
import { PlaceVisual } from "@/components/places/place-visual";
import { HOLD_MINUTES } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { addDaysToDateString, todayInTz } from "@/lib/slots";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function load() {
  try {
    const places = await prisma.place.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
      include: { schedules: true, blockedDates: true },
    });
    const since = new Date(Date.now() - 30 * 86_400_000);
    const groups = await prisma.booking.groupBy({
      by: ["placeId"],
      where: { status: { in: ["CONFIRMED", "COMPLETED", "CANCEL_REQUESTED"] }, createdAt: { gte: since } },
      _count: { _all: true },
    });
    return { places, counts: new Map(groups.map((g) => [g.placeId, g._count._all])) };
  } catch {
    return { places: [], counts: new Map<string, number>() };
  }
}

export default async function HomePage() {
  const { places, counts } = await load();
  const today = todayInTz();
  const popular = [...places].sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0)).slice(0, 4);

  const quick: QuickPlace[] = places.map((p) => {
    const open = new Set(p.schedules.filter((s) => !s.isOff).map((s) => s.weekday));
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      slotMinutes: p.slotMinutes,
      pricePaise: p.pricePaise,
      capacity: p.capacity,
      prepNotes: p.prepNotes,
      maxDate: addDaysToDateString(today, p.advanceDays),
      offWeekdays: [0, 1, 2, 3, 4, 5, 6].filter((d) => !open.has(d)),
      blocked: p.blockedDates.map((b) => b.date),
    };
  });

  return (
    <>
      <section className="mx-auto grid grid-cols-1 max-w-6xl gap-12 px-4 pb-20 pt-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <Reveal immediate>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <span aria-hidden className="h-px w-6 bg-accent" />
              Appointments, simplified
            </p>
            <h1 className="mt-5 text-5xl leading-[1.05] sm:text-6xl">
              Book your next appointment <Scribble>in under a minute.</Scribble>
            </h1>
            <p className="mt-6 max-w-md text-lg text-muted-foreground">Clinics, sports grounds, studios and more. See real availability, pay securely with Razorpay and get an instant confirmation.</p>
          </Reveal>
          <Reveal immediate delay={0.1}>
            <dl className="mt-8 divide-y divide-border border-y border-border text-sm">
              <div className="flex justify-between py-3">
                <dt className="text-muted-foreground">Your slot is held while you pay</dt>
                <dd className="font-semibold">{HOLD_MINUTES} min</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-muted-foreground">Refund if you cancel 1h+ ahead</dt>
                <dd className="font-semibold">70%</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-muted-foreground">Places you can book today</dt>
                <dd className="font-semibold">{places.length}</dd>
              </div>
            </dl>
            <Link href="/places" className="mt-6 inline-flex items-center gap-2 font-medium underline decoration-accent underline-offset-4">
              Browse all places
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
        <div className="min-w-0 lg:col-span-7">
          <Reveal immediate delay={0.05}>
            <QuickBook places={quick} today={today} />
          </Reveal>
        </div>
      </section>

      {places.length > 0 && (
        <section className="border-t border-border py-20">
          <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                <span aria-hidden className="h-px w-6 bg-accent" />
                Popular places
              </p>
              <h2 className="mt-4 text-4xl leading-tight">Pick a place that fits your day</h2>
              <p className="mt-4 text-muted-foreground">Every place shows its exact slot length, price and what to bring. No surprises at checkout.</p>
            </Reveal>
            <div className="min-w-0 lg:col-span-8">
              <ul className="divide-y divide-border border-y border-border">
                {popular.map((p) => (
                  <li key={p.id}>
                    <Link href={`/places/${p.slug}`} className="group flex items-center gap-5 py-5 transition-colors hover:bg-muted/40">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg">
                        <PlaceVisual name={p.name} category={p.category} imageUrl={p.imageUrl} small />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{p.category}</p>
                        <h3 className="font-display text-xl">{p.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {p.slotMinutes} min{p.capacity > 1 ? ` · ${p.capacity} per slot` : ""}
                          {p.address ? ` · ${p.address}` : ""}
                        </p>
                        {p.prepNotes && <p className="truncate text-xs italic text-muted-foreground">{p.prepNotes}</p>}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1 text-sm">
                        <span className="font-semibold">{formatINR(p.pricePaise)}</span>
                        <span className="inline-flex items-center gap-1">
                          Book <ArrowRight className="h-4 w-4 text-accent transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
              {places.length > popular.length && (
                <Link href="/places" className="mt-6 inline-flex items-center gap-2 font-medium underline decoration-accent underline-offset-4">
                  See all {places.length} places
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="border-t border-border py-20">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <span aria-hidden className="h-px w-6 bg-accent" />
              How it works
            </p>
            <h2 className="mt-4 text-4xl">Three steps, no phone calls</h2>
          </Reveal>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {[
              ["Choose a time", "Pick a place and a free slot. Closed days and booked times are clearly marked, with the next opening shown."],
              ["Pay securely", `Pay with UPI, card or netbanking through Razorpay. Your slot is held for ${HOLD_MINUTES} minutes while you pay.`],
              ["You're confirmed", "Your booking is confirmed the moment the payment is verified. The details arrive by email."],
            ].map(([t, d], i) => (
              <li key={t}>
                <Reveal delay={i * 0.08} className="border-t-2 border-foreground pt-5">
                  <span className="font-display text-5xl text-accent">{i + 1}</span>
                  <h3 className="mt-3 text-lg font-semibold">{t}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{d}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-border py-20">
        <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <span aria-hidden className="h-px w-6 bg-accent" />
              Cancellations
            </p>
            <h2 className="mt-4 text-4xl">Plans change. That&apos;s fine.</h2>
            <p className="mt-4 text-muted-foreground">
              Raise a cancellation from <em>My bookings</em>. Once it&apos;s approved, the refund goes back to your original payment method.
            </p>
            <Link href="/legal/refund" className="mt-6 inline-flex items-center gap-2 font-medium underline decoration-accent underline-offset-4">
              Read the refund policy
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {[
              ["70%", "More than 1 hour before your slot", "Cancel early and get most of your money back."],
              ["50%", "Within 1 hour of your slot", "Last-minute changes still get half back."],
            ].map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 0.08}>
                <div className="h-full rounded-lg border border-border bg-card p-6">
                  <p className="font-display text-6xl">{n}</p>
                  <p className="mt-3 font-semibold">{t}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <ClosingBand />
    </>
  );
}
