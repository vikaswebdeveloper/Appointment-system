import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import { MessageItem } from "@/components/dashboard/message-item";
import { PageHeader } from "@/components/dashboard/page-header";
import { Stagger, StaggerItem } from "@/components/motion";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  // each page checks access itself: layouts are not re-run on client navigation
  await requireOwner();
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div>
      <PageHeader title="Messages" description="Messages sent from the contact page." />
      {messages.length === 0 ? (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-border p-16 text-muted-foreground">
          <Inbox className="h-8 w-8" />
          <p className="mt-2 text-sm">No messages yet</p>
        </div>
      ) : (
        <Stagger when="mount" className="space-y-3">
          {messages.map((m) => (
            <StaggerItem key={m.id}>
              <MessageItem id={m.id} name={m.name} email={m.email} subject={m.subject} message={m.message} date={fmtDate(m.createdAt, "d MMM, h:mm a")} isRead={m.isRead} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}
