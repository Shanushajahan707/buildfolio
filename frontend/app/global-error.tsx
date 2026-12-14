"use client";

import { useEffect } from "react";
import "./globals.css";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Root layout error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center text-foreground">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-primary">
          Critical error
        </p>
        <h1 className="mt-4 font-display text-4xl leading-tight">
          Project Universe failed to load.
        </h1>
        <p className="mt-4 max-w-md text-sm leading-6 text-muted">
          A critical error prevented the page from rendering. Try reloading —
          if it persists, the issue is likely temporary.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-8 inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-background"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
