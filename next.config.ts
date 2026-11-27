import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy.
 * - Razorpay Checkout loads scripts, styles, fonts and iframes from several *.razorpay.com hosts
 *   (checkout, api, api-dark, cdn, express, lumberjack), so the whole razorpay.com family is allowed.
 * - Next.js injects small inline scripts, and Framer Motion sets inline styles, hence 'unsafe-inline'.
 * - Place images may be any https URL entered by the owner.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://*.razorpay.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://*.razorpay.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://*.razorpay.com",
  `connect-src 'self' https://*.razorpay.com${isDev ? " ws: wss:" : ""}`,
  "frame-src https://*.razorpay.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://api.razorpay.com")' },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Lets the end-to-end tests build into a separate folder without disturbing `npm run dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async headers() {
    return [
      // Every page and API response except uploaded photos, which get their own stricter rule below.
      { source: "/((?!api/uploads/).*)", headers: securityHeaders },
      // Authenticated/API responses must never be cached by shared caches.
      { source: "/api/((?!uploads/).*)", headers: [{ key: "Cache-Control", value: "no-store" }] },
      // Uploaded photos: never executable (sandboxed, no sniffing) and cacheable forever (names are random and never reused).
      {
        source: "/api/uploads/:name",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; sandbox" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
          ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
        ],
      },
    ];
  },
};

export default nextConfig;
