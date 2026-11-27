"use client";

import { Check, CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export type PendingRefund = { id: string; customer: string; place: string; code: string; paymentId: string | null; amount: string };

export function PendingRefunds({ items }: { items: PendingRefund[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  if (items.length === 0) return null;

  async function mark(id: string) {
    setBusy(id);
    try {
      const res = await fetch(`/api/owner/bookings/${id}/refunded`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not update");
      toast.success("Marked as refunded");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message || "Could not update");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="mb-6 rounded-lg border border-danger/40 bg-card p-6">
      <div className="flex gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-danger/40 text-danger">
          <CircleAlert className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-2xl">
            {items.length} refund{items.length === 1 ? "" : "s"} to do by hand
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">These customers paid after their hold expired and the slot was taken. The automatic refund failed. Refund them from the Razorpay dashboard, then mark them done.</p>
        </div>
      </div>
      <ul className="mt-4 divide-y divide-border">
        {items.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{i.customer}</p>
              <p className="text-sm text-muted-foreground">
                {i.place} · {i.code}
              </p>
              <p className="font-mono text-xs text-muted-foreground">{i.paymentId ?? "No payment reference"}</p>
            </div>
            <span className="font-semibold">{i.amount}</span>
            <Button size="sm" variant="outline" loading={busy === i.id} onClick={() => mark(i.id)}>
              <Check className="h-4 w-4" />
              Mark refunded
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
