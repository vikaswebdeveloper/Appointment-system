import { describe, expect, it } from "vitest";
import { blockedSchema, placeSchema, scheduleSchema } from "@/lib/place-schema";
import { emailField, nameField, phoneField } from "@/lib/validation";

const validPlace = { name: "Turf", category: "Sports Ground", description: "A nice turf to play", priceRupees: 500, slotMinutes: 60, capacity: 1, advanceDays: 30, isActive: true };

describe("placeSchema", () => {
  it("accepts a valid place", () => expect(placeSchema.safeParse(validPlace).success).toBe(true));
  it.each([
    ["javascript: image", { imageUrl: "javascript:alert(1)" }],
    ["http (not https) image", { imageUrl: "http://x.com/a.png" }],
    ["data: image", { imageUrl: "data:text/html,<script>" }],
    ["image with quotes", { imageUrl: 'https://x.com/a.png" onerror="x' }],
    ["unknown category", { category: "<script>" }],
    ["zero price", { priceRupees: 0 }],
    ["negative capacity", { capacity: -1 }],
    ["tiny slot", { slotMinutes: 5 }],
    ["fractional slot", { slotMinutes: 30.5 }],
    ["huge advance window", { advanceDays: 1000 }],
  ])("rejects %s", (_l, over) => expect(placeSchema.safeParse({ ...validPlace, ...over }).success).toBe(false));
  it("ignores unknown fields (no mass assignment)", () => {
    const r = placeSchema.parse({ ...validPlace, id: "hack", pricePaise: 1 });
    expect(r).not.toHaveProperty("id");
    expect(r).not.toHaveProperty("pricePaise");
  });
});

describe("scheduleSchema", () => {
  const days = Array.from({ length: 7 }, (_, weekday) => ({ weekday, isOff: false, openTime: "09:00", closeTime: "18:00" }));
  it("accepts 7 valid days", () => expect(scheduleSchema.safeParse({ days }).success).toBe(true));
  it("rejects closing before opening", () => {
    const bad = days.map((d, i) => (i === 2 ? { ...d, closeTime: "08:00" } : d));
    expect(scheduleSchema.safeParse({ days: bad }).success).toBe(false);
  });
  it("rejects invalid times and wrong day counts", () => {
    expect(scheduleSchema.safeParse({ days: days.map((d) => ({ ...d, openTime: "25:00" })) }).success).toBe(false);
    expect(scheduleSchema.safeParse({ days: days.slice(0, 6) }).success).toBe(false);
  });
});

describe("blockedSchema", () => {
  it("accepts real dates", () => expect(blockedSchema.safeParse({ date: "2028-02-29" }).success).toBe(true));
  it.each(["2027-02-29", "2026-13-01", "2026-1-1", "tomorrow"])("rejects %s", (date) => expect(blockedSchema.safeParse({ date }).success).toBe(false));
});

describe("user fields", () => {
  it("normalizes email", () => expect(emailField.parse("  Foo@Example.COM ")).toBe("foo@example.com"));
  it("rejects HTML in names", () => expect(nameField.safeParse("<script>x</script>").success).toBe(false));
  it("rejects letters in phone", () => expect(phoneField.safeParse("call me").success).toBe(false));
  it("accepts Indian phone formats", () => expect(phoneField.safeParse("+91 98765-43210").success).toBe(true));
});
