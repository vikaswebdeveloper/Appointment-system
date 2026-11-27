import type { Metadata } from "next";
import { ClosingBand } from "@/components/home/closing-band";
import { Reveal, Scribble } from "@/components/motion";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = { title: "About" };

const values = [
  ["Transparency", "Prices, slot lengths and refund rules are shown before you pay. No hidden charges, no fine print."],
  ["Trust", "Every payment goes through Razorpay and is verified on our server before a booking is confirmed."],
  ["Respect for time", "Fixed slots mean no queues and no double bookings. You arrive, you're expected."],
  ["Fairness", "Plans change. Cancellations are reviewed by a person, and approved refunds go straight back to you."],
];

export default function AboutPage() {
  return (
    <>
      <section className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 pb-20 pt-6 lg:grid-cols-12">
        <Reveal immediate className="lg:col-span-6">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <span aria-hidden className="h-px w-6 bg-accent" />
            About us
          </p>
          <h1 className="mt-5 text-5xl leading-[1.05] sm:text-6xl">
            We make booking feel <Scribble>simple.</Scribble>
          </h1>
        </Reveal>
        <Reveal immediate delay={0.08} className="space-y-4 text-lg text-muted-foreground lg:col-span-6">
          <p>Booking a doctor, a turf or a studio used to mean phone calls, waiting on hold and the occasional double booking.</p>
          <p>{siteConfig.name} puts real availability in front of you. Pick a time, pay securely and you&apos;re confirmed, day or night.</p>
        </Reveal>
      </section>
      <section className="border-t border-border py-20">
        <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <span aria-hidden className="h-px w-6 bg-accent" />
              What we care about
            </p>
            <h2 className="mt-4 text-4xl">Four promises we keep</h2>
          </Reveal>
          <dl className="grid gap-8 sm:grid-cols-2 lg:col-span-8">
            {values.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.06} className="border-t border-foreground pt-4">
                <dt className="font-display text-2xl">{t}</dt>
                <dd className="mt-2 text-sm text-muted-foreground">{d}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>
      <ClosingBand />
    </>
  );
}
