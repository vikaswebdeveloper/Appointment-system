"use client";

import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { REFUND_POLICY } from "@/lib/config";
import { cn, formatINR } from "@/lib/utils";

export function CancelRequest({ bookingId, startAt, amountPaise }: { bookingId: string; startAt: string; amountPaise: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [pct, setPct] = useState<number>(REFUND_POLICY.earlyPercent);

  const openModal = () => {
    const mins = (new Date(startAt).getTime() - Date.now()) / 60000;
    setPct(mins > REFUND_POLICY.thresholdMinutes ? REFUND_POLICY.earlyPercent : REFUND_POLICY.latePercent);
    setOpen(true);
  };
  const refund = Math.round((amountPaise * pct) / 100);

  async function submit() {
    setLoading(true);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not raise ticket");
      toast.success(`Cancellation ticket raised. Once approved you'll get ${formatINR(json.refundPaise)} (${json.refundPercent}%).`);
      setOpen(false);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button variant="outline" className="border-danger/40 text-danger hover:bg-danger/10" onClick={openModal}>
        Request cancellation
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Request cancellation">
        <div className={cn("flex gap-3 rounded-lg border border-border p-4 text-sm", pct === 70 ? "bg-success/10" : "bg-warning/10")}>
          <AlertTriangle className={cn("mt-0.5 h-5 w-5 shrink-0", pct === 70 ? "text-success" : "text-warning")} />
          <div>
            <p className="font-semibold">
              If approved, you&apos;ll get {formatINR(refund)} back ({pct}% of {formatINR(amountPaise)})
            </p>
            <p className="mt-1 text-muted-foreground">
              {pct === 70 ? "You're cancelling more than 1 hour before your slot." : "Your slot starts within 1 hour, so the 50% rate applies."} The refund is issued only after our team approves your ticket.
            </p>
          </div>
        </div>
        <Field label="Reason for cancellation" className="mt-4">
          <Textarea value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} placeholder="Let us know why you're cancelling…" />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Keep booking
          </Button>
          <Button variant="danger" loading={loading} disabled={reason.trim().length < 5} onClick={submit}>
            Raise ticket
          </Button>
        </div>
      </Modal>
    </>
  );
}
