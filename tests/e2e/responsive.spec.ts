import { expect, test } from "@playwright/test";
import { dateAhead, db, expectNoHorizontalScroll, settle, STATE } from "./helpers";

/*
 * Runs in every device project of playwright.config.ts (small phone 320px, Pixel 7, landscape phone, iPad):
 * no page may scroll sideways or have content cut off at the screen edge.
 */
const PUBLIC = ["/", "/places", "/places/green-turf-arena", "/about", "/faq", "/contact", "/login", "/register", "/forgot-password", "/legal/terms", "/legal/refund"];
const CUSTOMER = ["/account/bookings", "/account/profile"];
const OWNER = ["/dashboard", "/dashboard/places", "/dashboard/places/new", "/dashboard/bookings", "/dashboard/tickets", "/dashboard/payments", "/dashboard/customers", "/dashboard/messages"];

test.use({ reducedMotion: "reduce" });

test.describe("public pages fit the screen", () => {
  for (const path of PUBLIC) {
    test(`${path}`, async ({ page }) => {
      await page.goto(path);
      await settle(page);
      await expectNoHorizontalScroll(page);
    });
  }

  test("mobile menu opens and navigates", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Toggle menu" });
    test.skip(!(await toggle.isVisible()), "desktop navigation is shown at this width");
    await toggle.click();
    await page.getByRole("link", { name: "Contact" }).last().click();
    await expect(page).toHaveURL(/\/contact$/);
  });
});

test.describe("customer pages fit the screen", () => {
  test.use({ storageState: STATE.customer });
  for (const path of CUSTOMER) {
    test(`${path}`, async ({ page }) => {
      await page.goto(path);
      await settle(page);
      await expectNoHorizontalScroll(page);
    });
  }

  test("booking detail fits, and its cancel dialog covers the whole screen", async ({ page }) => {
    const b = await db.booking.findFirstOrThrow({ where: { customer: { email: "customer@demo.local" }, status: "CONFIRMED", startAt: { gt: new Date(Date.now() + 86_400_000) } } });
    await page.goto(`/account/bookings/${b.id}`);
    await settle(page);
    await expectNoHorizontalScroll(page);
    await page.getByRole("button", { name: "Request cancellation" }).click();
    const box = await page.getByRole("dialog").boundingBox();
    const vp = page.viewportSize()!;
    expect(box && box.x >= 0 && box.x + box.width <= vp.width + 1 && box.y >= 0).toBe(true);
  });

  test("on phones the scroll-to-top button never covers the Pay button", async ({ page }) => {
    await page.goto(`/places/focus-meeting-room?date=${dateAhead(3, true)}`);
    await settle(page);
    await page.locator("button[data-slot]:not([disabled])").first().click();
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(600);
    const pay = page.getByRole("button", { name: /^Pay ₹/ }).last();
    const top = page.getByRole("button", { name: "Scroll to top" });
    test.skip(!(await top.isVisible()), "no scroll-to-top button at this size");
    const [a, b] = [await pay.boundingBox(), await top.boundingBox()];
    const overlap = a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    expect(overlap).toBeFalsy();
  });
});

test.describe("owner pages fit the screen", () => {
  test.use({ storageState: STATE.owner });
  for (const path of OWNER) {
    test(`${path}`, async ({ page }) => {
      await page.goto(path);
      await settle(page);
      await expectNoHorizontalScroll(page);
    });
  }

  test("place editor tabs fit (incl. weekly hours)", async ({ page }) => {
    const p = await db.place.findFirstOrThrow({ where: { isActive: true } });
    for (const tab of ["", "?tab=hours", "?tab=off"]) {
      await page.goto(`/dashboard/places/${p.id}${tab}`);
      await settle(page);
      await expectNoHorizontalScroll(page);
    }
  });

  test("dialogs sit above the sticky dashboard header", async ({ page }) => {
    await page.goto("/dashboard/tickets");
    await settle(page);
    await page.getByRole("button", { name: "Approve" }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // The dialog's title must be the topmost element at its position (not hidden under the header).
    const covered = await dialog.evaluate((d) => {
      const h = d.querySelector("h3")!.getBoundingClientRect();
      const top = document.elementFromPoint(h.left + 4, h.top + h.height / 2);
      return !d.contains(top);
    });
    expect(covered).toBe(false);
  });
});
