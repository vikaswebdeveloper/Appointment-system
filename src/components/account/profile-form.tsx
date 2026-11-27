"use client";

import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";

export function ProfileForm({ name, phone, email, hasPassword }: { name: string; phone: string; email: string; hasPassword: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: f.get("name"), phone: f.get("phone"), currentPassword: f.get("currentPassword") || undefined, newPassword: f.get("newPassword") || undefined }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save");
      if (json.passwordChanged) {
        toast.success("Password changed. Please log in again.");
        await signOut({ callbackUrl: "/login" });
        return;
      }
      toast.success("Profile updated");
      form.querySelectorAll<HTMLInputElement>('input[type="password"]').forEach((i) => (i.value = ""));
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <Input name="name" defaultValue={name} required minLength={2} />
        </Field>
        <Field label="Phone">
          <Input name="phone" type="tel" defaultValue={phone} />
        </Field>
      </div>
      <Field label="Email" hint="Email can't be changed">
        <Input value={email} disabled readOnly />
      </Field>
      <div className="border-t border-border pt-4">
        <p className="mb-3 font-semibold">Change password</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {hasPassword && (
            <Field label="Current password">
              <Input name="currentPassword" type="password" autoComplete="current-password" maxLength={200} />
            </Field>
          )}
          <Field label="New password" hint="Leave blank to keep it. 8+ characters with a letter and a number.">
            <Input name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
          </Field>
        </div>
      </div>
      <Button type="submit" loading={loading}>
        Save changes
      </Button>
    </form>
  );
}
