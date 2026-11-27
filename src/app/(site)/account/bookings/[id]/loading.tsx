import { LoadingRegion } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading booking" className="mx-auto max-w-3xl px-4 pb-10 pt-6">
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="space-y-4 bg-band p-6">
          <div className="flex justify-between">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-7 w-28 rounded-full" />
          </div>
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="grid gap-5 p-6 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="h-10 w-10 shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-border p-6">
          <Skeleton className="h-11 w-48" />
        </div>
      </div>
    </LoadingRegion>
  );
}
