import { vi } from "vitest";

/**
 * Shared mocks for integration tests:
 * - Razorpay SDK (orders/refunds) is faked; signature helpers stay real.
 * - Email sending is captured instead of sent.
 * - The session is controlled per test via `setSessionUser`.
 */
export const rzp = {
  orders: { create: vi.fn(async (o: { amount: number }) => ({ id: `order_${Math.random().toString(36).slice(2, 12)}`, amount: o.amount, currency: "INR" })) },
  payments: { refund: vi.fn(async (_id: string, r: { amount: number }) => ({ id: `rfnd_${Math.random().toString(36).slice(2, 10)}`, amount: r.amount })) },
};

vi.mock("@/lib/razorpay", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/razorpay")>();
  return { ...actual, razorpay: () => rzp };
});

export const sentMail: { to: string; subject: string; body: string; text: string }[] = [];
vi.mock("@/lib/mail", async (importOriginal) => {
  // Keep the real outbox functions; only capture sendMail so tests can inspect what would be sent.
  const actual = await importOriginal<typeof import("@/lib/mail")>();
  return {
    ...actual,
    sendMail: vi.fn(async (to: string, email: { subject: string; html: string; text: string }) => {
      sentMail.push({ to, subject: email.subject, body: email.html, text: email.text });
    }),
  };
});

type SessionUser = { id: string; name: string; email: string; role: "OWNER" | "CUSTOMER" } | null;
let current: SessionUser = null;
export function setSessionUser(u: SessionUser) {
  current = u;
}
vi.mock("@/lib/session", () => ({
  apiUser: vi.fn(async () => current),
  getSession: vi.fn(async () => (current ? { user: current } : null)),
  requireUser: vi.fn(async () => current),
  requireOwner: vi.fn(async () => current),
}));
