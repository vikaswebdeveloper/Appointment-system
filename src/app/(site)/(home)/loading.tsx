import { LoadingRegion, SkHero } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading home page" className="mx-auto max-w-6xl px-4 pb-20 pt-6">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <SkHero />
          <div className="space-y-3 border-y border-border py-4">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
          </div>
        </div>
        <div className="space-y-5 rounded-lg border border-border bg-card p-6 lg:col-span-7">
          <Skeleton className="h-11 w-full" />
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-16" />)}
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-14" />)}
          </div>
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </LoadingRegion>
  );
}
