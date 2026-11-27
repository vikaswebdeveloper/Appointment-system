import { notFound } from "next/navigation";
import { getPlaceForOwner } from "@/lib/queries";
import { requireOwner } from "@/lib/session";

export default async function PlaceEditLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const place = await getPlaceForOwner(id);
  if (!place) notFound();
  return <>{children}</>;
}
