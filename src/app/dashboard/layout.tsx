import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/sidebar";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · Dashboard" } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireOwner();
  const [tickets, messages] = await Promise.all([prisma.cancellationTicket.count({ where: { status: "OPEN" } }), prisma.contactMessage.count({ where: { isRead: false } })]);
  return (
    <DashboardShell user={{ name: user.name, email: user.email }} counts={{ tickets, messages }}>
      {children}
    </DashboardShell>
  );
}
