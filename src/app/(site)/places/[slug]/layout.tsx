import { notFound } from "next/navigation";
import { getActivePlaceBySlug } from "@/lib/queries";

export default async function PlaceLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const place = await getActivePlaceBySlug(slug);
  if (!place) notFound();
  return <>{children}</>;
}
