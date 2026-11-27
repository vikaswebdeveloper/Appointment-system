import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { HOLD_MINUTES, siteConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Refund & Cancellation Policy" };

export default function RefundPage() {
  return (
    <LegalPage title="Refund & Cancellation Policy" updated="26 November 2026">
      <p>We know plans change. This policy explains how cancellations and refunds work at {siteConfig.name}.</p>
      <h2>1. How to cancel</h2>
      <ul>
        <li>
          Go to <strong>My bookings</strong>, open the booking and click <strong>Request cancellation</strong>.
        </li>
        <li>Give a short reason. This raises a cancellation ticket.</li>
        <li>
          Our team reviews the ticket. A refund is issued <strong>only after the ticket is approved</strong>.
        </li>
        <li>Cancellations can only be requested before the booked slot starts.</li>
      </ul>
      <h2>2. Refund amount</h2>
      <div className="grid gap-4 !mt-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-success/10 p-5">
          <p className="font-display text-4xl text-success">70%</p>
          <p className="mt-2 text-sm">
            of the amount paid, if the ticket is raised <strong>more than 1 hour</strong> before the slot starts.
          </p>
        </div>
        <div className="rounded-lg border border-border bg-warning/10 p-5">
          <p className="font-display text-4xl text-warning">50%</p>
          <p className="mt-2 text-sm">
            of the amount paid, if the ticket is raised <strong>1 hour or less</strong> before the slot starts.
          </p>
        </div>
      </div>
      <p>The refund percentage is fixed at the moment you raise the ticket. It does not change based on when the ticket is approved.</p>
      <h2>3. Refund timeline</h2>
      <p>Once approved, the refund is sent through Razorpay to your original payment method. Banks usually credit it within 5-7 working days.</p>
      <h2>4. Rejected tickets</h2>
      <p>If a ticket is rejected, your booking stays confirmed and we tell you why by email.</p>
      <h2>5. Full refunds</h2>
      <ul>
        <li>If we cancel your booking for any reason.</li>
        <li>If you were charged but the slot became unavailable (for example, your {HOLD_MINUTES}-minute hold expired and someone else booked the slot).</li>
        <li>If you were charged twice for the same booking.</li>
      </ul>
      <h2>6. No-shows</h2>
      <p>Bookings that are not cancelled before the slot starts cannot be refunded.</p>
      <h2>7. Contact</h2>
      <p>
        For refund questions, email <strong>{siteConfig.email}</strong> with your booking ID.
      </p>
    </LegalPage>
  );
}
