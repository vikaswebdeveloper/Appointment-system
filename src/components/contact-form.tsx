"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";

export function ContactForm() {
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form).entries());
    setSending(true);
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not send message");
      setDone(true);
      form.reset();
    } catch (err) {
      toast.error((err as Error).message || "Could not send message");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center py-10 text-center">
        <CheckCircle2 className="h-12 w-12 text-success" />
        <h3 className="mt-4 text-xl font-semibold">Message sent!</h3>
        <p className="mt-1 text-sm text-muted-foreground">We&apos;ll get back to you as soon as possible.</p>
        <Button variant="outline" className="mt-6" onClick={() => setDone(false)}>
          Send another
        </Button>
      </motion.div>
    );
  }

  return (
    <motion.form initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} className="space-y-4">
      <Field label="Name">
        <Input name="name" required minLength={2} placeholder="Your name" />
      </Field>
      <Field label="Email">
        <Input name="email" type="email" required placeholder="you@example.com" />
      </Field>
      <Field label="Subject">
        <Input name="subject" required minLength={3} placeholder="How can we help?" />
      </Field>
      <Field label="Message">
        <Textarea name="message" required minLength={10} maxLength={3000} rows={5} placeholder="Tell us more…" />
      </Field>
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={sending}>
        {!sending && <Send className="h-4 w-4 transition-transform group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5" />}
        Send message
      </Button>
    </motion.form>
  );
}
