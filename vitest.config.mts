import { defineConfig } from "vitest/config";
import path from "node:path";
import { testDbUrl } from "./tests/helpers/db-url";

const alias = { "@": path.resolve(import.meta.dirname, "src") };

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        resolve: { alias },
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          environment: "node",
          globalSetup: ["tests/helpers/global-setup.ts"],
          setupFiles: ["tests/helpers/integration-setup.ts"],
          // One database schema is shared, so run files one after another.
          fileParallelism: false,
          testTimeout: 120_000,
          hookTimeout: 60_000,
          env: {
            DATABASE_URL: testDbUrl("slotly_test"),
            NEXTAUTH_SECRET: "test-secret",
            RAZORPAY_KEY_ID: "rzp_test_key",
            RAZORPAY_KEY_SECRET: "test_key_secret",
            RAZORPAY_WEBHOOK_SECRET: "test_webhook_secret",
            BUSINESS_TIMEZONE: "Asia/Kolkata",
            SLOT_HOLD_MINUTES: "10",
            TRUSTED_PROXY_COUNT: "0",
          },
        },
      },
    ],
  },
});
