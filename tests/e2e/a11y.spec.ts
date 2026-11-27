import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { settle, STATE } from "./helpers";

/** Automated accessibility audit (WCAG 2.1 A/AA) - fails on serious or critical issues. */
async function audit(page: import("@playwright/test").Page) {
  await settle(page);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  return bad.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
}

test.use({ reducedMotion: "reduce" });

for (const scheme of ["light", "dark"] as const) {
  test.describe(`accessibility (${scheme})`, () => {
    test.use({ colorScheme: scheme });
    for (const path of ["/", "/places", "/places/green-turf-arena", "/about", "/faq", "/contact", "/login", "/register", "/legal/refund"]) {
      test(`public ${path}`, async ({ page }) => {
        await page.goto(path);
        expect(await audit(page)).toEqual([]);
      });
    }
  });
}

test.describe("accessibility (signed in)", () => {
  test.use({ storageState: STATE.owner, reducedMotion: "reduce" });
  for (const path of ["/dashboard", "/dashboard/bookings", "/dashboard/places/new", "/dashboard/tickets"]) {
    test(`owner ${path}`, async ({ page }) => {
      await page.goto(path);
      expect(await audit(page)).toEqual([]);
    });
  }
});
