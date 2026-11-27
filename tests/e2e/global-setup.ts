import fs from "node:fs";
import { chromium } from "@playwright/test";
import { E2E_URL } from "../../playwright.config";
import { CUSTOMER, OWNER, STATE } from "./helpers";

/**
 * The web server (started first by Playwright) resets the e2e database - see prepare-db.mjs.
 * Here we log in once per role and save the sessions, so tests don't hammer the rate-limited login.
 */
export default async function globalSetup() {
  fs.mkdirSync("test-results/.auth", { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  for (const [who, cred] of [["owner", OWNER], ["customer", CUSTOMER]] as const) {
    const page = await browser.newPage({ baseURL: E2E_URL });
    await page.goto("/login");
    await page.getByLabel("Email").fill(cred.email);
    await page.getByLabel("Password", { exact: true }).fill(cred.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL(who === "owner" ? /\/dashboard/ : /\/account\/bookings/, { timeout: 30_000 });
    await page.context().storageState({ path: STATE[who] });
    await page.close();
  }
  await browser.close();
}
