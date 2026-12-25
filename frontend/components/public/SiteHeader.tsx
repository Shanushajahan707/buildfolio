"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { label: "Index", href: "/#top" },
  { label: "Explore", href: "/explore" },
  { label: "Ecosystem", href: "/ecosystem" },
  { label: "Projects", href: "/#projects" },
  { label: "Discovery", href: "/#discovery" },
  { label: "Closing", href: "/#closing" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // The 3D world is a full-screen experience with its own chrome.
  if (pathname === "/world") return null;

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full border border-accent/40 bg-surface font-mono text-xs text-accent transition-colors group-hover:border-accent">
            PU
          </span>
          <span className="font-display text-lg tracking-wide text-foreground">
            Project Universe
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Public">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-muted transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-full border border-border text-foreground md:hidden"
          aria-expanded={open}
          aria-controls="public-mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <nav
          id="public-mobile-menu"
          className="border-t border-border bg-background px-5 py-5 md:hidden"
          aria-label="Public mobile"
        >
          <div className="flex flex-col gap-4">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-base text-foreground transition-colors hover:text-accent"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
