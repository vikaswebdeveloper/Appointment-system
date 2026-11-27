"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarRange, ChevronLeft, CreditCard, ExternalLink, LayoutDashboard, LogOut, Mail, MapPinned, Menu, Ticket, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useState, type ReactNode } from "react";
import { OwnerLive } from "@/components/live/owner-live";
import { Logo } from "@/components/logo";
import { BackButton, ScrollTopButton } from "@/components/page-controls";
import { ThemeToggle } from "@/components/theme-toggle";
import { Tooltip } from "@/components/ui/tooltip";
import { cn, initials } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/places", label: "Places", icon: MapPinned },
  { href: "/dashboard/bookings", label: "Bookings", icon: CalendarRange },
  { href: "/dashboard/tickets", label: "Cancellations", icon: Ticket, badge: "tickets" as const },
  { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
  { href: "/dashboard/customers", label: "Customers", icon: Users },
  { href: "/dashboard/messages", label: "Messages", icon: Mail, badge: "messages" as const },
];

type Counts = { tickets: number; messages: number };
const KEY = "slotly:sidebar-collapsed";

function NavList({ collapsed, counts, onNavigate }: { collapsed: boolean; counts: Counts; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="mt-2 space-y-1" aria-label="Dashboard">
      {NAV.map((n) => {
        const active = n.exact ? pathname === n.href : pathname.startsWith(n.href);
        const count = n.badge ? counts[n.badge] : 0;
        const link = (
          <Link
            href={n.href}
            onClick={onNavigate}
            aria-label={collapsed && count > 0 ? `${n.label} (${count})` : undefined}
            aria-current={active ? "page" : undefined}
            className={cn("relative flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors", active ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground", collapsed && "justify-center px-0")}
          >
            {active && <motion.span layoutId={`side-bar-${collapsed ? "c" : "e"}`} className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent" />}
            <span className="relative">
              <n.icon className="h-5 w-5" />
              {collapsed && count > 0 && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-danger" />}
            </span>
            {!collapsed && <span className="flex-1">{n.label}</span>}
            {!collapsed && count > 0 && <span className="rounded-full bg-danger px-2 py-0.5 text-[11px] font-semibold text-white dark:text-slate-950">{count}</span>}
          </Link>
        );
        return collapsed ? (
          <Tooltip key={n.href} side="right" className="flex" content={count > 0 ? `${n.label} (${count})` : n.label}>
            <span className="block w-full">{link}</span>
          </Tooltip>
        ) : (
          <div key={n.href}>{link}</div>
        );
      })}
    </nav>
  );
}

function Footer({ collapsed, user }: { collapsed: boolean; user: { name: string; email: string } }) {
  const out = () => signOut({ callbackUrl: "/" });
  return (
    <div className="space-y-2 border-t border-border p-3">
      {collapsed ? (
        <Tooltip side="right" className="flex" content="View website">
          <Link href="/" aria-label="View website" className="flex h-10 w-full items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
            <ExternalLink className="h-5 w-5" />
          </Link>
        </Tooltip>
      ) : (
        <Link href="/" className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
          <ExternalLink className="h-5 w-5" />
          View website
        </Link>
      )}
      {collapsed ? (
        <>
          <Tooltip side="right" className="flex" content={<span className="block"><span className="block font-semibold">{user.name}</span><span className="block opacity-80">{user.email}</span></span>}>
            <span className="bg-brand mx-auto flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold">{initials(user.name)}</span>
          </Tooltip>
          <Tooltip side="right" className="flex" content="Log out">
            <button type="button" aria-label="Log out" onClick={out} className="flex h-10 w-full items-center justify-center rounded-lg text-danger hover:bg-danger/10">
              <LogOut className="h-5 w-5" />
            </button>
          </Tooltip>
        </>
      ) : (
        <div className="flex items-center gap-3 rounded-lg bg-muted/60 p-2.5">
          <span className="bg-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold">{initials(user.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <button type="button" aria-label="Log out" onClick={out} className="rounded-lg p-2 text-danger hover:bg-danger/10">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export function DashboardShell({ user, counts, children }: { user: { name: string; email: string }; counts: Counts; children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(KEY) === "1");
    } catch {}
  }, []);
  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(KEY, c ? "0" : "1");
      } catch {}
      return !c;
    });
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  useEffect(() => setDrawer(false), [pathname]);

  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[var(--side-w)_1fr] lg:transition-[grid-template-columns] lg:duration-300" style={{ ["--side-w" as string]: collapsed ? "84px" : "264px" } as React.CSSProperties}>
      <aside className="relative hidden border-r border-border bg-card lg:block">
        <div className="sticky top-0 flex h-screen flex-col">
          <div className={cn("flex h-16 items-center px-4", collapsed && "justify-center px-0")}>
            <Logo href="/dashboard" compact={collapsed} />
          </div>
          <div className="flex-1 overflow-y-auto px-3" data-lenis-prevent>
            <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{collapsed ? "···" : "Manage"}</p>
            <NavList collapsed={collapsed} counts={counts} />
          </div>
          <Footer collapsed={collapsed} user={user} />
          <Tooltip side="right" className="absolute -right-3.5 top-20 z-20" content={<span>{label} <kbd className="ml-1 rounded border border-current/30 px-1 text-[10px]">Ctrl B</kbd></span>}>
            <button type="button" aria-label={label} aria-expanded={!collapsed} onClick={toggle} className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card transition-transform hover:scale-110">
              <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
            </button>
          </Tooltip>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border px-4 sm:px-6">
          <button type="button" aria-label="Open menu" onClick={() => setDrawer(true)} className="rounded-lg p-2 hover:bg-muted lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <BackButton fallback="/dashboard" hideOn={["/dashboard"]} />
          <p className="ml-2 hidden text-sm text-muted-foreground lg:block">
            Welcome back, <strong className="text-foreground">{user.name.split(" ")[0]}</strong>
          </p>
          <div className="ml-auto flex items-center gap-2">
            <OwnerLive />
            <ThemeToggle />
          </div>
        </header>
        <main className="px-4 py-8 sm:px-6">{children}</main>
        <ScrollTopButton />
      </div>

      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div className="absolute inset-0 bg-black/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-card" initial={{ x: -288 }} animate={{ x: 0 }} exit={{ x: -288 }} transition={{ type: "spring", stiffness: 380, damping: 36 }}>
              <div className="flex h-16 items-center justify-between px-4">
                <Logo href="/dashboard" />
                <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="rounded-lg p-2 hover:bg-muted">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3" data-lenis-prevent>
                <NavList collapsed={false} counts={counts} onNavigate={() => setDrawer(false)} />
              </div>
              <Footer collapsed={false} user={user} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
