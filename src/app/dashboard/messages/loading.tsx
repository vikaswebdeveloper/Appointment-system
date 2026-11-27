import { LoadingRegion, SkPageHeader, SkRow } from "@/components/skeletons";

export default function Loading() {
  return (
    <LoadingRegion label="Loading messages">
      <SkPageHeader />
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => <SkRow key={i} tile={false} />)}
      </div>
    </LoadingRegion>
  );
}
