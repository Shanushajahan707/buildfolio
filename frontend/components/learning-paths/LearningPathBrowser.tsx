"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LearningPathCard } from "./LearningPathCard";
import { trackEvent } from "@/lib/analytics";
import type { PublicLearningPathsListResponse } from "@/types/learning-path";

const DIFFICULTY_OPTIONS = [
  { value: "", label: "All levels" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "latest", label: "Latest" },
  { value: "title", label: "Title A–Z" },
];

export function LearningPathBrowser({
  initialResult,
}: {
  initialResult: PublicLearningPathsListResponse | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const listViewedRef = useRef(false);

  useEffect(() => {
    if (listViewedRef.current) return;
    listViewedRef.current = true;
    trackEvent({
      eventType: "learning_path_list_viewed",
      pagePath: "/learning-paths",
    });
  }, []);

  const result = initialResult;
  const categories = result?.categories ?? [];
  const activeCategory = searchParams.get("category") ?? "";
  const activeDifficulty = searchParams.get("difficulty") ?? "";
  const activeSort = searchParams.get("sort") ?? "featured";
  const page = result?.page ?? 1;
  const totalPages = result?.totalPages ?? 1;

  const pushParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      }
      if (!("page" in updates)) {
        params.delete("page");
      }
      const qs = params.toString();
      router.push(qs ? `/learning-paths?${qs}` : "/learning-paths");
    },
    [router, searchParams],
  );

  const submitSearch = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      const value = query.trim();
      trackEvent({
        eventType: "search_submitted",
        pagePath: "/learning-paths",
        metadata: { scope: "learning-paths", queryLength: value.length },
      });
      pushParams({ q: value });
    },
    [query, pushParams],
  );

  const selectClass =
    "rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none";

  const pageLinks = useMemo(() => {
    if (totalPages <= 1) return null;
    const links: { page: number; label: string }[] = [];
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    const end = Math.min(totalPages, start + 4);
    for (let p = start; p <= end; p += 1) {
      links.push({ page: p, label: String(p) });
    }
    return links;
  }, [page, totalPages]);

  if (!result) {
    return (
      <div className="rounded-2xl border border-border bg-surface/60 px-6 py-12 text-center">
        <p className="text-sm text-muted">
          Learning paths are unavailable right now. Please try again later.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form onSubmit={submitSearch} className="flex-1">
          <label htmlFor="lp-search" className="sr-only">
            Search learning paths
          </label>
          <input
            id="lp-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search learning paths…"
            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </form>
        {categories.length > 0 ? (
          <select
            aria-label="Filter by category"
            value={activeCategory}
            onChange={(event) => pushParams({ category: event.target.value })}
            className={selectClass}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        ) : null}
        <select
          aria-label="Filter by difficulty"
          value={activeDifficulty}
          onChange={(event) => pushParams({ difficulty: event.target.value })}
          className={selectClass}
        >
          {DIFFICULTY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort learning paths"
          value={activeSort}
          onChange={(event) => pushParams({ sort: event.target.value })}
          className={selectClass}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
        {result.total} {result.total === 1 ? "path" : "paths"}
      </p>

      {result.items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-border bg-surface/60 px-6 py-12 text-center">
          <p className="text-sm text-muted">
            No learning paths match your filters.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((path) => (
            <LearningPathCard key={path.slug} path={path} />
          ))}
        </div>
      )}

      {pageLinks ? (
        <nav
          aria-label="Learning path pages"
          className="mt-10 flex items-center justify-center gap-2"
        >
          {page > 1 ? (
            <button
              type="button"
              onClick={() => pushParams({ page: String(page - 1) })}
              className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-foreground"
            >
              ← Prev
            </button>
          ) : null}
          {pageLinks.map((link) => (
            <button
              key={link.page}
              type="button"
              onClick={() => pushParams({ page: String(link.page) })}
              aria-current={link.page === page ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                link.page === page
                  ? "border-accent bg-accent/10 text-foreground"
                  : "border-border text-muted hover:border-accent hover:text-foreground"
              }`}
            >
              {link.label}
            </button>
          ))}
          {page < totalPages ? (
            <button
              type="button"
              onClick={() => pushParams({ page: String(page + 1) })}
              className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-foreground"
            >
              Next →
            </button>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
