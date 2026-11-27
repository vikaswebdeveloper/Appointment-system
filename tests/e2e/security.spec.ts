import { expect, test } from "@playwright/test";
import { db, STATE } from "./helpers";

test.describe("security", () => {
  test("security headers are set on pages and APIs", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"]).toContain("object-src 'none'");
    expect(h["content-security-policy"]).not.toContain("unsafe-eval");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["strict-transport-security"]).toContain("max-age=");
    expect(h["x-powered-by"]).toBeUndefined();
    const api = await request.get("/api/places/x/slots?date=2030-01-01");
    expect(api.headers()["cache-control"]).toContain("no-store");
  });

  test("session cookie is HttpOnly and SameSite", async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: STATE.customer });
    const cookie = (await ctx.cookies()).find((c) => c.name.includes("session-token"));
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("Lax");
    await ctx.close();
  });

  test("cross-site POSTs to the API are blocked (CSRF)", async ({ request }) => {
    const res = await request.post("/api/contact", {
      headers: { origin: "https://evil.example" },
      data: { name: "Evil", email: "e@evil.example", subject: "spam spam", message: "cross-site request" },
    });
    expect(res.status()).toBe(403);
  });

  test("protected APIs reject anonymous callers", async ({ request }) => {
    const h = { origin: "http://localhost:3200" };
    expect((await request.post("/api/bookings", { headers: h, data: { placeId: "x", startAts: ["y"] } })).status()).toBe(401);
    expect((await request.post("/api/owner/places", { headers: h, data: {} })).status()).toBe(401);
    expect((await request.patch("/api/profile", { headers: h, data: { name: "x" } })).status()).toBe(401);
  });

  test.describe("as a customer", () => {
    test.use({ storageState: STATE.customer });
    test("owner APIs return 403", async ({ page }) => {
      await page.goto("/");
      const status = await page.evaluate(async () => (await fetch("/api/owner/places", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status);
      expect(status).toBe(403);
    });
  });

  test("user-supplied HTML is shown as text, never executed (stored XSS)", async ({ page, browser }) => {
    const payload = `<img src=x onerror="window.__xss=1">Hello`;
    await page.goto("/contact");
    await page.getByLabel("Name").fill("Xss Tester");
    await page.getByLabel("Email").fill("xss@e2e.test");
    await page.getByLabel("Subject").fill(payload);
    await page.getByLabel("Message").fill(`<script>window.__xss=1</script> message body`);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Message sent!")).toBeVisible();

    const owner = await browser.newContext({ storageState: STATE.owner });
    const op = await owner.newPage();
    await op.goto("/dashboard/messages");
    await op.getByRole("button", { name: /onerror/ }).click();
    await expect(op.getByText("<script>window.__xss=1</script> message body")).toBeVisible();
    expect(await op.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
    await owner.close();
  });

  test("login is rate-limited after repeated failures", async ({ page }) => {
    const email = `brute${Date.now()}@e2e.test`;
    let blocked = false;
    for (let i = 0; i < 10 && !blocked; i++) {
      await page.goto("/login");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password", { exact: true }).fill(`Guess${i}pass`);
      await page.getByRole("button", { name: "Log in" }).click();
      const toast = page.locator("[data-sonner-toast]").filter({ hasText: /Too many login attempts|Invalid email or password/ }).last();
      await expect(toast).toBeVisible();
      blocked = /Too many/.test((await toast.textContent()) ?? "");
    }
    expect(blocked).toBe(true);
  });

  test("reset-password rejects forged tokens", async ({ request }) => {
    const res = await request.post("/api/reset-password", { headers: { origin: "http://localhost:3200" }, data: { token: "a".repeat(64), password: "N3wpassword" } });
    expect(res.status()).toBe(400);
  });

  test("passwords are never stored in plain text", async () => {
    const users = await db.user.findMany({ select: { passwordHash: true } });
    for (const u of users) if (u.passwordHash) expect(u.passwordHash).toMatch(/^\$2[aby]\$/);
  });
});
