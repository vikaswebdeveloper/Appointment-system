"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type Side = "right" | "top" | "bottom";

export function Tooltip({ content, side = "right", children, className, delay = 120 }: { content: ReactNode; side?: Side; children: ReactNode; className?: string; delay?: number }) {
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const show = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      if (side === "right") setPos({ left: r.right + 10, top: r.top + r.height / 2 });
      else if (side === "top") setPos({ left: r.left + r.width / 2, top: r.top - 10 });
      else setPos({ left: r.left + r.width / 2, top: r.bottom + 10 });
      setOpen(true);
    }, delay);
  };
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", hide, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, true);
    };
  }, [open]);

  const box = side === "right" ? "-translate-y-1/2" : side === "top" ? "-translate-x-1/2 -translate-y-full" : "-translate-x-1/2";
  const arrow = side === "right" ? "-left-1 top-1/2 -translate-y-1/2" : side === "top" ? "-bottom-1 left-1/2 -translate-x-1/2" : "-top-1 left-1/2 -translate-x-1/2";
  const from = side === "right" ? { x: -4 } : side === "top" ? { y: 4 } : { y: -4 };

  return (
    <span ref={ref} className={cn("inline-flex", className)} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} aria-describedby={open ? id : undefined}>
      {children}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.span
                id={id}
                role="tooltip"
                style={{ left: pos.left, top: pos.top }}
                className={cn("pointer-events-none fixed z-[100] max-w-xs whitespace-nowrap rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground shadow-lg ring-1 ring-border", box)}
                initial={{ opacity: 0, ...from }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
              >
                {content}
                <span aria-hidden className={cn("absolute h-2 w-2 rotate-45 bg-primary", arrow)} />
              </motion.span>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </span>
  );
}
