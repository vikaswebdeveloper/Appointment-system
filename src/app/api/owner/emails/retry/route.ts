import { handle, ok, ownerOrThrow } from "@/lib/api";
import { retryFailedEmails } from "@/lib/mail";

/** Owner: re-queue every failed email and send them now. */
export function POST() {
  return handle(async () => {
    await ownerOrThrow();
    const count = await retryFailedEmails();
    return ok({ requeued: count });
  });
}
