import { LoadingRegion, SkChart, SkStatCards } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading dashboard" className="space-y-6">
      <div className="space-y-4 rounded-lg bg-band p-10">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-4 w-96 max-w-full" />
        <div className="flex gap-3">
          <Skeleton className="h-11 w-36" />
          <Skeleton className="h-11 w-36" />
        </div>
      </div>
      <SkStatCards count={4} />
      <div className="flex justify-end"><Skeleton className="h-10 w-56" /></div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SkChart />
        <SkChart />
      </div>
      <SkChart />
      <SkChart />
      <div className="space-y-3 rounded-lg border border-border bg-card p-6">
        <Skeleton className="h-6 w-40" />
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}
      </div>
    </LoadingRegion>
  );
}
