"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, Table2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatINR } from "@/lib/utils";

export type ChartRecord = { day: string; status: string; placeId: string; net: number };
export type ChartPlace = { id: string; name: string; colorIndex: number };
export type DayBucket = { day: string; label: string };

const PALETTE = {
  light: ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"],
  dark: ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"],
};

function useChartTheme() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return {
    mounted,
    accent: dark ? "#e07a55" : "#bf532d",
    bars: dark ? "#a8a39a" : "#5c5a55",
    surface: dark ? "#1e1d1b" : "#ffffff",
    grid: dark ? "rgba(237,234,228,0.08)" : "rgba(26,26,26,0.07)",
    axis: dark ? "#a8a39a" : "#5c5a55",
    palette: dark ? PALETTE.dark : PALETTE.light,
    other: dark ? "#6b7280" : "#9ca3af",
  };
}

function compactINR(v: number) {
  if (v >= 100000) return `₹${(v / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (v >= 10000) return `₹${Math.round(v / 1000)}k`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `₹${Math.round(v)}`;
}

function ChartCard({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="rounded-lg border border-border bg-card p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </motion.div>
  );
}

function RangeFilter({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-border bg-card p-1" role="radiogroup" aria-label="Date range">
      {[7, 30, 90].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} onClick={() => onChange(n)} className={cn("relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors", value === n ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
          {value === n && <motion.span layoutId="range-pill" className="bg-brand absolute inset-0 rounded-lg" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
          <span className="relative">{n} days</span>
        </button>
      ))}
    </div>
  );
}

function TipBox({ label, value }: { label?: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs">
      <p className="text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

type DayPoint = { label: string; revenue: number; bookings: number };

function RevenueChart({ data, theme }: { data: DayPoint[]; theme: ReturnType<typeof useChartTheme> }) {
  const [table, setTable] = useState(false);
  const total = data.reduce((s, d) => s + d.revenue, 0);
  return (
    <ChartCard
      title="Net revenue"
      subtitle={`${formatINR(Math.round(total * 100))} after refunds`}
      action={
        <button type="button" aria-label={table ? "Show chart" : "Show table"} onClick={() => setTable((t) => !t)} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground">
          {table ? <BarChart3 className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
          {table ? "Chart" : "Table"}
        </button>
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {table ? (
          <motion.div key="t" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-lenis-prevent className="h-72 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 font-medium">Date</th>
                  <th className="py-2 text-right font-medium">Bookings</th>
                  <th className="py-2 text-right font-medium">Net revenue</th>
                </tr>
              </thead>
              <tbody>
                {[...data].reverse().map((d) => (
                  <tr key={d.label} className="border-t border-border">
                    <td className="py-2">{d.label}</td>
                    <td className="py-2 text-right tabular-nums">{d.bookings}</td>
                    <td className="py-2 text-right tabular-nums">{formatINR(Math.round(d.revenue * 100))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        ) : (
          <motion.div key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-72">
            {!theme.mounted ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={theme.accent} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={theme.accent} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke={theme.grid} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.axis }} tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis tickFormatter={compactINR} tick={{ fontSize: 11, fill: theme.axis }} tickLine={false} axisLine={false} width={56} />
                  <RTooltip cursor={{ stroke: theme.axis, strokeDasharray: "4 4" }} content={({ active, payload, label }) => (active && payload?.length ? <TipBox label={String(label)} value={formatINR(Math.round(Number(payload[0].value) * 100))} /> : null)} />
                  <Area type="monotone" dataKey="revenue" stroke={theme.accent} strokeWidth={2} fill="url(#revFill)" activeDot={{ r: 5, stroke: theme.surface, strokeWidth: 2 }} animationDuration={1200} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </ChartCard>
  );
}

function BookingsChart({ data, theme }: { data: DayPoint[]; theme: ReturnType<typeof useChartTheme> }) {
  const total = data.reduce((s, d) => s + d.bookings, 0);
  return (
    <ChartCard title="Paid bookings per day" subtitle={`${total} bookings in this period`}>
      <div className="h-72">
        {!theme.mounted ? (
          <Skeleton className="h-full w-full" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={theme.grid} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.axis }} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: theme.axis }} tickLine={false} axisLine={false} width={48} />
              <RTooltip cursor={{ fill: theme.grid }} content={({ active, payload, label }) => (active && payload?.length ? <TipBox label={String(label)} value={`${payload[0].value} booking${Number(payload[0].value) === 1 ? "" : "s"}`} /> : null)} />
              <Bar dataKey="bookings" fill={theme.bars} radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={1000} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </ChartCard>
  );
}

type Slice = { name: string; value: number; color: string };

function DonutChart({ title, subtitle, center, slices, money, theme }: { title: string; subtitle: string; center: string; slices: Slice[]; money?: boolean; theme: ReturnType<typeof useChartTheme> }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0);
  const fmt = (v: number) => (money ? formatINR(Math.round(v * 100)) : String(v));
  const h = hover !== null ? slices[hover] : null;
  return (
    <ChartCard title={title} subtitle={subtitle}>
      {slices.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">No data for this period yet</div>
      ) : (
        <div className="flex flex-col items-center gap-8 md:flex-row md:items-center md:gap-12 md:px-4">
          <div className="relative h-48 w-48 shrink-0">
            {!theme.mounted ? (
              <Skeleton className="h-full w-full rounded-full" />
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={slices} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="100%" paddingAngle={slices.length > 1 ? 2 : 0} cornerRadius={4} stroke={theme.surface} strokeWidth={2} animationDuration={1000} onMouseEnter={(_, i) => setHover(i)} onMouseLeave={() => setHover(null)}>
                      {slices.map((s, i) => (
                        <Cell key={s.name} fill={s.color} style={{ opacity: hover === null || hover === i ? 1 : 0.35, transition: "opacity 200ms" }} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <p className="text-lg font-bold leading-tight">{fmt(h ? h.value : total)}</p>
                  <p className="line-clamp-2 text-[11px] leading-tight text-muted-foreground">{h ? h.name : center}</p>
                </div>
              </>
            )}
          </div>
          <ul className="grid grid-cols-1 w-full min-w-0 flex-1 grid-cols-1 gap-1 lg:grid-cols-2 lg:gap-x-8">
            {slices.map((s, i) => (
              <li key={s.name} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className={cn("flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition", hover === i && "bg-muted")}>
                <span className="h-3 w-3 shrink-0 rounded" style={{ background: s.color }} />
                <span className="min-w-0 flex-1 leading-snug text-foreground/85">{s.name}</span>
                <span className="text-right">
                  <span className="block font-semibold tabular-nums">{fmt(s.value)}</span>
                  <span className="block text-xs tabular-nums text-muted-foreground">{total ? Math.round((s.value / total) * 100) : 0}%</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}

export function OverviewCharts({ records, days, places }: { records: ChartRecord[]; days: DayBucket[]; places: ChartPlace[]; today?: string }) {
  const theme = useChartTheme();
  const [range, setRange] = useState(30);

  const view = useMemo(() => {
    const buckets = days.slice(-range);
    const first = buckets[0]?.day ?? "";
    const map = new Map(buckets.map((b) => [b.day, { label: b.label, revenue: 0, bookings: 0 }]));
    const inRange = records.filter((r) => r.day >= first);
    for (const r of inRange) {
      const b = map.get(r.day);
      if (b) {
        b.revenue += r.net;
        b.bookings += 1;
      }
    }
    return { series: Array.from(map.values()), inRange };
  }, [records, days, range]);

  const statusSlices: Slice[] = useMemo(() => {
    const defs: [string, string, number][] = [
      ["CONFIRMED", "Upcoming", 0],
      ["COMPLETED", "Completed", 1],
      ["CANCEL_REQUESTED", "Cancel requested", 2],
      ["CANCELLED", "Cancelled", 3],
    ];
    return defs.map(([st, name, ci]) => ({ name, value: view.inRange.filter((r) => r.status === st).length, color: theme.palette[ci] })).filter((s) => s.value > 0);
  }, [view, theme.palette]);

  const placeSlices: Slice[] = useMemo(() => {
    const sums = places
      .map((p) => ({ name: p.name, value: view.inRange.filter((r) => r.placeId === p.id).reduce((s, r) => s + r.net, 0), color: theme.palette[p.colorIndex % 8] }))
      .filter((s) => s.value > 0)
      .sort((a, b) => b.value - a.value);
    if (sums.length > 7) {
      const rest = sums.slice(6);
      return [...sums.slice(0, 6), { name: "Other", value: rest.reduce((s, x) => s + x.value, 0), color: theme.other }];
    }
    return sums;
  }, [places, view, theme.palette, theme.other]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Analytics</h2>
        <RangeFilter value={range} onChange={setRange} />
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <RevenueChart data={view.series} theme={theme} />
        <BookingsChart data={view.series} theme={theme} />
      </div>
      <div className="grid gap-6">
        <DonutChart title="Bookings by status" subtitle="Paid bookings in this period" center="Bookings" slices={statusSlices} theme={theme} />
        <DonutChart title="Revenue by place" subtitle="Net of refunds" center="Net revenue" slices={placeSlices} money theme={theme} />
      </div>
    </div>
  );
}
