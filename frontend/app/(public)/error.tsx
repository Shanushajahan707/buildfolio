"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function PublicError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Public route error:", error);
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-5 py-24 text-center sm:px-8">
      <p className="font-mono text-xs uppercase tracking-[0.24em] text-primary">
        Something went wrong
      </p>
      <h1 className="mt-4 font-display text-4xl leading-tight text-foreground sm:text-5xl">
        This page hit an unexpected error.
      </h1>
      <p className="mt-5 max-w-xl text-base leading-7 text-muted">
        The rest of Project Universe is still available. Try again, or head
        back to the archive.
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
          href="/"
          className="inline-flex w-fit items-center justify-center rounded-full border border-border px-6 py-3 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
        >
          Back to home
        </Link>
      </div>
    </section>
  );
}
