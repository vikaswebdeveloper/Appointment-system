import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { HOLD_MINUTES, siteConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  const n = siteConfig.name;
  return (
    <LegalPage title="Terms & Conditions" updated="26 November 2026">
      <p>
        These Terms &amp; Conditions (&quot;Terms&quot;) govern your use of {n} (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;), available at {siteConfig.url}. By creating an account or making a booking you agree to these Terms.
      </p>
      <h2>1. Our service</h2>
      <p>{n} lets you book fixed-length time slots at places run by our business, such as clinics, sports grounds, studios and rooms. The duration and price of each slot are set by us and shown before you pay.</p>
      <h2>2. Accounts</h2>
      <ul>
        <li>You must give accurate information and keep your password safe.</li>
        <li>You are responsible for all activity on your account.</li>
        <li>We may suspend accounts that misuse the service.</li>
      </ul>
      <h2>3. Bookings &amp; payments</h2>
      <ul>
        <li>A booking is confirmed only after full payment is received and verified through our payment partner, Razorpay.</li>
        <li>When you start a payment, the selected slot is held for {HOLD_MINUTES} minutes. If payment is not completed in that time, the slot is released.</li>
        <li>All prices are in Indian Rupees (INR) and include applicable taxes unless stated otherwise.</li>
        <li>If a payment is captured but the slot is no longer available, you will receive a full refund automatically.</li>
      </ul>
      <h2>4. Cancellations &amp; refunds</h2>
      <p>
        Cancellations are handled through tickets and are subject to approval. Refunds are 70% or 50% of the amount paid depending on when the ticket is raised. See our <a href="/legal/refund">Refund &amp; Cancellation Policy</a> for the full details.
      </p>
      <h2>5. Your responsibilities</h2>
      <ul>
        <li>Arrive on time. Slots end at the scheduled time and late arrival does not extend them.</li>
        <li>Follow the rules of the place you book.</li>
        <li>Do not resell bookings or use automated tools to reserve slots.</li>
      </ul>
      <h2>6. Changes by us</h2>
      <p>If we have to cancel a confirmed booking (for example because of an emergency or maintenance), you will receive a full refund.</p>
      <h2>7. Limitation of liability</h2>
      <p>To the extent permitted by law, our total liability for any booking is limited to the amount you paid for it.</p>
      <h2>8. Governing law</h2>
      <p>These Terms are governed by the laws of India. Disputes are subject to the courts at the city of our registered address.</p>
      <h2>9. Contact</h2>
      <p>
        Questions? Email <strong>{siteConfig.email}</strong> or call <strong>{siteConfig.phone}</strong>. Address: {siteConfig.address}.
      </p>
    </LegalPage>
  );
}
