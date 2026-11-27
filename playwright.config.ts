import { defineConfig, devices } from "@playwright/test";
import { testDbUrl } from "./tests/helpers/db-url";

export const E2E_PORT = 3200;
export const E2E_URL = `http://localhost:${E2E_PORT}`;

/** Environment for the isolated end-to-end server (own build folder, own database, test-only secrets). */
export const E2E_ENV = {
  NODE_ENV: "production",
  NEXT_DIST_DIR: ".next-e2e",
  DATABASE_URL: testDbUrl("slotly_e2e"),
  NEXTAUTH_URL: E2E_URL,
  NEXT_PUBLIC_APP_URL: E2E_URL,
  NEXTAUTH_SECRET: "e2e-secret-not-for-production",
  RAZORPAY_KEY_ID: "rzp_test_e2e",
  NEXT_PUBLIC_RAZORPAY_KEY_ID: "rzp_test_e2e",
  RAZORPAY_KEY_SECRET: "e2e_key_secret",
  RAZORPAY_WEBHOOK_SECRET: "e2e_webhook_secret",
  OWNER_NAME: "E2E Owner",
  OWNER_EMAIL: "owner@e2e.test",
  OWNER_PASSWORD: "Owner123pass",
  SMTP_HOST: "",
  SMTP_USER: "",
  // Never touch the real photo bucket from tests (photo uploads answer "not configured").
  B2_ENDPOINT: "",
  B2_KEY_ID: "",
  B2_APPLICATION_KEY: "",
  B2_BUCKET: "",
  // The e2e database is throwaway, so the demo seed may run even though NODE_ENV is production.
  ALLOW_DEMO_SEED: "1",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  NEXT_TELEMETRY_DISABLED: "1",
};

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: E2E_URL,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } }, testIgnore: /responsive\.spec\.ts/ },
    // Responsive checks run on several real device sizes (Chrome with mobile emulation and touch).
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" }, testMatch: /responsive\.spec\.ts/ },
    { name: "small-phone", use: { ...devices["iPhone SE"], defaultBrowserType: "chromium", channel: "chrome", viewport: { width: 320, height: 568 } }, testMatch: /responsive\.spec\.ts/ },
    { name: "landscape-phone", use: { ...devices["Pixel 7 landscape"], channel: "chrome" }, testMatch: /responsive\.spec\.ts/ },
    { name: "tablet", use: { ...devices["iPad (gen 7)"], defaultBrowserType: "chromium", channel: "chrome" }, testMatch: /responsive\.spec\.ts/ },
  ],
  webServer: {
    command: "node tests/e2e/prepare-db.mjs && npx next build && npx next start -p 3200",
    url: `${E2E_URL}/about`,
    timeout: 400_000,
    reuseExistingServer: !process.env.CI,
    env: E2E_ENV,
    stdout: "ignore",
    stderr: "pipe",
  },
});
