import type { ReactNode } from "react";

export function PageHeader({ title, description, action, eyebrow = "Dashboard" }: { title: string; description?: string; action?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <span aria-hidden className="h-px w-6 bg-accent" />
          {eyebrow}
        </p>
        <h1 className="mt-3 text-4xl">{title}</h1>
        {description && <p className="mt-2 text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
