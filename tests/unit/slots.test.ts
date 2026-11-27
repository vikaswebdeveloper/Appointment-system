import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { addDaysToDateString, dateClosedReason, generateSlotTimes, isValidSlot, todayInTz, weekdayOf, type PlaceWithSchedule } from "@/lib/slots";

function place(over: Partial<PlaceWithSchedule> = {}): PlaceWithSchedule {
  return {
    id: "p1", name: "P", slug: "p", category: "Studio", description: "d", address: null, imageUrl: null, prepNotes: null,
    pricePaise: 10000, slotMinutes: 60, capacity: 1, advanceDays: 30, isActive: true,
    createdAt: new Date(), updatedAt: new Date(),
    schedules: Array.from({ length: 7 }, (_, weekday) => ({ id: `s${weekday}`, placeId: "p1", weekday, isOff: weekday === 0, openTime: "09:00", closeTime: "12:00" })),
    blockedDates: [],
    ...over,
  };
}

describe("date helpers", () => {
  it("weekdayOf", () => {
    expect(weekdayOf("2026-11-26")).toBe(4); // Thursday
    expect(weekdayOf("2026-11-29")).toBe(0); // Sunday
  });
  it("addDaysToDateString crosses month and year boundaries", () => {
    expect(addDaysToDateString("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysToDateString("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDaysToDateString("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("generateSlotTimes", () => {
  it("creates fixed-length slots inside opening hours, in the business timezone (IST)", () => {
    const slots = generateSlotTimes(place(), "2026-12-01");
    expect(slots).toHaveLength(3);
    // 09:00 IST == 03:30 UTC
    expect(slots[0].startAt.toISOString()).toBe("2026-12-01T03:30:00.000Z");
    expect(slots[2].endAt.toISOString()).toBe("2026-12-01T06:30:00.000Z");
  });
  it("drops a trailing slot that would run past closing time", () => {
    expect(generateSlotTimes(place({ slotMinutes: 90 }), "2026-12-01")).toHaveLength(2);
  });
  it("returns nothing on weekly off days", () => {
    expect(generateSlotTimes(place(), "2026-11-29")).toEqual([]);
  });
});

describe("dateClosedReason", () => {
  const today = todayInTz();
  it("rejects past dates", () => expect(dateClosedReason(place(), addDaysToDateString(today, -1))).toMatch(/passed/));
  it("rejects dates beyond the advance window", () => expect(dateClosedReason(place({ advanceDays: 5 }), addDaysToDateString(today, 6))).toMatch(/5 days/));
  it("rejects blocked dates with the owner's reason", () => {
    const d = addDaysToDateString(today, 2);
    const p = place({ blockedDates: [{ id: "b", placeId: "p1", date: d, reason: "Diwali" }] });
    expect(dateClosedReason(p, d)).toBe("Diwali");
  });
  it("rejects weekly off days", () => {
    let d = addDaysToDateString(today, 1);
    while (weekdayOf(d) !== 0) d = addDaysToDateString(d, 1);
    expect(dateClosedReason(place(), d)).toMatch(/off/i);
  });
});

describe("isValidSlot", () => {
  it("accepts a real slot start and rejects shifted/odd times", () => {
    let d = addDaysToDateString(todayInTz(), 2);
    while (weekdayOf(d) === 0) d = addDaysToDateString(d, 1);
    const p = place();
    const [first] = generateSlotTimes(p, d);
    expect(isValidSlot(p, first.startAt)).not.toBeNull();
    expect(isValidSlot(p, new Date(first.startAt.getTime() + 60_000))).toBeNull();
    expect(isValidSlot(p, new Date(`${d}T00:00:00Z`))).toBeNull();
  });
});
