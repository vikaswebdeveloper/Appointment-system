import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/auth-forms";
import { googleEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage() {
  const session = await getSession();
  if (session?.user) redirect(session.user.role === "OWNER" ? "/dashboard" : "/account/bookings");
  return (
    <Suspense>
      <RegisterForm google={googleEnabled} />
    </Suspense>
  );
}
