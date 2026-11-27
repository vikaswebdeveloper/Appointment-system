import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "./auth";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireUser(callbackUrl = "/account/bookings") {
  const session = await getSession();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return session.user;
}

export async function requireOwner() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard");
  if (session.user.role !== "OWNER") redirect("/");
  return session.user;
}

/** For API routes: returns the user or null (no redirect). */
export async function apiUser() {
  const session = await getSession();
  return session?.user?.id ? session.user : null;
}
