import { Mail, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { Reveal, SectionHeading } from "@/components/motion";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  const cards = [
    { icon: Mail, label: "Email", value: siteConfig.email, href: `mailto:${siteConfig.email}` },
    { icon: Phone, label: "Phone", value: siteConfig.phone, href: `tel:${siteConfig.phone.replace(/\s/g, "")}` },
    { icon: MapPin, label: "Address", value: siteConfig.address, href: undefined },
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6">
      <SectionHeading as="h1" eyebrow="Contact" title={<>We&apos;d love to <em className="text-gradient font-display">hear from you</em></>} subtitle="Questions about a booking, a refund or anything else? Send us a message." />
      <div className="mt-12 grid gap-8 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          {cards.map((c) => {
            const inner = (
              <>
                <span className="bg-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                  <c.icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-xs text-muted-foreground">{c.label}</span>
                  <span className="block font-medium">{c.value}</span>
                </span>
              </>
            );
            return (
              <Reveal key={c.label}>
                {c.href ? (
                  <a href={c.href} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40">
                    {inner}
                  </a>
                ) : (
                  <div className="flex items-center gap-4 rounded-lg border border-border bg-card p-4">{inner}</div>
                )}
              </Reveal>
            );
          })}
        </div>
        <div className="relative rounded-lg border border-border bg-card p-6 lg:col-span-3">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
