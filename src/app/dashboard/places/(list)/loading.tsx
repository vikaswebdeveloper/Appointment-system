import { LoadingRegion, SkPageHeader, SkText } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading places">
      <SkPageHeader action />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="space-y-3 rounded-lg border border-border bg-card p-5">
            <div className="flex justify-between">
              <Skeleton className="h-11 w-11" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="h-6 w-3/4" />
            <SkText />
            <div className="flex gap-4">
              <Skeleton className="h-4 w-14" />
              <Skeleton className="h-4 w-14" />
              <Skeleton className="h-4 w-14" />
            </div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
