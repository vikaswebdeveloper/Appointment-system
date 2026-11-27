/**
 * Runs once when the Next.js server starts.
 * Starts the email outbox sweeper (Node.js runtime only; not in the edge middleware runtime).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startOutboxSweeper } = await import("./lib/mail");
    startOutboxSweeper();
  }
}
