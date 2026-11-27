"use client";

import { motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "details", label: "Details & pricing" },
  { key: "hours", label: "Weekly hours" },
  { key: "off", label: "Off days" },
] as const;

export function PlaceTabs({ details, hours, off }: { details: ReactNode; hours: ReactNode; off: ReactNode }) {
  const router = useRouter();
  const raw = useSearchParams().get("tab");
  const tab = TABS.some((t) => t.key === raw) ? (raw as (typeof TABS)[number]["key"]) : "details";
  const panels = { details, hours, off };
  return (
    <div>
      <div className="mb-6 flex gap-6 border-b border-border">
        {TABS.map((t) => (
          <button key={t.key} type="button" aria-current={tab === t.key ? "page" : undefined} onClick={() => router.replace(`?tab=${t.key}`, { scroll: false })} className={cn("relative pb-3 text-sm font-medium transition-colors", tab === t.key ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {t.label}
            {tab === t.key && <motion.span layoutId="place-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-accent" />}
          </button>
        ))}
      </div>
      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="rounded-lg border border-border bg-card p-6">
        {panels[tab]}
      </motion.div>
    </div>
  );
}
