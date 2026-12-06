"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CommunityApiError,
  getAppreciation,
  toggleAppreciation,
} from "@/lib/community";
import type { PublicAppreciation } from "@/types/community";

export function AppreciationButton({ slug }: { slug: string }) {
  const [state, setState] = useState<PublicAppreciation | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getAppreciation(slug)
      .then((result) => {
        if (active) setState(result);
      })
      .catch(() => {
        if (active) setState({ count: 0, appreciated: false });
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const toggle = useCallback(async () => {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      setState(await toggleAppreciation(slug));
    } catch (err) {
      setError(
        err instanceof CommunityApiError ? err.message : "Could not update appreciation.",
      );
    } finally {
      setPending(false);
    }
  }, [pending, slug]);

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={pending || state === null}
        aria-pressed={state?.appreciated ?? false}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors disabled:opacity-60 ${
          state?.appreciated
            ? "border-accent/60 bg-accent/10 text-accent"
            : "border-border text-foreground hover:border-accent hover:text-accent"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill={state?.appreciated ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
          />
        </svg>
        {state?.appreciated ? "Appreciated" : "Appreciate"}
      </button>
      <span className="font-mono text-xs text-muted" aria-live="polite">
        {state ? `${state.count} appreciation${state.count === 1 ? "" : "s"}` : "…"}
      </span>
      {error ? (
        <span role="alert" className="text-xs text-red-300">
          {error}
        </span>
      ) : null}
    </div>
  );
}
