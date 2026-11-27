import { LoadingRegion, SkRow } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading your bookings" className="mx-auto max-w-4xl px-4 pb-10 pt-6">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="mt-3 h-4 w-80" />
      <Skeleton className="mt-8 h-10 w-80" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 4 }, (_, i) => <SkRow key={i} />)}
      </div>
    </LoadingRegion>
  );
}
