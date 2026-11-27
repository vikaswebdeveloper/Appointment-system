import { expect, test } from "@playwright/test";
import { db, settle, STATE } from "./helpers";

test.use({ storageState: STATE.owner });

test.describe("owner dashboard", () => {
  test("overview shows KPIs, graphs and donut charts; range filter works", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Good (morning|afternoon|evening)/);
    for (const t of ["Net revenue", "Paid bookings per day", "Bookings by status", "Revenue by place"]) await expect(page.getByRole("heading", { name: t, exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "+ New place" })).toHaveCount(0);
    await expect(page.locator(".recharts-area-curve")).toBeVisible();
    await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
    await expect(page.locator(".recharts-pie-sector").first()).toBeVisible();
    // Full place names in the legend (not truncated)
    await expect(page.getByText("Green Turf Arena - 5-a-side").first()).toBeVisible();
    // "View website" stays in the same tab
    await expect(page.getByRole("link", { name: "View website" })).not.toHaveAttribute("target", "_blank");
    await page.getByRole("radio", { name: "7 days" }).click();
    await expect(page.getByRole("radio", { name: "7 days" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "Show table" }).click();
    await expect(page.getByRole("columnheader", { name: "Net revenue" })).toBeVisible();
  });

  test("create a place, set weekly hours and an off day", async ({ page }) => {
    const name = `E2E Court ${Date.now()}`;
    await page.goto("/dashboard/places/new");
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Category").click();
    await page.getByRole("option", { name: "Fitness" }).click();
    await page.getByLabel("Description").fill("Indoor court created by an automated test.");
    await page.getByLabel("Price per slot (₹)").fill("350");
    await page.getByLabel("Slot duration (minutes)").fill("45");
    await page.getByRole("button", { name: "Create place" }).click();
    await expect(page).toHaveURL(/\/dashboard\/places\/.+\?tab=hours/);

    await page.getByRole("switch", { name: "Sunday open" }).click();
    await page.getByRole("button", { name: "Save weekly hours" }).click();
    await expect(page.getByText("Weekly hours saved")).toBeVisible();

    await page.getByRole("button", { name: "Off days" }).click();
    // Styled date picker: open, go to next month, pick the 15th
    await page.getByLabel("Date", { exact: true }).click();
    const picker = page.getByRole("dialog");
    await picker.getByRole("button", { name: "Next month" }).click();
    await picker.locator("button[data-date$='-15']").click();
    await expect(picker).toBeHidden();
    await page.getByLabel("Reason (shown to customers)").fill("Test holiday");
    await page.getByRole("button", { name: "Block date" }).click();
    await expect(page.getByText("Test holiday")).toBeVisible();

    const place = await db.place.findFirstOrThrow({ where: { name }, include: { schedules: true, blockedDates: true } });
    expect(place).toMatchObject({ category: "Fitness", pricePaise: 35000, slotMinutes: 45 });
    expect(place.schedules.find((s) => s.weekday === 0)?.isOff).toBe(false);
    expect(place.blockedDates[0].reason).toBe("Test holiday");
    expect(place.blockedDates[0].date).toMatch(/^\d{4}-\d{2}-15$/);
  });

  test("place form rejects an unsafe image URL", async ({ page }) => {
    await page.goto("/dashboard/places/new");
    await page.getByLabel("Name").fill("Bad image");
    await page.getByLabel("Description").fill("Trying a javascript: image URL");
    await page.getByLabel("Image URL (optional)").fill("javascript:alert(document.cookie)");
    await page.getByRole("button", { name: "Create place" }).click();
    await expect(page.getByText(/https:\/\/ link/)).toBeVisible();
  });

  test("bookings: dropdown filters, search and date range", async ({ page }) => {
    await page.goto("/dashboard/bookings");
    await settle(page);
    await page.getByRole("button", { name: /^Status:/ }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.getByRole("option", { name: /Cancelled/i }).click();
    await expect(page).toHaveURL(/status=CANCELLED/);
    await expect(page.locator("tbody tr").first()).toContainText("Cancelled");
    await settle(page); // let the filter navigation finish before opening the next dropdown

    // keyboard navigation in the dropdown
    await page.getByRole("button", { name: /^Place:/ }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/place=/);

    await page.getByRole("button", { name: "Clear filters" }).click();
    await page.getByLabel("Search").fill("BK-DEMO0001");
    await expect(page).toHaveURL(/q=BK-DEMO0001/);
    await expect(page.locator("tbody tr")).toHaveCount(1);

    // date pickers sit on their own row, aligned right, and work
    const search = await page.getByLabel("Search").boundingBox();
    const fromBtn = page.getByRole("button", { name: /^From date/ });
    const from = await fromBtn.boundingBox();
    expect(from!.y).toBeGreaterThan(search!.y + search!.height - 1);
    await fromBtn.click();
    await page.getByRole("dialog").getByRole("button", { name: "Today" }).click();
    await expect(page).toHaveURL(/from=\d{4}-\d{2}-\d{2}/);

    // table never scrolls sideways
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("tickets, payments, customers and messages pages show data", async ({ page }) => {
    await page.goto("/dashboard/tickets");
    await expect(page.getByRole("button", { name: "Approve" }).first()).toBeVisible();
    await page.getByRole("link", { name: "Resolved" }).click();
    await expect(page.getByText(/Approved|Rejected/).first()).toBeVisible();
    await page.goto("/dashboard/payments");
    await expect(page.getByText("Gross collected").first()).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();
    await page.goto("/dashboard/customers");
    // .first(): the mouse may rest over a truncated email, whose tooltip repeats the text
    await expect(page.getByText("customer@demo.local").first()).toBeVisible();
    await page.goto("/dashboard/messages");
    await page.getByRole("button", { name: /Parking at Green Turf/ }).click();
    await expect(page.getByText(/parking available near the turf/)).toBeVisible();
  });

  test("dashboard pages show a matching skeleton while loading; unknown place ids answer 404", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");
    await page.route(/[?&]_rsc=/, async (r) => { await new Promise((res) => setTimeout(res, 2500)); await r.continue(); });
    await page.getByRole("link", { name: /^Bookings/ }).first().click();
    await expect(page.getByRole("status", { name: /Loading bookings/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Bookings", level: 1 })).toBeVisible({ timeout: 15_000 });
    await page.unrouteAll({ behavior: "ignoreErrors" });
    expect((await page.goto("/dashboard/places/not-a-real-id"))?.status()).toBe(404);
  });
});
