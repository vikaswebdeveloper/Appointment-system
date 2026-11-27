import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfileForm } from "@/components/account/profile-form";
import { Reveal } from "@/components/motion";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { initials } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const session = await requireUser("/account/profile");
  const user = await prisma.user.findUnique({ where: { id: session.id } });
  if (!user) notFound();
  return (
    <div className="mx-auto max-w-2xl px-4 pb-10 pt-6">
      <Reveal>
        <div className="flex items-center gap-4">
          <span className="bg-brand flex h-16 w-16 items-center justify-center rounded-full text-xl font-semibold">{initials(user.name)}</span>
          <div>
            <h1 className="text-3xl sm:text-4xl">{user.name}</h1>
            <p className="text-sm text-muted-foreground">
              {user.role === "OWNER" ? "Owner" : "Customer"} · member since {user.createdAt.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
            </p>
          </div>
        </div>
      </Reveal>
      <Reveal delay={0.05}>
        <div className="mt-8 rounded-lg border border-border bg-card p-6">
          <ProfileForm name={user.name} phone={user.phone ?? ""} email={user.email} hasPassword={Boolean(user.passwordHash)} />
        </div>
      </Reveal>
    </div>
  );
}
