import { LoadingRegion, SkFilterBar, SkPageHeader, SkTable } from "@/components/skeletons";

export default function Loading() {
  return (
    <LoadingRegion label="Loading bookings">
      <SkPageHeader />
      <SkFilterBar selects={2} dates />
      <SkTable rows={8} cols={6} />
    </LoadingRegion>
  );
}
