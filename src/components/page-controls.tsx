"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowUp } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function BackButton({ fallback = "/", hideOn = ["/"] }: { fallback?: string; hideOn?: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  if (hideOn.includes(pathname)) return null;
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className="group mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted-foreground backdrop-blur transition-colors hover:bg-muted hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
      Back
    </motion.button>
  );
}

export function ScrollTopButton() {
  const [show, setShow] = useState(false);
  const { scrollYProgress } = useScroll();
  const dash = useTransform(scrollYProgress, [0, 1], [0, 1]);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 400);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const go = () => {
    if (window.__lenis) window.__lenis.scrollTo(0, { duration: 1.2 });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <button
      type="button"
      aria-label="Scroll to top"
      onClick={go}
      className={`scroll-top-btn fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card transition-all duration-300 hover:-translate-y-[3px] print:hidden ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}
    >
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 48 48" aria-hidden>
        <motion.circle cx="24" cy="24" r="22" fill="none" stroke="var(--accent)" strokeWidth="2" pathLength={1} style={{ pathLength: dash }} />
      </svg>
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}
