import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

export function Pagination({ page, pages, basePath, params }: { page: number; pages: number; basePath: string; params: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") sp.set(k, v);
    sp.set("page", String(p));
    return `${basePath}?${sp.toString()}`;
  };
  const cls = "inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-sm";
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        Page {page} of {pages}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className={`${cls} hover:bg-muted`}>
            <ChevronLeft className="h-4 w-4" />
            Prev
          </Link>
        ) : (
          <span aria-disabled="true" className={`${cls} opacity-50`}>
            <ChevronLeft className="h-4 w-4" />
            Prev
          </span>
        )}
        {page < pages ? (
          <Link href={href(page + 1)} className={`${cls} hover:bg-muted`}>
            Next
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span aria-disabled="true" className={`${cls} opacity-50`}>
            Next
            <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </div>
    </nav>
  );
}
