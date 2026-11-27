import { z } from "zod";
import { handle, limitOrThrow, ok, parseBody, userOrThrow } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { raiseCancellationTicket } from "@/lib/booking";

const schema = z.object({ reason: z.string().trim().min(5, "Please tell us a little more (min 5 characters)").max(1000) });

export function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await userOrThrow();
    limitOrThrow(`cancel:${user.id}`, LIMITS.cancelBooking);
    const { id } = await params;
    const { reason } = await parseBody(req, schema);
    const ticket = await raiseCancellationTicket(id, user.id, reason);
    return ok({ ticketId: ticket.id, refundPercent: ticket.refundPercent, refundPaise: ticket.refundPaise });
  });
}
