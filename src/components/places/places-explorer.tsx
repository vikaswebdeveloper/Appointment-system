"use client";

import { motion } from "framer-motion";
import { Search, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { PlaceCard, type CardPlace } from "./place-card";
import { cn } from "@/lib/utils";

export function PlacesExplorer({ places }: { places: CardPlace[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const categories = useMemo(() => ["All", ...Array.from(new Set(places.map((p) => p.category)))], [places]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return places.filter((p) => (cat === "All" || p.category === cat) && (!s || `${p.name} ${p.description} ${p.address ?? ""}`.toLowerCase().includes(s)));
  }, [places, q, cat]);

  return (
    <div>
      <div className="mx-auto max-w-xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search places"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search places…"
            className="h-12 w-full rounded-lg border border-input bg-card pl-11 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
        </div>
      </div>
      {categories.length > 2 && (
        <div className="mt-5 flex flex-wrap justify-center gap-2" role="group" aria-label="Category">
          {categories.map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={cn("relative rounded-full border px-4 py-1.5 text-sm font-medium transition-colors", cat === c ? "border-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground")}>
              {cat === c && <motion.span layoutId="cat-pill" className="absolute inset-0 -z-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
              <span className="relative">{c}</span>
            </button>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <div className="mt-16 flex flex-col items-center text-center">
          <SearchX className="h-10 w-10 text-muted-foreground" />
          <p className="mt-4 font-display text-xl">No places found</p>
          <p className="mt-1 text-sm text-muted-foreground">{places.length === 0 ? "Nothing is open for booking yet. Please check back soon." : "Try a different search or category."}</p>
        </div>
      ) : (
        <motion.div layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <motion.div layout key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <PlaceCard place={p} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
