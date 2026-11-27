import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "../helpers/integration-setup";
import { setSessionUser } from "../helpers/integration-setup";
import { ctx, futureSlots, jsonRequest, makePlace, makeUser, resetDb } from "../helpers/factories";
import { subscribe, type LiveEvent } from "@/lib/live";
import { approveTicket, confirmPaidOrder, createHoldAndOrder, raiseCancellationTicket } from "@/lib/booking";
import { getSlotsForDate } from "@/lib/slots";
import * as slotsApi from "@/app/api/places/[id]/slots/route";
import * as schedule from "@/app/api/owner/places/[id]/schedule/route";

let events: LiveEvent[] = [];
let stop = () => {};
beforeEach(async () => {
  await resetDb();
  setSessionUser(null);
  events = [];
  stop = subscribe((e) => events.push(e));
});
afterEach(() => stop());

describe("live events", () => {
  it("a hold, then a payment, announce the affected place and date", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const [s] = futureSlots(place, 3, 1);
    const r = await createHoldAndOrder(place.id, [s], c.id);
    expect(events.at(-1)).toMatchObject({ scope: "place", placeId: place.id, kind: "held", dates: [expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)] });
    await confirmPaidOrder(r.orderId, "pay_live");
    const booked = events.find((e) => e.scope === "place" && e.kind === "booked");
    expect(booked).toMatchObject({ placeId: place.id, detail: { count: 1, customerName: c.name } });
  });

  it("cancellation requests notify the owner; approval frees the slot live", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    await confirmPaidOrder(r.orderId, "pay_x");
    const t = await raiseCancellationTicket(r.bookings[0].id, c.id, "Plans changed");
    expect(events.some((e) => e.scope === "owner" && e.kind === "ticket")).toBe(true);
    await approveTicket(t.id);
    expect(events.some((e) => e.scope === "place" && e.kind === "cancelled")).toBe(true);
  });

  it("owner schedule edits announce a place update (all dates)", async () => {
    const place = await makePlace();
    setSessionUser(await makeUser("OWNER"));
    const days = Array.from({ length: 7 }, (_, weekday) => ({ weekday, isOff: false, openTime: "08:00", closeTime: "20:00" }));
    await schedule.PUT(jsonRequest(`/api/owner/places/${place.id}/schedule`, { days }, { method: "PUT" }), ctx(place.id));
    expect(events.at(-1)).toMatchObject({ scope: "place", placeId: place.id, kind: "place-updated", dates: [] });
  });
});

describe("viewer-aware availability", () => {
  it("a customer's own unpaid hold still shows as available to them, but taken to others", async () => {
    const place = await makePlace();
    const [me, other] = [await makeUser(), await makeUser()];
    const [s] = futureSlots(place, 3, 1);
    await createHoldAndOrder(place.id, [s], me.id);
    const date = events[0].scope === "place" ? events[0].dates[0] : "";
    const mine = await getSlotsForDate(place, date, me.id);
    const theirs = await getSlotsForDate(place, date, other.id);
    expect(mine.slots.find((x) => x.startAt === s)?.available).toBe(1);
    expect(theirs.slots.find((x) => x.startAt === s)?.available).toBe(0);
  });

  it("the slots API applies it for the logged-in viewer", async () => {
    const place = await makePlace();
    const me = await makeUser();
    const [s] = futureSlots(place, 3, 1);
    await createHoldAndOrder(place.id, [s], me.id);
    const date = events[0].scope === "place" ? events[0].dates[0] : "";
    setSessionUser(me);
    const res = await (await slotsApi.GET(jsonRequest(`/api/places/${place.id}/slots?date=${date}`), ctx(place.id))).json();
    expect(res.slots.find((x: { startAt: string }) => x.startAt === s).available).toBe(1);
    setSessionUser(null);
    const anon = await (await slotsApi.GET(jsonRequest(`/api/places/${place.id}/slots?date=${date}`), ctx(place.id))).json();
    expect(anon.slots.find((x: { startAt: string }) => x.startAt === s).available).toBe(0);
  });
});
