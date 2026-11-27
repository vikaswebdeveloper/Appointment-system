import { addMinutes } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import type { BlockedDate, Place, WeeklySchedule } from "@prisma/client";
import { prisma } from "./prisma";
import { BUSINESS_TZ } from "./config";

export type Slot = {
  startAt: string; // ISO
  endAt: string;
  label: string; // "9:00 AM"
  available: number;
  capacity: number;
  isPast: boolean;
};

export type NextAvailable = { date: string; startAt: string; label: string; dateLabel: string } | null;

export type PlaceWithSchedule = Place & { schedules: WeeklySchedule[]; blockedDates: BlockedDate[] };

/** Statuses that occupy a seat. PENDING only counts while its hold is valid (handled via seat=null on expiry). */
export const SEAT_HOLDING = ["PENDING", "CONFIRMED", "CANCEL_REQUESTED", "COMPLETED"] as const;

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function todayInTz() {
  return formatInTimeZone(new Date(), BUSINESS_TZ, "yyyy-MM-dd");
}

/** Weekday (0=Sun) of a YYYY-MM-DD calendar date. */
export function weekdayOf(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDaysToDateString(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** Why a date is not bookable, or null if it is. */
export function dateClosedReason(place: PlaceWithSchedule, date: string): string | null {
  const today = todayInTz();
  if (date < today) return "This date has passed";
  if (date > addDaysToDateString(today, place.advanceDays)) return `Bookings open ${place.advanceDays} days in advance`;
  const blocked = place.blockedDates.find((b) => b.date === date);
  if (blocked) return blocked.reason || "Closed on this day";
  const sched = place.schedules.find((s) => s.weekday === weekdayOf(date));
  if (!sched || sched.isOff) return "Weekly off day";
  return null;
}

/** Generate the theoretical slots for a date (no availability info). */
export function generateSlotTimes(place: PlaceWithSchedule, date: string) {
  const sched = place.schedules.find((s) => s.weekday === weekdayOf(date));
  if (!sched || sched.isOff) return [];
  const open = toMinutes(sched.openTime);
  const close = toMinutes(sched.closeTime);
  const out: { startAt: Date; endAt: Date }[] = [];
  const midnight = fromZonedTime(`${date}T00:00:00`, BUSINESS_TZ);
  for (let t = open; t + place.slotMinutes <= close; t += place.slotMinutes) {
    const startAt = addMinutes(midnight, t);
    out.push({ startAt, endAt: addMinutes(startAt, place.slotMinutes) });
  }
  return out;
}

/**
 * Seat counts for every slot start in [from, to] (one query). Expired holds don't count, and
 * the viewer's own unpaid holds don't count for the viewer (so their own "Pay" doesn't hide their slots).
 */
async function takenCounts(placeId: string, from: Date, to: Date, viewerId?: string) {
  const now = new Date();
  const taken = await prisma.booking.groupBy({
    by: ["startAt"],
    where: {
      placeId,
      seat: { not: null },
      startAt: { gte: from, lte: to },
      OR: [
        { status: { in: ["CONFIRMED", "CANCEL_REQUESTED", "COMPLETED"] } },
        { status: "PENDING", holdExpiresAt: { gt: now }, ...(viewerId ? { customerId: { not: viewerId } } : {}) },
      ],
    },
    _count: { _all: true },
  });
  return new Map(taken.map((t) => [t.startAt.getTime(), t._count._all]));
}

/**
 * First bookable slot on or after `fromDate` within the booking window, or null.
 * Powers friendly empty states ("Fully booked - next opening is Tue, 2 Dec at 10:00 AM").
 */
export async function findNextAvailable(place: PlaceWithSchedule, fromDate: string, viewerId?: string): Promise<NextAvailable> {
  const today = todayInTz();
  const last = addDaysToDateString(today, place.advanceDays);
  const start = fromDate < today ? today : fromDate;
  const now = new Date();
  const candidates: { date: string; startAt: Date }[] = [];
  for (let d = start; d <= last; d = addDaysToDateString(d, 1)) {
    if (dateClosedReason(place, d)) continue;
    for (const t of generateSlotTimes(place, d)) if (t.startAt > now) candidates.push({ date: d, startAt: t.startAt });
  }
  if (!candidates.length) return null;
  const taken = await takenCounts(place.id, candidates[0].startAt, candidates[candidates.length - 1].startAt, viewerId);
  const hit = candidates.find((c) => (taken.get(c.startAt.getTime()) ?? 0) < place.capacity);
  if (!hit) return null;
  return {
    date: hit.date,
    startAt: hit.startAt.toISOString(),
    label: formatInTimeZone(hit.startAt, BUSINESS_TZ, "h:mm a"),
    dateLabel: formatInTimeZone(hit.startAt, BUSINESS_TZ, "EEE, d MMM"),
  };
}

export async function getSlotsForDate(
  place: PlaceWithSchedule,
  date: string,
  viewerId?: string,
): Promise<{ closed: string | null; slots: Slot[]; nextAvailable: NextAvailable }> {
  const closed = dateClosedReason(place, date);
  if (closed) return { closed, slots: [], nextAvailable: await findNextAvailable(place, addDaysToDateString(date, 1), viewerId) };
  const times = generateSlotTimes(place, date);
  if (!times.length) return { closed: "No slots on this day", slots: [], nextAvailable: await findNextAvailable(place, addDaysToDateString(date, 1), viewerId) };

  const now = new Date();
  const takenMap = await takenCounts(place.id, times[0].startAt, times[times.length - 1].startAt, viewerId);
  const slots: Slot[] = times.map(({ startAt, endAt }) => ({
    startAt: startAt.toISOString(),
    endAt: endAt.toISOString(),
    label: formatInTimeZone(startAt, BUSINESS_TZ, "h:mm a"),
    capacity: place.capacity,
    available: Math.max(0, place.capacity - (takenMap.get(startAt.getTime()) ?? 0)),
    isPast: startAt <= now,
  }));
  // Nothing left to book on this day: point to the next opening.
  const bookable = slots.some((x) => !x.isPast && x.available > 0);
  return { closed: null, slots, nextAvailable: bookable ? null : await findNextAvailable(place, addDaysToDateString(date, 1), viewerId) };
}

/** Validate a requested start time is a real slot of this place. */
export function isValidSlot(place: PlaceWithSchedule, startAt: Date) {
  const date = formatInTimeZone(startAt, BUSINESS_TZ, "yyyy-MM-dd");
  if (dateClosedReason(place, date)) return null;
  return generateSlotTimes(place, date).find((s) => s.startAt.getTime() === startAt.getTime()) ?? null;
}
