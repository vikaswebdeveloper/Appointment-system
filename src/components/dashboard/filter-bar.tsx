"use client";

import { CalendarRange, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Dropdown } from "@/components/ui/dropdown";

export type FilterSelect = { key: string; label: string; options: { value: string; label: string }[] };

export function FilterBar({ placeholder, selects = [], dates }: { placeholder: string; selects?: FilterSelect[]; dates?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const update = (key: string, value: string) => {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const onSearch = (v: string) => {
    setQ(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => update("q", v.trim()), 350);
  };

  const active = Array.from(sp.keys()).some((k) => k !== "page");
  const clear = () => {
    setQ("");
    router.replace(pathname, { scroll: false });
  };
  const clearBtn = active && (
    <Button variant="ghost" size="sm" onClick={clear}>
      <X className="h-4 w-4" />
      Clear filters
    </Button>
  );

  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search"
            maxLength={100}
            value={q}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={placeholder}
            className="h-11 w-full rounded-lg border border-input bg-card pl-11 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
        </div>
        {selects.map((s) => (
          <Dropdown key={s.key} label={s.label} className="w-56" value={sp.get(s.key) ?? ""} onChange={(v) => update(s.key, v)} options={s.options} />
        ))}
        {!dates && clearBtn}
      </div>
      {dates && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarRange className="h-4 w-4" />
            Slot date
          </span>
          <DatePicker className="w-48" label="From date" placeholder="From" value={sp.get("from") ?? ""} max={sp.get("to") ?? undefined} onChange={(v) => update("from", v)} />
          <span className="text-sm text-muted-foreground">to</span>
          <DatePicker className="w-48" label="To date" placeholder="To" value={sp.get("to") ?? ""} min={sp.get("from") ?? undefined} onChange={(v) => update("to", v)} />
          {clearBtn}
        </div>
      )}
    </div>
  );
}
