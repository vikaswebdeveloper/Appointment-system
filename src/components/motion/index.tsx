"use client";

import { animate, motion, useInView, useScroll, useSpring, type Variants } from "framer-motion";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

export function Reveal({
  children,
  className,
  delay = 0,
  y = 16,
  x = 0,
  once = true,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  x?: number;
  once?: boolean;
  immediate?: boolean;
}) {
  if (immediate) {
    return (
      <div className={cn("animate-enter", className)} style={{ animationDelay: delay ? `${delay}s` : undefined, ["--enter-y" as string]: `${y}px` } as CSSProperties}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.03 } } };
const item: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease } } };

export function Stagger({ children, className, when = "view" }: { children: ReactNode; className?: string; when?: "view" | "mount" }) {
  if (when === "mount") {
    return (
      <motion.div className={className} variants={container} initial="hidden" animate="show">
        {children}
      </motion.div>
    );
  }
  return (
    <motion.div className={className} variants={container} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0 }}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={item}>
      {children}
    </motion.div>
  );
}

export function Counter({ to, prefix = "", suffix = "", decimals = 0, className }: { to: number; prefix?: string; suffix?: string; decimals?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, {
      duration: 1.8,
      ease,
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = prefix + v.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
      },
    });
    return () => c.stop();
  }, [inView, to, prefix, suffix, decimals]);
  return (
    <span ref={ref} className={className}>
      {prefix}0{suffix}
    </span>
  );
}

export function Scribble({ children, className }: { children: ReactNode; className?: string; delay?: number }) {
  return <em className={cn("font-display text-accent", className)}>{children}</em>;
}

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  return <motion.div className="bg-brand fixed inset-x-0 top-0 z-[70] h-[3px] origin-left" style={{ scaleX }} />;
}

export function PageFade({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("animate-enter", className)}>{children}</div>;
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  className,
  as = "h2",
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  const Heading = as;
  const immediate = as === "h1";
  return (
    <div className={cn("mx-auto max-w-2xl text-center", className)}>
      {eyebrow && (
        <Reveal immediate={immediate}>
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <span aria-hidden className="h-px w-6 bg-accent" />
            {eyebrow}
          </span>
        </Reveal>
      )}
      <Reveal immediate={immediate} delay={0.05}>
        <Heading className="mt-4 text-4xl leading-[1.08] sm:text-5xl">{title}</Heading>
      </Reveal>
      {subtitle && (
        <Reveal immediate={immediate} delay={0.1}>
          <p className="mt-4 text-muted-foreground">{subtitle}</p>
        </Reveal>
      )}
    </div>
  );
}
