"use client";

import { MailWarning, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export type FailedEmail = { id: string; subject: string; to: string; when: string; error: string | null; attempts: number };

export function FailedEmails({ items, total }: { items: FailedEmail[]; total: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  if (total === 0) return null;

  async function retry() {
    setLoading(true);
    try {
      const res = await fetch("/api/owner/emails/retry", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not retry");
      toast.success(`${json.requeued} email${json.requeued === 1 ? "" : "s"} queued again. Sending now.`);
      setTimeout(() => router.refresh(), 2500);
    } catch (e) {
      toast.error((e as Error).message || "Could not retry");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mb-6 rounded-lg border border-danger/40 bg-card p-6">
      <div className="flex flex-wrap items-start gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-danger/40 text-danger">
          <MailWarning className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl">
            {total} email{total === 1 ? "" : "s"} could not be sent
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Customers may be missing confirmations or reset links. Check the email settings, then retry.</p>
        </div>
        <Button size="sm" variant="outline" loading={loading} onClick={retry}>
          <RotateCcw className="h-4 w-4" />
          Retry now
        </Button>
      </div>
      <ul className="mt-4 divide-y divide-border">
        {items.map((i) => (
          <li key={i.id} className="py-3 text-sm">
            <div className="flex justify-between gap-4">
              <p className="font-medium">{i.subject}</p>
              <span className="shrink-0 text-xs text-muted-foreground">
                {i.attempts} attempt{i.attempts === 1 ? "" : "s"}
              </span>
            </div>
            <p className="text-muted-foreground">
              to {i.to} · {i.when}
            </p>
            <p className="text-danger">{i.error || "Unknown error"}</p>
          </li>
        ))}
      </ul>
      {total > items.length && <p className="mt-3 text-sm text-muted-foreground">and {total - items.length} more</p>}
    </section>
  );
}
