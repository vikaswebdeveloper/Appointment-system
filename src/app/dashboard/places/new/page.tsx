import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlaceForm, emptyPlace } from "@/components/dashboard/place-form";
import { requireOwner } from "@/lib/session";

export const metadata: Metadata = { title: "New place" };

export default async function NewPlacePage() {
  // each page checks access itself: layouts are not re-run on client navigation
  await requireOwner();
  return (
    <div>
      <PageHeader title="New place" description="Set the basics and pricing. You'll set weekly hours and off days next." />
      <div className="rounded-lg border border-border bg-card p-6">
        <PlaceForm initial={emptyPlace} />
      </div>
    </div>
  );
}
