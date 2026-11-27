"use client";

import { CalendarOff, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input } from "@/components/ui/input";
import { formatDateString } from "@/lib/utils";

export function BlockedDates({ placeId, today, items }: { placeId: string; today: string; items: { id: string; date: string; reason: string | null }[] }) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const upcoming = items.filter((i) => i.date >= today).sort((a, b) => a.date.localeCompare(b.date));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return void toast.error("Choose a date to block");
    setLoading(true);
    try {
      const res = await fetch(`/api/owner/places/${placeId}/blocked`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date, reason }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not block date");
      toast.success("Date blocked");
      setDate("");
      setReason("");
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function remove(d: string) {
    const res = await fetch(`/api/owner/places/${placeId}/blocked?date=${d}`, { method: "DELETE" });
    if (!res.ok) return void toast.error("Could not unblock date");
    toast.success("Date unblocked");
    router.refresh();
  }

  return (
    <div>
      <form onSubmit={add} className="grid items-end gap-4 sm:grid-cols-[220px_1fr_auto]">
        <Field label="Date">
          <DatePicker min={today} placeholder="Choose a date" clearable={false} value={date} onChange={setDate} />
        </Field>
        <Field label="Reason (shown to customers)">
          <Input value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Diwali holiday, maintenance" />
        </Field>
        <Button type="submit" loading={loading}>
          <Plus className="h-4 w-4" />
          Block date
        </Button>
      </form>
      <p className="mt-3 text-sm text-muted-foreground">Blocking a date stops new bookings for that day. Bookings already confirmed for that day are not cancelled automatically.</p>
      {upcoming.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No upcoming off days. Customers can book on every open weekday.</p>
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {upcoming.map((i) => (
            <li key={i.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                <CalendarOff className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{formatDateString(i.date)}</p>
                <p className="truncate text-sm text-muted-foreground">{i.reason || "No reason given"}</p>
              </div>
              <button type="button" aria-label="Unblock date" onClick={() => remove(i.date)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
