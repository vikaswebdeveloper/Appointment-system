import { describe, expect, it } from "vitest";
import { bookingCode, formatINR, initials, slugify } from "@/lib/utils";

describe("utils", () => {
  it("formatINR", () => {
    expect(formatINR(49900)).toBe("₹499");
    expect(formatINR(34930)).toBe("₹349.30");
    expect(formatINR(10000000)).toBe("₹1,00,000");
  });
  it("slugify strips unsafe characters", () => {
    expect(slugify("  Turf A - Floodlit 5-a-side! ")).toBe("turf-a-floodlit-5-a-side");
    expect(slugify("<script>alert(1)</script>")).toBe("script-alert-1-script");
    expect(slugify("x".repeat(100))).toHaveLength(60);
  });
  it("bookingCode is unambiguous and unique enough", () => {
    const codes = new Set(Array.from({ length: 2000 }, bookingCode));
    expect(codes.size).toBe(2000);
    for (const c of codes) expect(c).toMatch(/^BK-[A-HJ-NP-Z2-9]{8}$/);
  });
  it("initials", () => {
    expect(initials("Rupak Kumar Das")).toBe("RK");
    expect(initials(undefined)).toBe("U");
  });
});
