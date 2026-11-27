import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/auth-forms";
import { googleEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  const session = await getSession();
  if (session?.user) redirect(session.user.role === "OWNER" ? "/dashboard" : "/account/bookings");
  return (
    <Suspense>
      <LoginForm google={googleEnabled} />
    </Suspense>
  );
}
