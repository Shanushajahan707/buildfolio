"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAdminSession } from "@/components/admin/AdminSessionProvider";

export function AdminShell({ children }: { children: ReactNode }) {
  const { status, admin, logout } = useAdminSession();
  const router = useRouter();
  const pathname = usePathname();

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

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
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
              <Link
                href="/console"
                aria-current={pathname === "/console" ? "page" : undefined}
                className="text-sm text-muted transition-colors hover:text-accent aria-[current=page]:text-accent"
              >
                Dashboard
              </Link>
              <Link
                href="/console/questions"
                aria-current={pathname.startsWith("/console/questions") ? "page" : undefined}
                className="text-sm text-muted transition-colors hover:text-accent aria-[current=page]:text-accent"
              >
                Questions
              </Link>
              <Link
                href="/console/themes"
                aria-current={pathname.startsWith("/console/themes") ? "page" : undefined}
                className="text-sm text-muted transition-colors hover:text-accent aria-[current=page]:text-accent"
              >
                Themes
              </Link>
              <Link
                href="/console/security"
                aria-current={pathname.startsWith("/console/security") ? "page" : undefined}
                className="text-sm text-muted transition-colors hover:text-accent aria-[current=page]:text-accent"
              >
                Security
              </Link>
            </nav>
          </div>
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
