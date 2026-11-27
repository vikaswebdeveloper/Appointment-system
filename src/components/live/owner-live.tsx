"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLive, type LiveMessage } from "./use-live";
import { formatINR } from "@/lib/utils";

/**
 * Keeps every owner dashboard page live: on any booking/ticket/message change it re-renders the
 * current page with fresh server data (router.refresh) and shows a short notice for new activity.
 * Renders nothing (no on-screen indicator).
 */
export function OwnerLive() {
  const router = useRouter();
  useLive("/api/live?owner=1", (events: LiveMessage[]) => {
    for (const e of events) {
      const d = e.detail ?? {};
      if (e.scope === "place" && e.kind === "booked" && Number(d.count) > 0) {
        const more = Number(d.count) > 1 ? ` (+${Number(d.count) - 1} more)` : "";
        toast.success(`New booking: ${d.customerName} · ${d.placeName}`, { description: `${d.firstSlot}${more} · ${formatINR(Number(d.amountPaise))}` });
      } else if (e.scope === "owner" && e.kind === "ticket") {
        toast.info("New cancellation request", { description: d.code ? `Booking ${d.code}` : undefined });
      } else if (e.scope === "owner" && e.kind === "message") {
        toast.info("New message from the contact form");
      }
    }
    router.refresh();
  });
  return null;
}
