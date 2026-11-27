import { expect, test } from "@playwright/test";
import { settle, dateAhead } from "./helpers";

test.describe("public site", () => {
  const pages: [string, RegExp][] = [
    ["/", /Book your next appointment/i],
    ["/places", /Find a place/i],
    ["/about", /We make booking/i],
    ["/faq", /We.ve got answers/i],
    ["/contact", /hear from you/i],
    ["/legal/terms", /Terms & Conditions/i],
    ["/legal/privacy", /Privacy Policy/i],
    ["/legal/refund", /Refund & Cancellation/i],
    ["/login", /Welcome back/i],
    ["/register", /Create your account/i],
    ["/forgot-password", /Forgot password/i],
  ];
  for (const [path, heading] of pages) {
    test(`${path} renders`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }).first()).toContainText(heading);
      expect(errors).toEqual([]);
    });
  }

  test("unknown pages show the 404 page", async ({ page }) => {
    const res = await page.goto("/does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("This page wandered off")).toBeVisible();
  });

  test("navbar links navigate and highlight", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation").getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL(/\/faq$/);
    await page.getByRole("navigation").getByRole("link", { name: "Book", exact: true }).click();
    await expect(page).toHaveURL(/\/places$/);
  });

  test("theme toggle switches between light and dark and remembers it", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).not.toHaveClass(/dark/);
    await page.getByRole("button", { name: /switch to dark mode/i }).click();
    await expect(html).toHaveClass(/dark/);
    await page.reload();
    await expect(html).toHaveClass(/dark/);
    await page.getByRole("button", { name: /switch to light mode/i }).click();
    await expect(html).not.toHaveClass(/dark/);
  });

  test("places: search and category filter", async ({ page }) => {
    await page.goto("/places");
    await settle(page);
    await expect(page.getByRole("heading", { name: /Green Turf Arena/ })).toBeVisible();
    await page.getByPlaceholder("Search places…").fill("podcast");
    await expect(page.getByRole("heading", { name: "Echo Podcast Studio" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Green Turf Arena/ })).toBeHidden();
    await page.getByPlaceholder("Search places…").fill("");
    await page.getByRole("button", { name: "Fitness" }).click();
    await expect(page.getByRole("heading", { name: "PowerFit Morning Yoga" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Echo Podcast Studio" })).toBeHidden();
    await page.getByPlaceholder("Search places…").fill("zzzz-nothing");
    await expect(page.getByText("No places found")).toBeVisible();
  });

  test("inactive places are hidden from customers", async ({ page }) => {
    await page.goto("/places");
    await expect(page.getByText(/Smile Dental/)).toHaveCount(0);
    expect((await page.goto("/places/smile-dental-checkup"))?.status()).toBe(404);
  });

  test("place page shows hours, closures and the slot picker", async ({ page }) => {
    await page.goto("/places/green-turf-arena");
    await expect(page.getByRole("heading", { name: /Green Turf Arena/ })).toBeVisible();
    await expect(page.getByText("Opening hours")).toBeVisible();
    await expect(page.getByText("Upcoming closures")).toBeVisible();
    await page.locator("button[data-date]:not([disabled])").nth(1).click();
    await expect(page.locator("button[data-slot]").first()).toBeVisible();
  });

  test("selecting slots without logging in sends you to login and back", async ({ page }) => {
    await page.route("https://checkout.razorpay.com/**", (r) => r.fulfill({ contentType: "application/javascript", body: "" }));
    await page.goto(`/places/green-turf-arena?date=${dateAhead(2)}`);
    await page.locator("button[data-slot]:not([disabled])").first().click();
    await page.getByRole("button", { name: /^Pay ₹/ }).click();
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fplaces%2Fgreen-turf-arena/);
  });

  test("the payment library loads only after a slot is picked (keeps the place page fast)", async ({ page }) => {
    const razorpay: string[] = [];
    await page.route("https://checkout.razorpay.com/**", (r) => {
      razorpay.push(r.request().url());
      return r.fulfill({ contentType: "application/javascript", body: "" });
    });
    await page.goto(`/places/green-turf-arena?date=${dateAhead(2)}`);
    await page.waitForLoadState("networkidle");
    expect(razorpay).toEqual([]);
    await page.locator("button[data-slot]:not([disabled])").first().click();
    await expect.poll(() => razorpay.length).toBe(1);
  });

  test("page headings are visible before JavaScript runs (no hidden hero)", async ({ browser, request }) => {
    // Static pages render completely without JavaScript (CSS-only entrance animations end fully visible).
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    for (const path of ["/about", "/faq", "/contact", "/login"]) {
      await page.goto(path);
      const h1 = page.getByRole("heading", { level: 1 }).first();
      await expect(h1).toBeVisible();
      await expect.poll(() => h1.evaluate((el) => {
        for (let n: Element | null = el; n; n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 1) return false;
        return true;
      })).toBe(true);
    }
    await context.close();
    // Data pages stream a skeleton first and swap in the content with a tiny inline script;
    // the real heading is always in the HTML (for crawlers and link previews).
    for (const [path, text] of [["/", "Book your next appointment"], ["/places", "Find a place"], ["/places/green-turf-arena", "Green Turf Arena"]]) {
      const html = await (await request.get(path)).text();
      expect(html).toMatch(new RegExp(`<h1[^>]*>[\\s\\S]*?${text}`));
    }
  });

  test("a loading skeleton shows while a page is on its way", async ({ page }) => {
    await page.goto("/about");
    await page.waitForLoadState("networkidle"); // links in view are prefetched (with their skeleton)
    // Hold the page data so the skeleton stays on screen.
    await page.route(/[?&]_rsc=/, async (r) => { await new Promise((res) => setTimeout(res, 2500)); await r.continue(); });
    await page.getByRole("navigation").getByRole("link", { name: "Book", exact: true }).click();
    await expect(page.getByRole("status", { name: /Loading places/ })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/book it/i, { timeout: 15_000 });
    await expect(page.getByRole("status", { name: /Loading places/ })).toHaveCount(0);
  });

  test("missing and inactive places still answer 404 (checked before the skeleton streams)", async ({ page }) => {
    expect((await page.goto("/places/not-a-real-place"))?.status()).toBe(404);
    expect((await page.goto("/places/smile-dental-check-up"))?.status()).toBe(404);
  });

  test("back and scroll-to-top buttons", async ({ page }) => {
    await page.goto("/");
    await page.goto("/faq");
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/legal/terms");
    await page.mouse.wheel(0, 3000);
    const toTop = page.getByRole("button", { name: "Scroll to top" });
    await expect(toTop).toBeVisible();
    await toTop.click();
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(50);
  });

  test("contact form sends a message", async ({ page }) => {
    await page.goto("/contact");
    await page.getByLabel("Name").fill("E2E Visitor");
    await page.getByLabel("Email").fill("visitor@e2e.test");
    await page.getByLabel("Subject").fill("Question about turf");
    await page.getByLabel("Message").fill("Do you rent out football boots?");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Message sent!")).toBeVisible();
  });

  test("performance budget: key pages load quickly", async ({ page }) => {
    for (const path of ["/", "/places", "/places/green-turf-arena"]) {
      await page.goto(path, { waitUntil: "load" });
      const ms = await page.evaluate(() => {
        const n = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
        return n.loadEventEnd - n.startTime;
      });
      expect(ms, `${path} load time`).toBeLessThan(4000);
    }
  });
});
