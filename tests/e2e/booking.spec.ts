import { expect, test, type Page } from "@playwright/test";
import { CUSTOMER, db, settle, sign, STATE, dateAhead } from "./helpers";

/**
 * Full customer journey in the real UI. Razorpay is the only thing simulated:
 *  - the order-creation call is answered by the test (no real Razorpay account in CI),
 *  - the checkout popup is replaced by a stub that "pays" and returns a correctly signed response,
 *  - signature verification and confirmation run for real on the server.
 * (Hold/seat logic behind POST /api/bookings is covered by the integration tests.)
 */
async function stubRazorpay(page: Page) {
  await page.route("https://checkout.razorpay.com/**", (r) => r.fulfill({ contentType: "application/javascript", body: "" }));
  await page.exposeFunction("__e2eSign", (orderId: string, paymentId: string) => sign(`${orderId}|${paymentId}`));
  await page.addInitScript(() => {
    type Opts = { order_id: string; handler: (r: unknown) => void };
    (window as unknown as { Razorpay: unknown }).Razorpay = class {
      constructor(private o: Opts) {}
      on() {}
      async open() {
        const payId = `pay_e2e_${Date.now()}`;
        const sig = await (window as unknown as { __e2eSign: (a: string, b: string) => Promise<string> }).__e2eSign(this.o.order_id, payId);
        this.o.handler({ razorpay_order_id: this.o.order_id, razorpay_payment_id: payId, razorpay_signature: sig });
      }
    };
  });
  await page.route("**/api/bookings", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const { placeId, startAts } = JSON.parse(route.request().postData() || "{}");
    const place = await db.place.findUniqueOrThrow({ where: { id: placeId } });
    const customer = await db.user.findUniqueOrThrow({ where: { email: CUSTOMER.email } });
    const orderId = `order_e2e_${Date.now()}`;
    const payment = await db.payment.create({ data: { customerId: customer.id, razorpayOrderId: orderId, amountPaise: place.pricePaise * startAts.length } });
    const codes: string[] = [];
    for (const [i, iso] of (startAts as string[]).entries()) {
      const code = `BK-E2E${Date.now().toString(36).slice(-4).toUpperCase()}${i}`;
      codes.push(code);
      const startAt = new Date(iso);
      const used = await db.booking.count({ where: { placeId, startAt, seat: { not: null } } });
      await db.booking.create({
        data: { code, placeId, customerId: customer.id, startAt, endAt: new Date(startAt.getTime() + place.slotMinutes * 60_000), seat: used, amountPaise: place.pricePaise, status: "PENDING", holdExpiresAt: new Date(Date.now() + 600_000), paymentId: payment.id },
      });
    }
    await route.fulfill({
      json: { paymentId: payment.id, bookingCodes: codes, orderId, amount: payment.amountPaise, currency: "INR", keyId: "rzp_test_e2e", placeName: place.name, holdMinutes: 10, prefill: {} },
    });
  });
}

test.describe("customer booking journey", () => {
  test.use({ storageState: STATE.customer });

  test("select several slots, pay, see confirmation, then request a cancellation", async ({ page }) => {
    await stubRazorpay(page);
    // Open the place on a weekday a few days out (the meeting room is closed on Sundays and short on Saturdays).
    // Using ?date= keeps the test independent of how many days are left in the current month.
    const date = dateAhead(3, true);
    await page.goto(`/places/focus-meeting-room?date=${date}`);
    await settle(page);
    await expect(page.locator(`button[data-date="${date}"]`)).toHaveAttribute("aria-pressed", "true");
    const free = page.locator("button[data-slot]:not([disabled])");
    await expect(free.first()).toBeVisible();
    await free.nth(0).click();
    await free.nth(1).click();
    await free.nth(2).click();
    await free.nth(2).click(); // tap again removes it
    await expect(page.getByText("2 × ₹400")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pay ₹800" })).toBeEnabled();

    await page.getByRole("button", { name: "Pay ₹800" }).click();
    await expect(page).toHaveURL(/\/booking\/success\?payment=/, { timeout: 20_000 });
    await expect(page.getByText("2 slots confirmed")).toBeVisible();

    // Server really verified the signature and confirmed both bookings.
    const paymentId = new URL(page.url()).searchParams.get("payment")!;
    const confirmed = await db.booking.findMany({ where: { paymentId } });
    expect(confirmed.map((b) => b.status)).toEqual(["CONFIRMED", "CONFIRMED"]);

    // Cancel one slot.
    await page.locator("a[href^='/account/bookings/']").first().click();
    await page.getByRole("button", { name: "Request cancellation" }).click();
    await expect(page.getByText(/you.ll get ₹280 back \(70% of ₹400\)/)).toBeVisible();
    await page.getByLabel("Reason for cancellation").fill("Meeting moved online");
    await page.getByRole("button", { name: "Raise ticket" }).click();
    await expect(page.getByText("Cancellation ticket", { exact: true })).toBeVisible();
    await expect(page.getByText("Cancellation requested").first()).toBeVisible();
  });

  test("My bookings shows upcoming, past and cancelled tabs", async ({ page }) => {
    await page.goto("/account/bookings");
    await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();
    for (const tab of ["Upcoming", "Past", "Cancelled"]) {
      await page.getByRole("button", { name: new RegExp(`^${tab}`) }).click();
      await expect(page.locator("a[href^='/account/bookings/']").or(page.getByText(/^No .* bookings$/)).first()).toBeVisible();
    }
  });

  test("a customer cannot view another customer's booking", async ({ page }) => {
    const other = await db.booking.findFirstOrThrow({ where: { customer: { email: { not: CUSTOMER.email } } } });
    const res = await page.goto(`/account/bookings/${other.id}`);
    expect(res?.status()).toBe(404);
  });
});

test.describe("owner handles the cancellation", () => {
  test.use({ storageState: STATE.owner });

  test("reject keeps the booking; approve without Razorpay keys fails safely and stays open", async ({ page }) => {
    await page.goto("/dashboard/tickets");
    const card = page.locator("[data-ticket]", { hasText: "Meeting moved online" }).first();
    await expect(card).toBeVisible();

    // Approve → refund call fails (fake keys) → clear error, ticket still open.
    await card.getByRole("button", { name: "Approve" }).click();
    await page.getByRole("button", { name: "Approve & refund" }).click();
    await expect(page.getByText(/Refund failed/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(card).toBeVisible();

    await card.getByRole("button", { name: "Reject" }).click();
    await page.getByLabel("Note to customer (optional)").fill("Sorry, too close to the date");
    await page.getByRole("button", { name: "Reject ticket" }).click();
    await expect(page.getByText(/Ticket rejected/)).toBeVisible();
    await expect(page.locator("[data-ticket]", { hasText: "Meeting moved online" })).toHaveCount(0);
  });
});
