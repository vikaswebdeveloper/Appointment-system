import type { Metadata } from "next";
import { SectionHeading } from "@/components/motion";
import { PlacesExplorer } from "@/components/places/places-explorer";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Book a slot" };

export default async function PlacesPage() {
  const places = await prisma.place
    .findMany({ where: { isActive: true }, orderBy: { createdAt: "desc" } })
    .catch(() => []);
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6">
      <SectionHeading as="h1" eyebrow="Book a slot" title={<>Find a place and <em className="text-gradient font-display">book it</em></>} subtitle="Every place shows its slot length and price upfront. Pick one to see live availability." />
      <div className="mt-12">
        <PlacesExplorer
          places={places.map((p) => ({
            id: p.id,
            slug: p.slug,
            name: p.name,
            category: p.category,
            description: p.description,
            imageUrl: p.imageUrl,
            prepNotes: p.prepNotes,
            pricePaise: p.pricePaise,
            slotMinutes: p.slotMinutes,
            capacity: p.capacity,
            address: p.address,
          }))}
        />
      </div>
    </div>
  );
}
