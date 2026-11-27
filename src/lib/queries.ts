import { cache } from "react";
import { prisma } from "./prisma";

/*
 * Lookups shared by a route's layout.tsx (which calls notFound() before the loading skeleton starts
 * streaming, so missing pages still answer 404) and its page.tsx. React `cache()` runs each query once
 * per request, so the layout check costs nothing extra.
 */

/** A public, active place with its weekly hours and blocked dates, or null. */
export const getActivePlaceBySlug = cache(async (slug: string) => {
  const place = await prisma.place.findUnique({
    where: { slug },
    include: { schedules: { orderBy: { weekday: "asc" } }, blockedDates: true },
  });
  return place?.isActive ? place : null;
});

/** A booking with its place, payment and cancellation ticket (access is checked by the caller). */
export const getBookingDetail = cache((id: string) =>
  prisma.booking.findUnique({ where: { id }, include: { place: true, payment: true, ticket: true } }),
);

/** A place for the owner's edit screen (any state). */
export const getPlaceForOwner = cache((id: string) =>
  prisma.place.findUnique({ where: { id }, include: { schedules: true, blockedDates: true } }),
);
