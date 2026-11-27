"use client";

import { motion } from "framer-motion";

export function AnimatedCheck({ tone = "success" }: { tone?: "success" | "danger" }) {
  const color = tone === "success" ? "var(--success)" : "var(--danger)";
  return (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto h-20 w-20">
      <svg viewBox="0 0 80 80" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <motion.circle cx="40" cy="40" r="34" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: "easeOut" }} />
        {tone === "success" ? (
          <motion.path d="M26 41l10 10 18-21" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.5 }} />
        ) : (
          <>
            <motion.path d="M29 29l22 22" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.5 }} />
            <motion.path d="M51 29L29 51" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.7 }} />
          </>
        )}
      </svg>
    </motion.div>
  );
}
