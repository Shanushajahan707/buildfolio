"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ProjectListItem } from "@/components/projects/ProjectListItem";
import { ProjectsGridSkeleton } from "@/components/public/ProjectListSkeleton";
import { TrackProjectClick } from "@/components/analytics/TrackProjectClick";
import { trackExploreStateChange, trackSearchSubmission } from "@/lib/analytics/discovery";
import { fetchExploreProjects } from "@/lib/public-api-client";
import {
  DEFAULT_EXPLORE_STATE,
  exploreStateToApiQuery,
  exploreStateToQueryString,
  hasActiveExploreFilters,
  parseExploreState,
  type ExploreState,
} from "@/lib/explore-state";
import type { DiscoveryFacets, ExploreResult } from "@/types/project";
import { ExploreFilterPanel } from "./ExploreFilterPanel";
import {
  approachLabel,
  complexityLabel,
  exploreSortOptions,
  projectCategoryLabel,
  projectStatusLabel,
} from "./labels";

const SEARCH_DEBOUNCE_MS = 350;

interface Chip {
  id: string;
  label: string;
  remove: () => void;
}

export function ExploreBrowser({
  initialResult,
  initialApiQuery,
  facets,
}: {
  initialResult: ExploreResult | null;
  initialApiQuery: string;
  facets: DiscoveryFacets | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlState = useMemo(
    () => parseExploreState(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );

  const [inputValue, setInputValue] = useState(urlState.q);
  const [prevQuery, setPrevQuery] = useState(urlState.q);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [data, setData] = useState<{
    query: string;
    result: ExploreResult;
  } | null>(() =>
    initialResult ? { query: initialApiQuery, result: initialResult } : null,
  );
  const [failedQuery, setFailedQuery] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apiQuery = useMemo(
    () => exploreStateToApiQuery(urlState).toString(),
    [urlState],
  );

  if (prevQuery !== urlState.q) {
    setPrevQuery(urlState.q);
    setInputValue(urlState.q);
  }

  const current = data && data.query === apiQuery ? data.result : null;
  const failed = failedQuery === apiQuery;
  const pending = !current && !failed;

  const navigate = useCallback(
    (state: ExploreState, mode: "push" | "replace" = "push") => {
      trackExploreStateChange(urlState, state);
      const query = exploreStateToQueryString(state);
      const href = `${pathname}${query}`;
      if (mode === "replace") {
        router.replace(href, { scroll: false });
      } else {
        router.push(href, { scroll: false });
      }
    },
    [pathname, router, urlState],
  );

  const updateState = useCallback(
    (patch: Partial<ExploreState>, mode: "push" | "replace" = "push") => {
      navigate({ ...urlState, ...patch }, mode);
    },
    [navigate, urlState],
  );

  useEffect(() => {
    if (inputValue === urlState.q) {
      return;
    }
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      updateState({ q: inputValue, page: 1 }, "replace");
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [inputValue, updateState, urlState.q]);

  useEffect(() => {
    if (current || failed) {
      return;
    }
    let cancelled = false;
    void fetchExploreProjects(apiQuery).then((result) => {
      if (cancelled) {
        return;
      }
      if (result) {
        setData({ query: apiQuery, result });
      } else {
        setFailedQuery(apiQuery);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [apiQuery, current, failed]);

  const result = current;
  const showSkeleton = pending;

  const searchSignature = useMemo(
    () =>
      JSON.stringify({
        q: urlState.q,
        t: urlState.technologies,
        c: urlState.categories,
        s: urlState.statuses,
        f: urlState.featured,
        a: urlState.approach,
        x: urlState.complexity,
        y: urlState.year,
      }),
    [urlState],
  );
  const lastSearchSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    if (!urlState.q?.trim()) {
      lastSearchSignatureRef.current = null;
      return;
    }
    if (!result || lastSearchSignatureRef.current === searchSignature) {
      return;
    }
    lastSearchSignatureRef.current = searchSignature;
    trackSearchSubmission({
      query: urlState.q,
      resultCount: result.total,
      context: "explore",
    });
  }, [result, searchSignature, urlState.q]);

  const chips = useMemo<Chip[]>(() => {
    const list: Chip[] = [];
    if (urlState.q) {
      list.push({
        id: "q",
        label: `"${urlState.q}"`,
        remove: () => updateState({ q: "", page: 1 }),
      });
    }
    for (const tech of urlState.technologies) {
      list.push({
        id: `tech-${tech}`,
        label: tech,
        remove: () =>
          updateState({
            technologies: urlState.technologies.filter((t) => t !== tech),
            page: 1,
          }),
      });
    }
    for (const category of urlState.categories) {
      list.push({
        id: `cat-${category}`,
        label: projectCategoryLabel(category),
        remove: () =>
          updateState({
            categories: urlState.categories.filter((c) => c !== category),
            page: 1,
          }),
      });
    }
    for (const status of urlState.statuses) {
      list.push({
        id: `status-${status}`,
        label: projectStatusLabel(status),
        remove: () =>
          updateState({
            statuses: urlState.statuses.filter((s) => s !== status),
            page: 1,
          }),
      });
    }
    if (urlState.featured) {
      list.push({
        id: "featured",
        label: "Featured",
        remove: () => updateState({ featured: false, page: 1 }),
      });
    }
    if (urlState.approach) {
      list.push({
        id: "approach",
        label: approachLabel(urlState.approach),
        remove: () => updateState({ approach: "", page: 1 }),
      });
    }
    if (urlState.complexity) {
      list.push({
        id: "complexity",
        label: complexityLabel(urlState.complexity),
        remove: () => updateState({ complexity: "", page: 1 }),
      });
    }
    if (urlState.year) {
      list.push({
        id: "year",
        label: String(urlState.year),
        remove: () => updateState({ year: null, page: 1 }),
      });
    }
    return list;
  }, [urlState, updateState]);

  const filtersActive = hasActiveExploreFilters(urlState);

  const filterPanel = (
    <ExploreFilterPanel
      facets={facets}
      state={urlState}
      onChange={(patch) => updateState(patch)}
    />
  );

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-border bg-surface/70 p-4 sm:p-5">
        <label className="block">
          <span className="mb-2 block font-mono text-xs uppercase tracking-[0.18em] text-muted">
            Search projects
          </span>
          <input
            type="search"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder="Try dashboard, rental, WebRTC, Angular…"
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent"
          />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen((value) => !value)}
            aria-expanded={filtersOpen}
            className="rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent lg:hidden"
          >
            {filtersOpen ? "Hide filters" : "Filters"}
            {filtersActive ? " •" : ""}
          </button>
          <label className="flex items-center gap-2 text-sm text-muted">
            <span className="font-mono text-xs uppercase tracking-[0.18em]">
              Sort
            </span>
            <select
              value={urlState.sort}
              onChange={(event) =>
                updateState({
                  sort: event.target.value as ExploreState["sort"],
                  page: 1,
                })
              }
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent"
            >
              {exploreSortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          {result ? (
            <p className="text-sm text-muted" aria-live="polite">
              <span className="text-foreground">{result.total}</span>{" "}
              {result.total === 1 ? "project" : "projects"}
              {pending ? " · updating…" : ""}
            </p>
          ) : null}
        </div>
      </div>

      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={chip.remove}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs text-foreground transition-colors hover:border-accent"
            >
              {chip.label}
              <span aria-hidden="true">×</span>
              <span className="sr-only">Remove filter</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => navigate(DEFAULT_EXPLORE_STATE)}
            className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Clear all
          </button>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-border bg-surface/70 p-5">
            {filterPanel}
          </div>
        </aside>
        {filtersOpen ? (
          <div className="rounded-2xl border border-border bg-surface/70 p-5 lg:hidden">
            {filterPanel}
          </div>
        ) : null}

        <div className="min-w-0">
          {showSkeleton ? (
            <>
              <p className="sr-only" role="status">
                Loading projects…
              </p>
              <ProjectsGridSkeleton count={6} />
            </>
          ) : failed ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-10 text-center">
              <p className="font-display text-2xl text-foreground">
                Could not load projects.
              </p>
              <p className="mt-2 text-sm text-muted">
                The discovery service did not respond — try again in a moment.
              </p>
              <button
                type="button"
                onClick={() => setFailedQuery(null)}
                className="mt-5 rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
              >
                Retry
              </button>
            </div>
          ) : result && result.items.length > 0 ? (
            <div
              className={`grid gap-4 transition-opacity ${pending ? "opacity-60" : ""}`}
            >
              {result.items.map((project, index) => (
                <TrackProjectClick
                  key={project.id}
                  context="explore"
                  searchQuery={urlState.q}
                >
                  <ProjectListItem
                    project={project}
                    index={(result.page - 1) * result.limit + index + 1}
                    featured={project.isFeatured}
                    highlightQuery={urlState.q}
                  />
                </TrackProjectClick>
              ))}
            </div>
          ) : result ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-10 text-center">
              <p className="font-display text-2xl text-foreground">
                No projects match.
              </p>
              <p className="mt-2 text-sm text-muted">
                Try a broader search or remove some filters.
              </p>
              {filtersActive ? (
                <button
                  type="button"
                  onClick={() => navigate(DEFAULT_EXPLORE_STATE)}
                  className="mt-5 rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  Clear all filters
                </button>
              ) : null}
            </div>
          ) : null}

          {result && result.totalPages > 1 ? (
            <nav
              className="mt-8 flex items-center justify-center gap-3"
              aria-label="Project results pagination"
            >
              <button
                type="button"
                disabled={result.page <= 1}
                onClick={() => updateState({ page: result.page - 1 })}
                className="rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
              >
                Previous
              </button>
              <p className="text-sm text-muted" aria-live="polite">
                Page <span className="text-foreground">{result.page}</span> of{" "}
                <span className="text-foreground">{result.totalPages}</span>
              </p>
              <button
                type="button"
                disabled={result.page >= result.totalPages}
                onClick={() => updateState({ page: result.page + 1 })}
                className="rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}
