import Link from "next/link";
import { CalendarCheck2 } from "lucide-react";
import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";

export function Logo({ className, href = "/", compact = false }: { className?: string; href?: string; compact?: boolean }) {
  return (
    <Link href={href} className={cn("group flex items-center gap-2.5 font-semibold tracking-tight", className)}>
      <span className="bg-brand relative flex h-9 w-9 items-center justify-center rounded-lg transition-transform duration-300 group-hover:-rotate-6">
        <CalendarCheck2 className="h-5 w-5" />
        <span aria-hidden className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-background bg-accent" />
      </span>
      <span className={cn("font-display text-xl", compact && "sr-only")}>{siteConfig.name}</span>
    </Link>
  );
}
