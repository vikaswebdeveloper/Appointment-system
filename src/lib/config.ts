export const siteConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "Slotly",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  email: process.env.NEXT_PUBLIC_BUSINESS_EMAIL || "support@example.com",
  phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE || "+91 90000 00000",
  address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Your business address",
  tagline: "Book any slot, anywhere - in seconds.",
};

export const BUSINESS_TZ = process.env.BUSINESS_TIMEZONE || "Asia/Kolkata";
export const HOLD_MINUTES = Number(process.env.SLOT_HOLD_MINUTES || 10);

/** Refund policy: approved tickets raised more than 1 hour before the slot get 70%, otherwise 50%. */
export const REFUND_POLICY = {
  thresholdMinutes: 60,
  earlyPercent: 70,
  latePercent: 50,
};

export const CATEGORIES = [
  "Hospital / Clinic",
  "Sports Ground",
  "Salon & Spa",
  "Studio",
  "Meeting Room",
  "Consultation",
  "Fitness",
  "Other",
] as const;
