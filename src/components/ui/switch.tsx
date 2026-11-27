"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function Switch({ checked, onChange, label, className }: { checked: boolean; onChange: (v: boolean) => void; label: string; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300", checked ? "bg-primary" : "bg-input", className)}
    >
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className={cn("h-5 w-5 rounded-full bg-white", checked ? "ml-auto" : "ml-0")} />
    </button>
  );
}
