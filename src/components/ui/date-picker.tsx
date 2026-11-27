"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn, formatDateString } from "@/lib/utils";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

function localToday() {
  const n = new Date();
  return ymd(n.getFullYear(), n.getMonth(), n.getDate());
}

export function DatePicker({
  value,
  onChange,
  min,
  max,
  placeholder = "Pick a date",
  label,
  id,
  className,
  clearable = true,
}: {
  value: string;
  onChange: (v: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  label?: string;
  id?: string;
  className?: string;
  clearable?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: 2026, m: 0 });
  const [dir, setDir] = useState(1);

  const openPicker = () => {
    const base = value || min || localToday();
    const [y, m] = base.split("-").map(Number);
    setView({ y, m: m - 1 });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const shift = (n: number) => {
    setDir(n);
    setView((v) => {
      const d = new Date(Date.UTC(v.y, v.m + n, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });
  };

  const first = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
  const count = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => ymd(view.y, view.m, i + 1))];
  const today = localToday();
  const outOfRange = (d: string) => Boolean((min && d < min) || (max && d > max));
  const pick = (d: string) => {
    onChange(d);
    setOpen(false);
  };
  const clear = () => {
    onChange("");
    setOpen(false);
  };
  const text = value ? formatDateString(value, "short", false) : placeholder;

  return (
    <div ref={wrap} className={cn("relative", className)}>
      <button
        type="button"
        id={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label ? `${label}: ${value ? text : placeholder}` : undefined}
        onClick={() => (open ? setOpen(false) : openPicker())}
        className={cn(
          "flex h-11 w-full min-w-44 items-center gap-2.5 rounded-lg border bg-card pl-3.5 pr-3 text-left text-sm transition-all duration-200",
          open ? "border-primary ring-4 ring-primary/15" : "border-input hover:border-primary/40",
        )}
      >
        <CalendarDays className={cn("h-4 w-4 shrink-0", value ? "text-primary" : "text-muted-foreground")} />
        <span className={cn("flex-1 truncate", value ? "font-medium" : "text-muted-foreground")}>{text}</span>
        {clearable && value && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear date"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                onChange("");
              }
            }}
            className="rounded-md p-0.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={label ?? "Choose a date"}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute right-0 z-50 mt-2 w-72 origin-top-right rounded-lg border border-border bg-card p-4 shadow-2xl shadow-black/10"
          >
            <div className="mb-3 flex items-center justify-between">
              <button type="button" aria-label="Previous month" onClick={() => shift(-1)} className="rounded-lg p-1.5 transition hover:bg-muted">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={`${view.y}-${view.m}`} initial={{ opacity: 0, y: dir * 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: dir * -8 }} transition={{ duration: 0.12 }} className="text-sm font-semibold">
                  {MONTHS[view.m]} {view.y}
                </motion.span>
              </AnimatePresence>
              <button type="button" aria-label="Next month" onClick={() => shift(1)} className="rounded-lg p-1.5 transition hover:bg-muted">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((d, i) =>
                d ? (
                  <button
                    key={d}
                    type="button"
                    data-date={d}
                    aria-pressed={d === value}
                    aria-label={formatDateString(d, "long")}
                    disabled={outOfRange(d)}
                    onClick={() => pick(d)}
                    className={cn(
                      "relative aspect-square rounded-lg text-sm transition-colors",
                      d === value ? "bg-brand font-semibold" : "hover:bg-primary/10 hover:text-primary",
                      d === today && d !== value && "ring-1 ring-primary/50",
                      outOfRange(d) && "pointer-events-none text-muted-foreground/40",
                    )}
                  >
                    {Number(d.slice(8))}
                  </button>
                ) : (
                  <span key={`e${i}`} />
                ),
              )}
            </div>
            <div className="mt-3 flex justify-between border-t border-border pt-3 text-xs">
              <button type="button" disabled={outOfRange(today)} onClick={() => pick(today)} className="rounded-lg px-2 py-1 font-medium text-primary transition hover:bg-primary/10 disabled:opacity-40">
                Today
              </button>
              {clearable && (
                <button type="button" onClick={clear} className="rounded-lg px-2 py-1 text-muted-foreground transition hover:bg-muted hover:text-foreground">
                  Clear
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
