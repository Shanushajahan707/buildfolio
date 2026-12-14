"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AdminError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Admin route error:", error);
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-5 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.24em] text-primary">
        Console error
      </p>
      <h1 className="mt-4 font-display text-4xl leading-tight text-foreground">
        This console page hit an unexpected error.
      </h1>
      <p className="mt-5 max-w-xl text-base leading-7 text-muted">
        Your session is unaffected. Try again, or return to the dashboard.
      </p>
      <div className="mt-8 flex flex-col gap-4 sm:flex-row">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex w-fit items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5"
        >
          Try again
        </button>
        <Link
          href="/console"
          className="inline-flex w-fit items-center justify-center rounded-full border border-border px-6 py-3 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
        >
          Back to dashboard
        </Link>
      </div>
    </section>
  );
}
