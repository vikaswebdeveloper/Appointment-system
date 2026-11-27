"use client";

import { motion } from "framer-motion";
import { CalendarCheck2, CalendarClock, IndianRupee, Ticket } from "lucide-react";
import { Counter } from "@/components/motion";

const ICONS = { calendar: CalendarClock, rupee: IndianRupee, ticket: Ticket, check: CalendarCheck2 };

export function StatCard({ label, value, prefix, hint, icon, index = 0 }: { label: string; value: number; prefix?: string; hint?: string; icon: keyof typeof ICONS; index?: number }) {
  const Icon = ICONS[icon];
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: index * 0.08 }} className="relative overflow-hidden rounded-lg border border-border bg-card p-5">
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-accent" />
      <div className="flex items-start justify-between">
        <p className="text-sm text-muted-foreground">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 font-display text-4xl">
        <Counter to={value} prefix={prefix} />
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </motion.div>
  );
}
