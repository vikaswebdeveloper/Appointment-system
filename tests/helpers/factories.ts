import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { resetRateLimits } from "@/lib/security";
import { addDaysToDateString, todayInTz, generateSlotTimes, type PlaceWithSchedule } from "@/lib/slots";

let n = 0;
const uid = () => `${Date.now().toString(36)}${(n++).toString(36)}`;

export async function resetDb() {
  resetRateLimits();
  // One atomic TRUNCATE of every table in the throwaway test schema (never "public"): row-by-row deletes can
  // race with work still finishing from the previous test on PostgreSQL.
  const s = new URL(process.env.DATABASE_URL ?? "postgresql://x/y").searchParams.get("schema");
  if (s !== "slotly_test") throw new Error("Refusing to reset: DATABASE_URL must use the slotly_test schema.");
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = ${s} AND tablename <> '_prisma_migrations'`;
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables.map((t) => `"slotly_test"."${t.tablename}"`).join(", ")} CASCADE`);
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
