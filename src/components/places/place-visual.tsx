import { cn } from "@/lib/utils";

function monogram(name: string) {
  return name
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function PlaceVisual({ name, category, imageUrl, small, className }: { name: string; category: string; imageUrl?: string | null; small?: boolean; className?: string }) {
  if (imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={imageUrl} alt={name} loading="lazy" className={cn("h-full w-full object-cover", className)} />;
  }
  return (
    <div role="img" aria-label={`${name} (no photo yet)`} className={cn("flex h-full w-full flex-col items-center justify-center bg-muted", className)}>
      <span className={cn("font-display text-foreground/80", small ? "text-2xl" : "text-6xl")}>{monogram(name)}</span>
      {!small && <span className="mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{category}</span>}
    </div>
  );
}
