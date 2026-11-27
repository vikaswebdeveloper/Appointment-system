import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { resetRateLimits } from "@/lib/security";
import { addDaysToDateString, todayInTz, generateSlotTimes, type PlaceWithSchedule } from "@/lib/slots";

let n = 0;
const uid = () => `${Date.now().toString(36)}${(n++).toString(36)}`;

export async function resetDb() {
  resetRateLimits();
  await prisma.cancellationTicket.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.blockedDate.deleteMany();
  await prisma.weeklySchedule.deleteMany();
  await prisma.place.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.emailOutbox.deleteMany();
  await prisma.user.deleteMany();
}

export const PASSWORD = "Passw0rd!x";
const hash = bcrypt.hashSync(PASSWORD, 4);

export async function makeUser(role: "OWNER" | "CUSTOMER" = "CUSTOMER", over: Partial<{ email: string; name: string }> = {}) {
  const u = await prisma.user.create({
    data: { name: over.name ?? `User ${uid()}`, email: over.email ?? `u${uid()}@test.local`, role, passwordHash: hash },
  });
  return { id: u.id, name: u.name, email: u.email, role: u.role } as const;
}

/** A place open every day 06:00-22:00 with 60-minute slots. */
export async function makePlace(over: Partial<{ capacity: number; pricePaise: number; isActive: boolean; slotMinutes: number }> = {}) {
  const place = await prisma.place.create({
    data: {
      name: `Place ${uid()}`,
      slug: `place-${uid()}`,
      category: "Sports Ground",
      description: "Test place for automated tests",
      pricePaise: over.pricePaise ?? 50000,
      slotMinutes: over.slotMinutes ?? 60,
      capacity: over.capacity ?? 1,
      advanceDays: 30,
      isActive: over.isActive ?? true,
      schedules: { create: Array.from({ length: 7 }, (_, weekday) => ({ weekday, isOff: false, openTime: "06:00", closeTime: "22:00" })) },
    },
    include: { schedules: true, blockedDates: true },
  });
  return place as PlaceWithSchedule;
}

/** ISO start times of real slots `daysAhead` days from today (business timezone). */
export function futureSlots(place: PlaceWithSchedule, daysAhead = 3, count = 3) {
  const date = addDaysToDateString(todayInTz(), daysAhead);
  return generateSlotTimes(place, date)
    .slice(0, count)
    .map((s) => s.startAt.toISOString());
}

/** Build a JSON Request like the browser would send (same-origin headers included). */
export function jsonRequest(url: string, body?: unknown, init: { method?: string; headers?: Record<string, string> } = {}) {
  const text = body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body);
  return new Request(`http://localhost:3000${url}`, {
    method: init.method ?? (body === undefined ? "GET" : "POST"),
    headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000", "x-forwarded-for": "10.0.0.1", ...init.headers },
    body: text,
  });
}

export const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
