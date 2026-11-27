"use client";

import { Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Stagger, StaggerItem } from "@/components/motion";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
type Day = { weekday: number; isOff: boolean; openTime: string; closeTime: string };

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

export function ScheduleEditor({ placeId, slotMinutes, initial }: { placeId: string; slotMinutes: number; initial: Day[] }) {
  const router = useRouter();
  const [days, setDays] = useState<Day[]>(DAYS.map((_, w) => initial.find((d) => d.weekday === w) ?? { weekday: w, isOff: true, openTime: "09:00", closeTime: "18:00" }));
  const [saving, setSaving] = useState(false);
  const patch = (w: number, p: Partial<Day>) => setDays((ds) => ds.map((d) => (d.weekday === w ? { ...d, ...p } : d)));

  function copyToAll(src: Day) {
    setDays((ds) => ds.map((d) => (d.isOff ? d : { ...d, openTime: src.openTime, closeTime: src.closeTime })));
    toast.success(`Copied ${DAYS[src.weekday]}'s hours to all open days`);
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/owner/places/${placeId}/schedule`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ days }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save");
      toast.success("Weekly hours saved");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const timeCls = "h-10 rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15";
  return (
    <div>
      <Stagger when="mount" className="divide-y divide-border">
        {days.map((d) => {
          const slots = Math.max(0, Math.floor((mins(d.closeTime) - mins(d.openTime)) / slotMinutes));
          return (
            <StaggerItem key={d.weekday} className="flex flex-wrap items-center gap-4 py-4">
              <div className="flex w-40 items-center gap-3">
                <Switch label={`${DAYS[d.weekday]} open`} checked={!d.isOff} onChange={(c) => patch(d.weekday, { isOff: !c })} />
                <span className="font-medium">{DAYS[d.weekday]}</span>
              </div>
              {d.isOff ? (
                <span className="text-sm text-danger">Weekly off</span>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <input type="time" aria-label="Opening time" value={d.openTime} onChange={(e) => patch(d.weekday, { openTime: e.target.value })} className={timeCls} />
                    <span className="text-sm text-muted-foreground">to</span>
                    <input type="time" aria-label="Closing time" value={d.closeTime} onChange={(e) => patch(d.weekday, { closeTime: e.target.value })} className={timeCls} />
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {slots} slots of {slotMinutes} min
                  </span>
                  <Button type="button" size="sm" variant="ghost" onClick={() => copyToAll(d)}>
                    <Copy className="h-4 w-4" />
                    Copy to all
                  </Button>
                </>
              )}
            </StaggerItem>
          );
        })}
      </Stagger>
      <div className="mt-6">
        <Button loading={saving} onClick={save}>
          Save weekly hours
        </Button>
      </div>
    </div>
  );
}
