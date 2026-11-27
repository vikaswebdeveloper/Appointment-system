import { beforeEach, describe, expect, it } from "vitest";
import { clientIp, escapeHtml, isSameOriginRequest, isStrongPassword, rateLimit, resetRateLimits, safeRedirectPath } from "@/lib/security";

describe("rateLimit", () => {
  beforeEach(() => resetRateLimits());

  it("allows up to the limit, then blocks", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 60_000, t).ok).toBe(true);
    const blocked = rateLimit("k", 3, 60_000, t);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBe(60);
  });

  it("resets after the window", () => {
    const t = 2_000_000;
    for (let i = 0; i < 4; i++) rateLimit("w", 3, 1_000, t);
    expect(rateLimit("w", 3, 1_000, t + 1_001).ok).toBe(true);
  });

  it("keeps keys independent", () => {
    for (let i = 0; i < 5; i++) rateLimit("a", 1, 60_000);
    expect(rateLimit("b", 1, 60_000).ok).toBe(true);
  });
});

describe("safeRedirectPath (open-redirect protection)", () => {
  it.each([
    ["/account/bookings", "/account/bookings"],
    ["/places/x?y=1#z", "/places/x?y=1#z"],
  ])("keeps same-site path %s", (input, out) => expect(safeRedirectPath(input)).toBe(out));

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "javascript:alert(1)",
    "%2F%2Fevil.com",
    "/%5Cevil.com",
    "http:/evil.com",
    " //evil.com",
    "/foo\u0000bar",
    "",
    null,
    undefined,
  ])("rejects %s", (input) => expect(safeRedirectPath(input as string, "/safe")).toBe("/safe"));
});

describe("escapeHtml", () => {
  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<img src=x onerror="alert('1')">&`)).toBe("&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;");
  });
  it("handles null/undefined/numbers", () => {
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(undefined)).toBe("");
    expect(escapeHtml(5)).toBe("5");
  });
});

describe("isSameOriginRequest (CSRF)", () => {
  const h = (o: Record<string, string>) => new Headers({ host: "app.test", ...o });
  it("allows safe methods without origin", () => expect(isSameOriginRequest("GET", h({}), "http://app.test/api")).toBe(true));
  it("allows same-origin POST", () => expect(isSameOriginRequest("POST", h({ origin: "https://app.test" }), "https://app.test/api")).toBe(true));
  it("falls back to Referer", () => expect(isSameOriginRequest("POST", h({ referer: "https://app.test/page" }), "https://app.test/api")).toBe(true));
  it("blocks cross-site POST", () => expect(isSameOriginRequest("POST", h({ origin: "https://evil.com" }), "https://app.test/api")).toBe(false));
  it("blocks lookalike domains", () => expect(isSameOriginRequest("POST", h({ origin: "https://app.test.evil.com" }), "https://app.test/api")).toBe(false));
  it("blocks POST with no origin and no referer", () => expect(isSameOriginRequest("POST", h({}), "https://app.test/api")).toBe(false));
  it("blocks origin 'null' (sandboxed iframes)", () => expect(isSameOriginRequest("DELETE", h({ origin: "null" }), "https://app.test/api")).toBe(false));
});

describe("isStrongPassword", () => {
  it.each(["Passw0rd", "abcdefg1", "1234567a"])("accepts %s", (p) => expect(isStrongPassword(p)).toBe(true));
  it.each(["short1", "abcdefgh", "12345678", "a1" + "x".repeat(80)])("rejects %s", (p) => expect(isStrongPassword(p)).toBe(false));
});

describe("clientIp", () => {
  it("uses the right-most X-Forwarded-For hop by default (cannot be spoofed by the client)", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 1.2.3.4" }), 0)).toBe("1.2.3.4");
  });
  it("skips trusted proxies", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 1.2.3.4, 10.0.0.1" }), 1)).toBe("1.2.3.4");
  });
  it("never goes past the first hop", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4" }), 5)).toBe("1.2.3.4");
  });
  it("works with plain header objects and x-real-ip", () => {
    expect(clientIp({ "x-real-ip": "9.9.9.9" })).toBe("9.9.9.9");
    expect(clientIp(undefined)).toBe("unknown");
  });
});
