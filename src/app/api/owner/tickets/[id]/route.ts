import { z } from "zod";
import { handle, ok, ownerOrThrow, parseBody } from "@/lib/api";
import { approveTicket, rejectTicket } from "@/lib/booking";

const schema = z.object({ action: z.enum(["approve", "reject"]), note: z.string().trim().max(500).optional() });

export function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const { action, note } = await parseBody(req, schema);
    if (action === "approve") await approveTicket(id, note || undefined);
    else await rejectTicket(id, note || undefined);
    return ok();
  });
}
