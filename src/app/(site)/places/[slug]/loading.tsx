import { LoadingRegion, SkHero } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading place" className="mx-auto max-w-6xl px-4 pb-10 pt-6">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="space-y-6">
          <SkHero />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        </div>
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Skeleton className="aspect-[4/3] rounded-none" />
          <div className="space-y-3 p-6">
            {Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-4 w-full" />)}
          </div>
        </div>
      </div>
      <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-8 rounded-lg border border-border bg-card p-6 md:grid-cols-2">
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 35 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-14" />)}
          </div>
        </div>
        <Skeleton className="h-96" />
      </div>
    </LoadingRegion>
  );
}
