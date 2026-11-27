import { LoadingRegion, SkHero, SkPlaceCard } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading places" className="mx-auto max-w-6xl px-4 pb-10 pt-6">
      <SkHero center />
      <Skeleton className="mx-auto mt-10 h-12 w-full max-w-xl" />
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {[64, 96, 80, 112, 72, 88].map((w) => <Skeleton key={w} className="h-8 rounded-full" style={{ width: w }} />)}
      </div>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <SkPlaceCard key={i} />)}
      </div>
    </LoadingRegion>
  );
}
