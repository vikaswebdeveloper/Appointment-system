import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PlaceVisual } from "./place-visual";
import { formatINR } from "@/lib/utils";

export type CardPlace = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string | null;
  prepNotes: string | null;
  pricePaise: number;
  slotMinutes: number;
  capacity: number;
  address: string | null;
};

export function PlaceCard({ place }: { place: CardPlace }) {
  return (
    <Link href={`/places/${place.slug}`} className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/40">
      <div className="aspect-[4/3] overflow-hidden">
        <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]">
          <PlaceVisual name={place.name} category={place.category} imageUrl={place.imageUrl} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{place.category}</p>
        <h3 className="mt-1.5 font-display text-xl leading-snug">{place.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{place.description}</p>
        {place.prepNotes && <p className="mt-2 line-clamp-1 text-xs italic text-muted-foreground">{place.prepNotes}</p>}
        <div className="mt-auto flex items-center justify-between border-t border-border pt-4 text-sm">
          <span className="text-muted-foreground">
            {place.slotMinutes} min{place.capacity > 1 ? ` · ${place.capacity} per slot` : ""}
          </span>
          <span className="flex items-center gap-2 font-semibold">
            {formatINR(place.pricePaise)}
            <ArrowRight className="h-4 w-4 text-accent transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </Link>
  );
}
