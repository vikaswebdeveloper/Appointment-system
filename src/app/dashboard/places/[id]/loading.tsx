import { LoadingRegion, SkForm, SkPageHeader } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading place">
      <SkPageHeader action />
      <Skeleton className="mb-6 h-10 w-96 max-w-full" />
      <SkForm fields={8} />
    </LoadingRegion>
  );
}
