import { AnimatedCheck } from "@/components/booking/animated-check";
import { Reveal } from "@/components/motion";
import { LinkButton } from "@/components/ui/button";

export default function FailedPage() {
  return (
    <div className="mx-auto max-w-xl px-4 pb-10 pt-6 text-center">
      <AnimatedCheck tone="danger" />
      <Reveal>
        <h1 className="mt-6 text-4xl">Payment unsuccessful</h1>
        <p className="mt-3 text-muted-foreground">We couldn&apos;t confirm your payment. If money was taken from your account, it is either confirmed automatically within a few minutes or refunded by Razorpay.</p>
      </Reveal>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <LinkButton href="/places">Try again</LinkButton>
        <LinkButton href="/account/bookings" variant="outline">
          My bookings
        </LinkButton>
        <LinkButton href="/contact" variant="ghost">
          Contact support
        </LinkButton>
      </div>
    </div>
  );
}
