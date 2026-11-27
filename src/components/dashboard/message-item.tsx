"use client";

import { Mail, Reply, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function MessageItem({ id, name, email, subject, message, date, isRead }: { id: string; name: string; email: string; subject: string; message: string; date: string; isRead: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(isRead);

  async function toggle() {
    setOpen((o) => !o);
    if (!open && !read) {
      setRead(true);
      await fetch(`/api/owner/messages/${id}`, { method: "PATCH" }).catch(() => {});
      router.refresh();
    }
  }
  async function remove() {
    if (!confirm("Delete this message?")) return;
    const res = await fetch(`/api/owner/messages/${id}`, { method: "DELETE" });
    if (!res.ok) return void toast.error("Could not delete");
    router.refresh();
  }

  return (
    <div className={cn("rounded-lg border bg-card", read ? "border-border" : "border-primary/40")}>
      <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-4 p-4 text-left">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", read ? "bg-muted" : "bg-primary/10 text-primary")}>
          <Mail className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate", !read && "font-bold")}>{subject}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {name} · {email}
          </span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">{date}</span>
      </button>
      {open && (
        <div className="border-t border-border p-4">
          <p className="whitespace-pre-wrap text-sm">{message}</p>
          <div className="mt-4 flex gap-2">
            <a href={`mailto:${email}?subject=${encodeURIComponent(`Re: ${subject}`)}`} className="inline-flex h-9 items-center gap-2 rounded-lg border border-input bg-card px-3.5 text-sm font-medium hover:bg-muted">
              <Reply className="h-4 w-4" />
              Reply
            </a>
            <Button size="sm" variant="ghost" className="text-danger" onClick={remove}>
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
