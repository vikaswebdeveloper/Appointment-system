"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type CalendarRules = { today: string; maxDate: string; offWeekdays: number[]; blocked: string[] };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const pad = (n: number) => String(n).padStart(2, "0");

export function Calendar({ value, onChange, rules }: { value: string; onChange: (d: string) => void; rules: CalendarRules }) {
  const [ty, tm] = rules.today.split("-").map(Number);
  const [my, mm] = rules.maxDate.split("-").map(Number);
  const [vy, vm] = (value || rules.today).split("-").map(Number);
  const [view, setView] = useState({ y: vy, m: vm - 1 });
  const [dir, setDir] = useState(1);

  const canPrev = view.y * 12 + view.m > ty * 12 + (tm - 1);
  const canNext = view.y * 12 + view.m < my * 12 + (mm - 1);
  const shift = (n: number) => {
    setDir(n);
    const d = new Date(Date.UTC(view.y, view.m + n, 1));
    setView({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
  };

  const first = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
  const count = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const days = Array.from({ length: count }, (_, i) => `${view.y}-${pad(view.m + 1)}-${pad(i + 1)}`);

  const status = (d: string) => {
    if (d < rules.today || d > rules.maxDate) return "unavailable" as const;
    const wd = new Date(`${d}T00:00:00Z`).getUTCDay();
    if (rules.offWeekdays.includes(wd) || rules.blocked.includes(d)) return "closed" as const;
    return "open" as const;
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Previous month" disabled={!canPrev} onClick={() => shift(-1)} className="rounded-lg p-2 transition hover:bg-muted disabled:opacity-30">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={`${view.y}-${view.m}`} initial={{ opacity: 0, x: dir * 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -12 }} transition={{ duration: 0.15 }} className="font-display text-lg">
            {MONTHS[view.m]} {view.y}
          </motion.span>
        </AnimatePresence>
        <button type="button" aria-label="Next month" disabled={!canNext} onClick={() => shift(1)} className="rounded-lg p-2 transition hover:bg-muted disabled:opacity-30">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1">
        {Array.from({ length: first }, (_, i) => (
          <span key={`e${i}`} />
        ))}
        {days.map((d) => {
          const st = status(d);
          const sel = d === value;
          const wd = new Date(`${d}T00:00:00Z`).getUTCDay();
          const n = Number(d.slice(8));
          return (
            <button
              key={d}
              type="button"
              data-date={d}
              aria-pressed={sel}
              disabled={st !== "open"}
              aria-label={`${WEEKDAYS[wd]}, ${n} ${MONTHS[view.m]} ${view.y}${st === "closed" ? " (closed)" : st === "unavailable" ? " (unavailable)" : ""}`}
              onClick={() => onChange(d)}
              className={cn(
                "relative aspect-square rounded-lg text-sm transition-all",
                sel ? "text-primary-foreground" : st === "open" ? "hover:-translate-y-px hover:border-foreground/40 hover:bg-muted" : "",
                st === "closed" && "text-danger line-through",
                st === "unavailable" && "text-muted-foreground/40",
                d === rules.today && !sel && "ring-1 ring-primary/50",
              )}
            >
              {sel && <motion.span layoutId="cal-sel" className="absolute inset-0 rounded-lg bg-primary" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
              <span className="relative">{n}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-primary" />
          Selected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded ring-1 ring-primary/50" />
          Today
        </span>
        <span className="flex items-center gap-1.5">
          <span className="text-danger line-through">12</span>
          Closed
        </span>
      </div>
    </div>
  );
}
