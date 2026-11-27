import { LoadingRegion, SkForm, SkPageHeader } from "@/components/skeletons";

export default function Loading() {
  return (
    <LoadingRegion label="Loading form">
      <SkPageHeader />
      <SkForm fields={8} />
    </LoadingRegion>
  );
}
