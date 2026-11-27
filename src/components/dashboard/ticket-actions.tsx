"use client";

import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { formatINR } from "@/lib/utils";

export function TicketActions({ ticketId, code, refundPaise, percent }: { ticketId: string; code: string; refundPaise: number; percent: number }) {
  const router = useRouter();
  const [mode, setMode] = useState<"approve" | "reject" | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  async function go() {
    if (!mode) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/owner/tickets/${ticketId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: mode, note }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Something went wrong");
      toast.success(mode === "approve" ? `Approved. ${formatINR(refundPaise)} refund started.` : "Ticket rejected. The booking stays confirmed.");
      setMode(null);
      setNote("");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="flex gap-2">
        <Button size="sm" variant="success" onClick={() => setMode("approve")}>
          <Check className="h-4 w-4" />
          Approve
        </Button>
        <Button size="sm" variant="outline" className="border-danger/40 text-danger hover:bg-danger/10" onClick={() => setMode("reject")}>
          <X className="h-4 w-4" />
          Reject
        </Button>
      </div>
      <Modal open={mode !== null} onClose={() => setMode(null)} title={`${mode === "approve" ? "Approve" : "Reject"} cancellation · ${code}`}>
        <p className="text-sm text-muted-foreground">
          {mode === "approve" ? (
            <>
              <strong className="text-foreground">{formatINR(refundPaise)}</strong> ({percent}%) will be refunded to the customer through Razorpay and the slot will be released. This can&apos;t be undone.
            </>
          ) : (
            "The booking will stay confirmed and the customer will get an email."
          )}
        </p>
        <Field label="Note to customer (optional)" className="mt-4">
          <Textarea value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setMode(null)}>
            Cancel
          </Button>
          <Button variant={mode === "approve" ? "success" : "danger"} loading={loading} onClick={go}>
            {mode === "approve" ? "Approve & refund" : "Reject ticket"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
