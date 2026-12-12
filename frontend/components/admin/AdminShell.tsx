"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAdminSession } from "@/components/admin/AdminSessionProvider";

export function AdminShell({ children }: { children: ReactNode }) {
  const { status, admin, logout } = useAdminSession();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/console/login");
    }
  }, [status, router]);

  if (status !== "authenticated") {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <p className="font-mono text-sm text-muted">
          {status === "loading" ? "Checking session…" : "Redirecting to sign in…"}
        </p>
      </div>
    );
  }

  const navLinks = [
    {
      href: "/console",
      label: "Dashboard",
      active: pathname === "/console",
    },
    {
      href: "/console/analytics",
      label: "Analytics",
      active: pathname.startsWith("/console/analytics"),
    },
    {
      href: "/console/discovery",
      label: "Discovery",
      active: pathname.startsWith("/console/discovery"),
    },
    {
      href: "/console/seo",
      label: "SEO",
      active: pathname.startsWith("/console/seo"),
    },
    {
      href: "/console/monitoring",
      label: "Monitoring",
      active: pathname.startsWith("/console/monitoring"),
    },
    {
      href: "/console/community",
      label: "Community",
      active: pathname.startsWith("/console/community"),
    },
    {
      href: "/console/questions",
      label: "Questions",
      active: pathname.startsWith("/console/questions"),
    },
    {
      href: "/console/learning-paths",
      label: "Learning paths",
      active: pathname.startsWith("/console/learning-paths"),
    },
    {
      href: "/console/themes",
      label: "Themes",
      active: pathname.startsWith("/console/themes"),
    },
    {
      href: "/console/security",
      label: "Security",
      active: pathname.startsWith("/console/security"),
    },
  ];

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface/60">
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link href="/console" className="group flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-accent/40 bg-background font-mono text-xs text-accent">
                PU
              </span>
              <span className="font-display text-lg tracking-wide text-foreground">
                Console
              </span>
            </Link>
            <nav className="ml-6 hidden items-center gap-5 sm:flex" aria-label="Admin">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={link.active ? "page" : undefined}
                  className="text-sm text-muted transition-colors hover:text-accent aria-[current=page]:text-accent"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-full border border-border text-foreground transition-colors hover:border-accent hover:text-accent sm:hidden"
              aria-expanded={mobileOpen}
              aria-controls="admin-mobile-nav"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
          {mobileOpen && (
            <nav
              id="admin-mobile-nav"
              aria-label="Admin mobile"
              className="absolute inset-x-0 top-16 border-b border-border bg-surface/95 px-5 py-4 backdrop-blur sm:hidden"
            >
              <ul className="flex flex-col gap-1">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={link.active ? "page" : undefined}
                      className="block rounded-lg px-3 py-2.5 text-sm text-muted transition-colors hover:bg-background hover:text-accent aria-[current=page]:text-accent"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <div className="flex items-center gap-4">
            <span className="hidden font-mono text-xs text-muted sm:inline">{admin?.email}</span>
            <Link
              href="/"
              className="text-sm text-muted transition-colors hover:text-accent"
            >
              View site
            </Link>
            <button
              type="button"
              onClick={() => void logout().then(() => router.replace("/console/login"))}
              className="rounded-full border border-border px-4 py-1.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">{children}</main>
    </div>
  );
}
