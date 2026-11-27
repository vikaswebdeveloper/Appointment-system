import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Column = { label: string; className?: string };

/**
 * Responsive table: a normal table from xl, a grid of cards below. Cells carry `data-label`
 * so the card layout can show each column's label (CSS ::before).
 */
export function Table({ columns, rows, empty = "Nothing to show here yet." }: { columns: Column[]; rows: ReactNode[][]; empty?: string }) {
  if (rows.length === 0) return <div className="rounded-lg border border-dashed border-border p-12 text-center text-sm text-muted-foreground">{empty}</div>;
  return (
    <div className="xl:overflow-hidden xl:rounded-lg xl:border xl:border-border xl:bg-card">
      <table className="block w-full text-sm xl:table">
        <thead className="hidden xl:table-header-group">
          <tr className="border-b border-border bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            {columns.map((c, i) => (
              <th key={c.label} className={cn("px-4 py-3 font-semibold", i === columns.length - 1 && "text-right", c.className)}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="block grid-cols-1 gap-4 sm:grid sm:grid-cols-2 md:grid-cols-2 2xl:grid-cols-3 xl:table-row-group">
          {rows.map((cells, r) => (
            <tr key={r} className="mb-4 block rounded-lg border border-border bg-card p-4 sm:mb-0 xl:mb-0 xl:table-row xl:rounded-none xl:border-0 xl:border-b xl:p-0 xl:last:border-b-0">
              {cells.map((cell, i) => (
                <td
                  key={i}
                  data-label={columns[i]?.label}
                  className={cn(
                    "block py-1.5 before:mb-0.5 before:block before:text-[11px] before:font-semibold before:uppercase before:tracking-wide before:text-muted-foreground before:content-[attr(data-label)] xl:table-cell xl:px-4 xl:py-3 xl:before:hidden",
                    i === cells.length - 1 && "xl:text-right",
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
