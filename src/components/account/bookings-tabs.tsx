"use client";

import { motion } from "framer-motion";
import { CalendarDays, ChevronRight, Clock, Inbox } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type BookingRow = { id: string; code: string; placeName: string; category: string; date: string; time: string; amount: string; status: string; group: "upcoming" | "past" | "cancelled" };

const TABS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
] as const;

export function BookingsTabs({ rows }: { rows: BookingRow[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("upcoming");
  const shown = rows.filter((r) => r.group === tab);
  return (
    <div>
      <div className="flex gap-2" role="group" aria-label="Booking filter">
        {TABS.map((t) => (
          <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => setTab(t.key)} className={cn("relative rounded-lg px-4 py-2 text-sm font-medium transition-colors", tab === t.key ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {tab === t.key && <motion.span layoutId="bk-tab" className="absolute inset-0 rounded-lg bg-primary" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
            <span className="relative">
              {t.label} ({rows.filter((r) => r.group === t.key).length})
            </span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-lg border border-dashed border-border p-12 text-center">
          <Inbox className="h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">No {tab} bookings</p>
          {tab === "upcoming" && (
            <LinkButton href="/places" size="sm" className="mt-4">
              Book a slot
            </LinkButton>
          )}
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {shown.map((r) => {
            const [, d, m] = r.date.split(" ");
            return (
              <li key={r.id}>
                <Link href={`/account/bookings/${r.id}`} className="group flex items-center gap-4 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40">
                  <span className="bg-brand flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg leading-none">
                    <span className="text-[10px] uppercase">{m}</span>
                    <span className="mt-1 text-xl font-semibold">{d}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{r.placeName}</p>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {r.date}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {r.time}
                      </span>
                      <span className="font-mono text-xs">{r.code}</span>
                    </p>
                  </div>
                  <span className="hidden font-semibold sm:block">{r.amount}</span>
                  <ChevronRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
