import { prisma } from "@/lib/prisma";
import { fail, handle, ipOf, limitOrThrow, ok } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { getSlotsForDate } from "@/lib/slots";
import { apiUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    limitOrThrow(`slots:${ipOf(req)}`, LIMITS.slots);
    const { id } = await params;
    const date = new URL(req.url).searchParams.get("date") || "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail("Invalid date");
    const place = await prisma.place.findUnique({ where: { id }, include: { schedules: true, blockedDates: true } });
    if (!place || !place.isActive) return fail("Not found", 404);
    const viewer = await apiUser();
    return ok(await getSlotsForDate(place, date, viewer?.id));
  });
}
