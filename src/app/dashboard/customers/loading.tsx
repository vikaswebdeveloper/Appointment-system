import { LoadingRegion, SkFilterBar, SkPageHeader, SkTable } from "@/components/skeletons";

export default function Loading() {
  return (
    <LoadingRegion label="Loading customers">
      <SkPageHeader />
      <SkFilterBar selects={0} />
      <SkTable rows={8} cols={5} />
    </LoadingRegion>
  );
}
