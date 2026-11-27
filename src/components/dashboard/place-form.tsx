"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { PhotoUpload } from "./photo-upload";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { CATEGORIES } from "@/lib/config";

export type PlaceFormValues = {
  name: string;
  category: string;
  description: string;
  address: string;
  imageUrl: string;
  prepNotes: string;
  priceRupees: number;
  slotMinutes: number;
  capacity: number;
  advanceDays: number;
  isActive: boolean;
};

export const emptyPlace: PlaceFormValues = {
  name: "",
  category: "Hospital / Clinic",
  description: "",
  address: "",
  imageUrl: "",
  prepNotes: "",
  priceRupees: 500,
  slotMinutes: 60,
  capacity: 1,
  advanceDays: 30,
  isActive: true,
};

export function PlaceForm({ placeId, initial }: { placeId?: string; initial: PlaceFormValues }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof PlaceFormValues>(k: K, val: PlaceFormValues[K]) => setV((s) => ({ ...s, [k]: val }));
  const num = (k: keyof PlaceFormValues) => (e: React.ChangeEvent<HTMLInputElement>) => set(k, e.target.value as never);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(placeId ? `/api/owner/places/${placeId}` : "/api/owner/places", {
        method: placeId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(v),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save");
      if (placeId) {
        toast.success("Place updated");
        router.refresh();
      } else {
        toast.success("Place created! Now set its weekly hours.");
        router.push(`/dashboard/places/${json.id}?tab=hours`);
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this place? Places with bookings will be deactivated instead.")) return;
    const res = await fetch(`/api/owner/places/${placeId}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      toast.warning(json.error || "Could not delete");
      router.refresh();
      return;
    }
    toast.success("Place deleted");
    router.push("/dashboard/places");
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name">
          <Input value={v.name} required onChange={(e) => set("name", e.target.value)} placeholder="e.g. Turf A - Floodlit 5-a-side" />
        </Field>
        <Field label="Category">
          <Dropdown label="Category" value={v.category} onChange={(c) => set("category", c)} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
        </Field>
      </div>
      <Field label="Description">
        <Textarea rows={4} value={v.description} required onChange={(e) => set("description", e.target.value)} placeholder="What customers should know: facilities, what to bring, rules…" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Address (optional)">
          <Input value={v.address} onChange={(e) => set("address", e.target.value)} placeholder="Street, area, city" />
        </Field>
        <Field label="Image URL (optional)" hint="Or paste an https:// link to a photo">
          <Input value={v.imageUrl.startsWith("/api/uploads/") ? "" : v.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} placeholder="https://…" />
        </Field>
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium">Photo</p>
        <PhotoUpload value={v.imageUrl} onChange={(u) => set("imageUrl", u)} />
      </div>
      <Field label="Preparation notes (optional)" hint="Shown to customers before they book, e.g. what to bring or how early to arrive.">
        <Textarea rows={3} maxLength={600} value={v.prepNotes} onChange={(e) => set("prepNotes", e.target.value)} placeholder="Please arrive 10 minutes early and bring any previous reports." className="min-h-20" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Price per slot (₹)">
          <Input type="number" min={1} step={0.01} required value={v.priceRupees} onChange={num("priceRupees")} />
        </Field>
        <Field label="Slot duration (minutes)" hint="e.g. 30, 60, 90">
          <Input type="number" min={10} max={720} step={5} required value={v.slotMinutes} onChange={num("slotMinutes")} />
        </Field>
        <Field label="Bookings per slot" hint="1 = exclusive slot">
          <Input type="number" min={1} max={500} required value={v.capacity} onChange={num("capacity")} />
        </Field>
        <Field label="Book up to (days ahead)">
          <Input type="number" min={1} max={365} required value={v.advanceDays} onChange={num("advanceDays")} />
        </Field>
      </div>
      <div className="flex items-center justify-between rounded-lg border border-border p-4">
        <div>
          <p className="font-medium">Accept bookings</p>
          <p className="text-sm text-muted-foreground">Inactive places are hidden from customers.</p>
        </div>
        <Switch label="Accept bookings" checked={v.isActive} onChange={(c) => set("isActive", c)} />
      </div>
      <div className="flex items-center justify-between pt-2">
        {placeId ? (
          <Button type="button" variant="ghost" className="text-danger hover:bg-danger/10" onClick={remove}>
            <Trash2 className="h-4 w-4" />
            Delete place
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" loading={saving}>
          {placeId ? "Save changes" : "Create place"}
        </Button>
      </div>
    </form>
  );
}
