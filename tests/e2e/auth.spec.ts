import { expect, test } from "@playwright/test";
import { CUSTOMER, login, OWNER, STATE } from "./helpers";

test.describe("authentication", () => {
  test("register a new customer and land on My bookings", async ({ page }) => {
    const email = `new${Date.now()}@e2e.test`;
    await page.goto("/register");
    await page.getByLabel("Full name").fill("New Customer");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("Str0ngpass");
    await page.getByLabel("Confirm password").fill("Str0ngpass");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/account\/bookings/);
    await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();
  });

  test("weak password is rejected with a clear message", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill("Weak Pass");
    await page.getByLabel("Email").fill(`weak${Date.now()}@e2e.test`);
    await page.getByLabel("Password", { exact: true }).fill("onlyletters");
    await page.getByLabel("Confirm password").fill("onlyletters");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.locator("[data-sonner-toast]", { hasText: /include a letter and a number/ })).toBeVisible();
    await expect(page).toHaveURL(/\/register/);
  });

  test("wrong password shows a generic error", async ({ page }) => {
    await login(page, CUSTOMER.email, "WrongPass1");
    await expect(page.getByText("Invalid email or password")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("owner logs in and reaches the dashboard", async ({ page }) => {
    await login(page, OWNER.email, OWNER.password);
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Good (morning|afternoon|evening)/);
  });

  test("protected pages redirect to login and come back after", async ({ page }) => {
    await page.goto("/account/profile");
    await expect(page).toHaveURL(/\/login\?callbackUrl=/);
    await page.getByLabel("Email").fill(CUSTOMER.email);
    await page.getByLabel("Password", { exact: true }).fill(CUSTOMER.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/account\/profile/);
  });

  test("callbackUrl cannot redirect to another site (open redirect)", async ({ page }) => {
    await page.goto("/login?callbackUrl=https%3A%2F%2Fevil.example%2Fphish");
    await page.getByLabel("Email").fill(CUSTOMER.email);
    await page.getByLabel("Password", { exact: true }).fill(CUSTOMER.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/localhost:3200\/account\/bookings/);
  });

  test.describe("as a customer", () => {
    test.use({ storageState: STATE.customer });
    test("cannot open the owner dashboard", async ({ page }) => {
      await page.goto("/dashboard");
      await expect(page).toHaveURL(/localhost:3200\/$/);
    });
    test("can log out", async ({ page, context }) => {
      // Use a separate login so the shared customer session stays valid for other tests.
      await context.clearCookies();
      await login(page, CUSTOMER.email, CUSTOMER.password);
      await expect(page).toHaveURL(/\/account\/bookings/);
      // The account menu opens on hover and stays open when its button is clicked.
      await page.getByRole("button", { name: /Demo/ }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.getByRole("menu").getByRole("button", { name: "Log out" }).click();
      await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
      await page.goto("/account/bookings");
      await expect(page).toHaveURL(/\/login/);
    });
  });
});
