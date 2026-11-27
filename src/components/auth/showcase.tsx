"use client";

import { motion } from "framer-motion";
import { CalendarCheck2, RotateCcw, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/lib/config";
import { Scribble } from "@/components/motion";

const points = [
  { icon: CalendarCheck2, t: "Live availability", d: "See open slots in real time and book in a few clicks." },
  { icon: ShieldCheck, t: "Secure payments", d: "Pay with UPI, cards or netbanking through Razorpay." },
  { icon: RotateCcw, t: "Fair cancellations", d: "Raise a ticket from your account; approved refunds go back to you." },
];

export function AuthShowcase() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex h-full flex-col justify-between bg-band p-12 text-white">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <span aria-hidden className="h-2 w-2 rounded-full bg-accent" />
        {siteConfig.name}
      </p>
      <div>
        <h2 className="max-w-md text-5xl leading-[1.05]">
          Appointments, without the <Scribble>back-and-forth.</Scribble>
        </h2>
        <p className="mt-5 max-w-md text-white/70">Clinics, grounds, studios and more. Pick a time, pay securely and get an instant confirmation.</p>
        <ul className="mt-10 space-y-6">
          {points.map((p) => (
            <li key={p.t} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <p.icon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-semibold">{p.t}</p>
                <p className="text-sm text-white/70">{p.d}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-white/60">Payments secured by Razorpay</p>
    </motion.div>
  );
}
