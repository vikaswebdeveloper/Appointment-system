import { LoadingRegion, SkRow } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Confirming your booking" className="mx-auto max-w-xl px-4 pb-10 pt-6">
      <Skeleton className="mx-auto h-20 w-20 rounded-full" />
      <Skeleton className="mx-auto mt-6 h-10 w-64" />
      <Skeleton className="mx-auto mt-3 h-4 w-80 max-w-full" />
      <div className="mt-8 space-y-3 rounded-lg border border-border bg-card p-6">
        <SkRow tile={false} />
        <SkRow tile={false} />
        <SkRow tile={false} />
      </div>
      <Skeleton className="mx-auto mt-8 h-11 w-36" />
    </LoadingRegion>
  );
}
