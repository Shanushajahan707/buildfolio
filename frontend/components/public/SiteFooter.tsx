"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ApiConnectionIndicator } from "@/components/public/ApiConnectionIndicator";
import {
  isAnalyticsOptedOut,
  setAnalyticsOptedOut,
  subscribeAnalyticsPreference,
} from "@/lib/analytics";

function getOptOutSnapshot() {
  return isAnalyticsOptedOut();
}

function getServerSnapshot() {
  return true;
}

function OptOutToggle() {
  const optedOut = useSyncExternalStore(
    subscribeAnalyticsPreference,
    getOptOutSnapshot,
    getServerSnapshot,
  );

  return (
    <button
      type="button"
      onClick={() => setAnalyticsOptedOut(!optedOut)}
      className="text-muted/70 transition-colors hover:text-muted"
      aria-pressed={optedOut}
    >
      {optedOut ? "Analytics: off" : "Analytics: on"}
    </button>
  );
}

export function SiteFooter() {
  const pathname = usePathname();
  // The 3D world is a full-screen experience with its own chrome.
  if (pathname === "/world") return null;
  return (
    <footer className="border-t border-border bg-surface/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>
          Project Universe — an independent archive of software projects, experiments,
          and unfinished ideas.{" "}
          <Link
            href="/console/login"
            className="text-muted/40 transition-colors hover:text-muted"
            tabIndex={-1}
            aria-label="Console"
          >
            console
          </Link>
        </p>
        <div className="flex items-center gap-4">
          <OptOutToggle />
          <ApiConnectionIndicator />
        </div>
      </div>
    </footer>
  );
}
