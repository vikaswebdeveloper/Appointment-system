import path from "node:path";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { expect, type Page } from "@playwright/test";
import { E2E_ENV } from "../../playwright.config";

export const DB_FILE = path.resolve(process.cwd(), "prisma/e2e.db");
// Forward slashes so the SQLite URL is identical on Windows (C:\...\e2e.db -> C:/.../e2e.db) and Linux/macOS.
export const db = new PrismaClient({ datasources: { db: { url: `file:${DB_FILE.replace(/\\/g, "/")}` } } });

export const OWNER = { email: E2E_ENV.OWNER_EMAIL, password: E2E_ENV.OWNER_PASSWORD };
export const CUSTOMER = { email: "customer@demo.local", password: "Demo@1234" };
export const STATE = { owner: "test-results/.auth/owner.json", customer: "test-results/.auth/customer.json" };

export const sign = (data: string, secret = E2E_ENV.RAZORPAY_KEY_SECRET) => crypto.createHmac("sha256", secret).update(data).digest("hex");

/**
 * A date (business timezone, IST) at least `min` days from today, as YYYY-MM-DD.
 * `weekdaysOnly` skips Saturday and Sunday. Tests open places with ?date= so they never depend on
 * how many days are left in the current calendar month.
 */
export function dateAhead(min: number, weekdaysOnly = false) {
  const d = new Date(Date.now() + 5.5 * 3_600_000 + min * 86_400_000);
  while (weekdaysOnly && (d.getUTCDay() === 0 || d.getUTCDay() === 6)) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

/** Wait for the page to finish entrance animations (prefers-reduced-motion keeps them short). */
export async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  // html/body use `overflow-x: clip`, so a too-wide element never creates a scrollbar; it is silently cut off.
  // So also look for any visible element that sticks out past the left or right edge of the screen.
  expect(await elementsPastTheEdge(page)).toEqual([]);
}

/**
 * Visible elements whose box extends past the viewport's left/right edge. Skips elements inside intentional
 * horizontal scroll/clip containers, fixed-position layers, and anything still invisible (e.g. waiting for a
 * scroll-triggered entrance animation).
 */
export function elementsPastTheEdge(page: Page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const out: string[] = [];
    const invisible = (el: Element) => {
      for (let n: Element | null = el; n; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.05) return true;
      }
      return false;
    };
    const inScroller = (el: Element) => {
      for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (["auto", "scroll", "hidden", "clip"].includes(cs.overflowX) || cs.position === "fixed") return true;
      }
      return false;
    };
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || (r.right <= vw + 1 && r.left >= -1)) continue;
      if (getComputedStyle(el).position === "fixed" || el.closest(".sr-only, [aria-hidden='true']") || inScroller(el) || invisible(el)) continue;
      const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30);
      out.push(`${el.tagName.toLowerCase()} "${text}" [${Math.round(r.left)}..${Math.round(r.right)} of ${vw}]`);
    }
    return [...new Set(out)].slice(0, 5);
  });
}
