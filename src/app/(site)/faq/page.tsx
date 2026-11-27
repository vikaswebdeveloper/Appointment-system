import { ArrowRight, Mail, MessageCircleQuestion } from "lucide-react";
import type { Metadata } from "next";
import { FaqList } from "@/components/faq-list";
import { Reveal, Scribble } from "@/components/motion";
import { LinkButton } from "@/components/ui/button";
import { HOLD_MINUTES, siteConfig } from "@/lib/config";

export const metadata: Metadata = { title: "FAQ" };

const items = [
  ["How do I book a slot?", "Open a place, pick a date on the calendar, choose an available time and pay with Razorpay. Your booking is confirmed as soon as the payment is verified."],
  ["Do I need an account?", "Yes. A free account lets us send your confirmation and lets you see and manage your bookings."],
  ["Which payment methods are accepted?", "Everything Razorpay supports: UPI, credit and debit cards, netbanking and popular wallets."],
  ["What happens if I close the payment window?", `The slot stays reserved for you for ${HOLD_MINUTES} minutes so you can try again. After that it is released for others.`],
  ["Can I cancel my booking?", "Yes. Open the booking under My bookings and raise a cancellation ticket. Once it is approved, you are refunded 70% if you cancelled more than 1 hour before the slot, or 50% if you cancelled within the last hour."],
  ["How long do refunds take?", "Approved refunds are sent through Razorpay straight away. Banks usually credit them within 5-7 working days."],
  ["Why are some days greyed out?", "Those are weekly off days, holidays, or dates too far ahead to book yet."],
  ["Can I reschedule?", "To change your time, cancel the current booking (the refund policy applies) and book a new slot."],
].map(([q, a]) => ({ q, a }));

export default function FaqPage() {
  return (
    <section className="mx-auto grid grid-cols-1 max-w-6xl gap-12 px-4 pb-10 pt-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-28">
          <Reveal immediate>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              <span aria-hidden className="h-0.5 w-5 rounded-full bg-accent" />
              FAQ
            </p>
            <h1 className="mt-5 text-5xl leading-[1.05] sm:text-6xl">
              Questions?
              <br />
              We&apos;ve got <Scribble>answers</Scribble>
            </h1>
            <p className="mt-5 text-muted-foreground">Everything about booking, payments and cancellations. Can&apos;t find what you need? We&apos;re a message away.</p>
          </Reveal>
          <Reveal immediate delay={0.1}>
            <div className="mt-8 rounded-lg bg-band p-6 text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10">
                <MessageCircleQuestion className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-2xl">Still need help?</h2>
              <p className="mt-2 text-sm text-white/70">Our team usually replies within a few hours on working days.</p>
              <LinkButton href="/contact" variant="accent" className="mt-5 w-full">
                Contact us
                <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
              </LinkButton>
              <a href={`mailto:${siteConfig.email}`} className="mt-4 flex items-center gap-2 text-sm text-white/80 hover:text-white">
                <Mail className="h-4 w-4" />
                {siteConfig.email}
              </a>
            </div>
          </Reveal>
        </div>
      </div>
      <div className="lg:col-span-7">
        <FaqList items={items} />
      </div>
    </section>
  );
}
