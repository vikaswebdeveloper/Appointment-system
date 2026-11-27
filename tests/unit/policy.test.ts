import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/mail", () => ({ sendMail: vi.fn() }));
import { displayStatus, refundPercentFor } from "@/lib/booking";

describe("refund policy", () => {
  const now = new Date("2026-12-01T10:00:00Z");
  const at = (min: number) => new Date(now.getTime() + min * 60_000);
  it("70% when more than 1 hour before the slot", () => {
    expect(refundPercentFor(at(61), now)).toBe(70);
    expect(refundPercentFor(at(60 * 24 * 7), now)).toBe(70);
  });
  it("50% when 1 hour or less before the slot", () => {
    expect(refundPercentFor(at(60), now)).toBe(50);
    expect(refundPercentFor(at(1), now)).toBe(50);
  });
});

describe("displayStatus", () => {
  it("shows confirmed bookings in the past as completed", () => {
    expect(displayStatus({ status: "CONFIRMED", endAt: new Date(Date.now() - 1000) })).toBe("COMPLETED");
    expect(displayStatus({ status: "CONFIRMED", endAt: new Date(Date.now() + 60_000) })).toBe("CONFIRMED");
    expect(displayStatus({ status: "CANCELLED", endAt: new Date(Date.now() - 1000) })).toBe("CANCELLED");
  });
});
