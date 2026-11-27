import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function LoadingRegion({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div aria-hidden className={className}>
        {children}
      </div>
    </div>
  );
}

export function SkText({ lines = 2 }: { lines?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-3.5", lines > 1 && i === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

export function SkHero({ center, titleWidth = "w-3/4", subtitle = true }: { center?: boolean; titleWidth?: string; subtitle?: boolean }) {
  return (
    <div className={cn("space-y-4", center && "mx-auto max-w-2xl text-center")}>
      <div className={cn("flex items-center gap-2", center && "justify-center")}>
        <span className="h-px w-6 bg-accent" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className={cn("h-12 sm:h-14", titleWidth, center && "mx-auto")} />
      {subtitle && <SkText />}
    </div>
  );
}

export function SkPlaceCard() {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-6 w-3/4" />
        <SkText />
        <div className="flex justify-between pt-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-14" />
        </div>
      </div>
    </div>
  );
}

export function SkRow({ tile = true }: { tile?: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-border bg-card p-4">
      {tile && <Skeleton className="h-14 w-14 shrink-0" />}
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
      <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
    </div>
  );
}

export function SkPageHeader({ action }: { action?: boolean }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="h-px w-6 bg-accent" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-4 w-72" />
      </div>
      {action && <Skeleton className="h-9 w-28" />}
    </div>
  );
}

export function SkStatCards({ count = 4 }: { count?: number }) {
  return (
    <div className={cn("grid gap-4", count === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-4")}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-lg border border-border bg-card p-5">
          <div className="flex justify-between">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-9" />
          </div>
          <Skeleton className="mt-4 h-9 w-24" />
          <Skeleton className="mt-2 h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

export function SkFilterBar({ selects = 2, dates }: { selects?: number; dates?: boolean }) {
  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-11 min-w-60 flex-1" />
        {Array.from({ length: selects }, (_, i) => (
          <Skeleton key={i} className="h-11 w-56" />
        ))}
      </div>
      {dates && (
        <div className="flex justify-end gap-3">
          <Skeleton className="h-11 w-48" />
          <Skeleton className="h-11 w-48" />
        </div>
      )}
    </div>
  );
}

export function SkTable({ rows = 8, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="h-11 border-b border-border bg-muted/50" />
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-6 border-b border-border px-4 py-4 last:border-0">
          {Array.from({ length: cols }, (_, c) => (
            <div key={c} className={cn("flex-1 space-y-1.5", c === cols - 1 && "flex justify-end")}>
              <Skeleton className={cn("h-4", c === cols - 1 ? "w-16" : "w-full max-w-40")} />
              {c === 0 && <Skeleton className="h-3 w-20" />}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkChart() {
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-2 h-3 w-28" />
      <Skeleton className="mt-4 h-56 w-full" />
    </div>
  );
}

export function SkForm({ fields = 6 }: { fields?: number }) {
  return (
    <div className="space-y-5 rounded-lg border border-border bg-card p-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-11 w-full" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {Array.from({ length: Math.max(0, fields - 1) }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-11 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="h-11 w-36" />
    </div>
  );
}
