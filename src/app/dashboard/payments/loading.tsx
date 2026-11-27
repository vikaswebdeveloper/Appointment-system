import { LoadingRegion, SkFilterBar, SkPageHeader, SkStatCards, SkTable } from "@/components/skeletons";

export default function Loading() {
  return (
    <LoadingRegion label="Loading payments">
      <SkPageHeader />
      <div className="mb-8"><SkStatCards count={3} /></div>
      <SkFilterBar selects={1} />
      <SkTable rows={8} cols={6} />
    </LoadingRegion>
  );
}
