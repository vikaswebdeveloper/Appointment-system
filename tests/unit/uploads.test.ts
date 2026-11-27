import { describe, expect, it } from "vitest";
import { sniffImage, UPLOAD_NAME } from "@/lib/uploads";
import { placeSchema } from "@/lib/place-schema";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);

describe("image upload checks", () => {
  it("detects real JPEG, PNG and WebP by their bytes", () => {
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpg");
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("png");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(sniffImage(webp)).toBe("webp");
  });
  it("rejects everything else, whatever it is named", () => {
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("GIF89a........"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("<?php system($_GET[1]); ?>"))).toBeNull();
    expect(sniffImage(new Uint8Array([]))).toBeNull();
  });
  it("only serves exact random names (no traversal)", () => {
    expect(UPLOAD_NAME.test(`${"a".repeat(32)}.jpg`)).toBe(true);
    for (const bad of ["../.env", "..%2F.env", `${"a".repeat(32)}.svg`, `${"a".repeat(31)}.png`, "x/../../etc/passwd", `${"A".repeat(32)}.png`]) {
      expect(UPLOAD_NAME.test(bad)).toBe(false);
    }
  });
  it("place images accept uploaded photos and https links only", () => {
    const base = { name: "Court", category: "Sports Ground", description: "Indoor court for tests", priceRupees: 300, slotMinutes: 60, capacity: 1, advanceDays: 30, isActive: true };
    expect(placeSchema.safeParse({ ...base, imageUrl: `/api/uploads/${"b".repeat(32)}.webp` }).success).toBe(true);
    expect(placeSchema.safeParse({ ...base, imageUrl: "https://example.com/a.jpg" }).success).toBe(true);
    expect(placeSchema.safeParse({ ...base, imageUrl: "/api/uploads/../../.env" }).success).toBe(false);
    expect(placeSchema.safeParse({ ...base, prepNotes: "x".repeat(601) }).success).toBe(false);
  });
});
