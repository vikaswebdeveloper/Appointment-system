"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LinkButton } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, initials } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/places", label: "Book" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setMobile(false), [pathname]);

  const user = session?.user;
  const owner = user?.role === "OWNER";
  const homeHref = owner ? "/dashboard" : "/account/bookings";
  const homeLabel = owner ? "Dashboard" : "My bookings";
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const openMenu = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMenu(true);
  };
  const delayClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenu(false), 160);
  };

  return (
    <header
      className={cn(
        "animate-enter fixed inset-x-0 top-0 z-50 border-b transition-all duration-300",
        scrolled ? "border-border bg-card/95 backdrop-blur-xl" : "border-transparent",
      )}
      style={{ ["--enter-y" as string]: "-24px" } as React.CSSProperties}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={cn("relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors", isActive(l.href) ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {isActive(l.href) && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-lg bg-muted" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <div className="hidden items-center gap-1.5 md:flex">
            {status === "loading" ? (
              <Skeleton className="h-10 w-32" />
            ) : user ? (
              <div
                ref={wrap}
                className="relative"
                onMouseEnter={openMenu}
                onMouseLeave={delayClose}
                onFocus={openMenu}
                onBlur={(e) => {
                  if (!wrap.current?.contains(e.relatedTarget as Node)) setMenu(false);
                }}
                onKeyDown={(e) => e.key === "Escape" && setMenu(false)}
              >
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menu}
                  onClick={(e) => (e.detail === 0 ? setMenu((m) => !m) : openMenu())}
                  className="flex h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <span className="bg-brand flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold">{initials(user.name)}</span>
                  <span className="max-w-24 truncate">{user.name?.split(" ")[0]}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>
                <AnimatePresence>
                  {menu && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 top-full z-50 w-60 pt-2"
                    >
                      <div className="rounded-lg border border-border bg-card p-1.5">
                        <div className="border-b border-border px-3 py-2">
                          <p className="truncate text-sm font-semibold">{user.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                        </div>
                        <Link role="menuitem" href={homeHref} className="mt-1 block rounded-lg px-3 py-2 text-sm hover:bg-muted">
                          {homeLabel}
                        </Link>
                        <Link role="menuitem" href="/account/profile" className="block rounded-lg px-3 py-2 text-sm hover:bg-muted">
                          Profile
                        </Link>
                        <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-danger hover:bg-danger/10">
                          <LogOut className="h-4 w-4" />
                          Log out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <LinkButton href="/login" variant="ghost" size="sm">
                  Log in
                </LinkButton>
                <LinkButton href="/places" variant="accent" size="sm">
                  Book now
                </LinkButton>
              </>
            )}
          </div>
          <button type="button" aria-label="Toggle menu" aria-expanded={mobile} onClick={() => setMobile((m) => !m)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-muted md:hidden">
            {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {mobile && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="glass border-t border-border md:hidden">
            <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
              {links.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setMobile(false)} className={cn("rounded-lg px-3 py-2.5 text-sm font-medium", isActive(l.href) ? "bg-muted" : "hover:bg-muted")}>
                  {l.label}
                </Link>
              ))}
              {user ? (
                <>
                  <Link href={homeHref} onClick={() => setMobile(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted">
                    {homeLabel}
                  </Link>
                  <Link href="/account/profile" onClick={() => setMobile(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted">
                    Profile
                  </Link>
                  <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-danger hover:bg-danger/10">
                    Log out
                  </button>
                </>
              ) : (
                <div className="mt-2 flex gap-2">
                  <LinkButton href="/login" variant="outline" className="flex-1" onClick={() => setMobile(false)}>
                    Log in
                  </LinkButton>
                  <LinkButton href="/register" variant="accent" className="flex-1" onClick={() => setMobile(false)}>
                    Create account
                  </LinkButton>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
