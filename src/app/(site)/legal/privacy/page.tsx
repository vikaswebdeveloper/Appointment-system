import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  const n = siteConfig.name;
  return (
    <LegalPage title="Privacy Policy" updated="26 November 2026">
      <p>This policy explains what personal data {n} collects, why we collect it and how we protect it.</p>
      <h2>1. Information we collect</h2>
      <ul>
        <li>
          <strong>Account details:</strong> your name, email address, phone number (optional) and an encrypted password.
        </li>
        <li>
          <strong>Booking details:</strong> the places, dates and times you book and any notes you add.
        </li>
        <li>
          <strong>Payment details:</strong> Razorpay processes your payment. We store only reference IDs, amounts and status. We never see or store your card or UPI details.
        </li>
        <li>
          <strong>Messages:</strong> anything you send through the contact form or a cancellation ticket.
        </li>
      </ul>
      <h2>2. How we use it</h2>
      <ul>
        <li>To create and manage your bookings and send confirmations.</li>
        <li>To process payments, cancellations and refunds.</li>
        <li>To respond to your questions and provide support.</li>
        <li>To keep the service secure and prevent fraud.</li>
      </ul>
      <h2>3. Sharing</h2>
      <p>We do not sell your data. We share it only with service providers we need to run the service (such as Razorpay for payments and our email provider), or when the law requires it.</p>
      <h2>4. Cookies</h2>
      <p>We use essential cookies to keep you logged in, and local storage to remember your light/dark theme choice.</p>
      <h2>5. Data retention</h2>
      <p>We keep booking and payment records for as long as tax and accounting laws require. You can ask us to delete your account at any time. Records we are legally required to keep will be retained.</p>
      <h2>6. Your rights</h2>
      <p>
        You can access, correct or delete your personal data. Update your profile from your account, or email <strong>{siteConfig.email}</strong>.
      </p>
      <h2>7. Security</h2>
      <p>Passwords are hashed, every connection is encrypted, and each payment is verified with cryptographic signatures.</p>
      <h2>8. Contact</h2>
      <p>
        {n}, {siteConfig.address}. Email: {siteConfig.email}.
      </p>
    </LegalPage>
  );
}
