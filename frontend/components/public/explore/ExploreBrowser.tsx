"use client";

import { usePathname, useSearchParams } from "next/navigation";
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
import {
  trackExploreStateChange,
  trackSearchNoResults,
  trackSearchSubmission,
  trackSearchSuggestionSelected,
} from "@/lib/analytics/discovery";
import {
  fetchExploreProjects,
  fetchProjectSuggestions,
} from "@/lib/public-api-client";
import {
  DEFAULT_EXPLORE_STATE,
  exploreStateToApiQuery,
  exploreStateToQueryString,
  hasActiveExploreFilters,
  parseExploreState,
  type ExploreState,
} from "@/lib/explore-state";
import type {
  DiscoveryFacets,
  ExploreResult,
  ProjectSuggestion,
  PublicProjectSummary,
} from "@/types/project";
import { ExploreFilterPanel } from "./ExploreFilterPanel";
import {
  approachLabel,
  complexityLabel,
  exploreSortOptions,
  projectCategoryLabel,
  projectStatusLabel,
} from "./labels";

const SEARCH_DEBOUNCE_MS = 350;
const SUGGEST_DEBOUNCE_MS = 250;
const SUGGEST_MIN_LENGTH = 2;

const FILTER_PATCH_KEYS = new Set([
  "q",
  "technologies",
  "technologyMatch",
  "categories",
  "statuses",
  "featured",
  "approach",
  "complexity",
  "year",
  "sort",
]);

interface Chip {
  id: string;
  label: string;
  remove: () => void;
}

interface ChainEntry {
  key: string;
  items: PublicProjectSummary[];
  nextCursor: string | null;
}

interface ExploreData {
  base: string;
  total: number;
  limit: number;
  chain: ChainEntry[];
}

function dedupeItems(items: PublicProjectSummary[]): PublicProjectSummary[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function currentPageKey(state: ExploreState): string {
  if (state.cursor) return state.cursor;
  return state.page > 1 ? `page:${state.page}` : "";
}

export function ExploreBrowser({
  initialResult,
  facets,
}: {
  initialResult: ExploreResult | null;
  facets: DiscoveryFacets | null;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlState = useMemo(
    () => parseExploreState(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );

  const [inputValue, setInputValue] = useState(urlState.q);
  const [prevQuery, setPrevQuery] = useState(urlState.q);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [data, setData] = useState<ExploreData | null>(() => {
    if (!initialResult) return null;
    const base = exploreStateToApiQuery({
      ...urlState,
      cursor: null,
      page: 1,
    }).toString();
    return {
      base,
      total: initialResult.total,
      limit: initialResult.limit,
      chain: [
        {
          key: currentPageKey(urlState),
          items: initialResult.items,
          nextCursor: initialResult.nextCursor ?? null,
        },
      ],
    };
  });
  const [failedQuery, setFailedQuery] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [suggestions, setSuggestions] = useState<ProjectSuggestion[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const suggestDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apiQuery = useMemo(
    () => exploreStateToApiQuery(urlState).toString(),
    [urlState],
  );
  const baseQuery = useMemo(
    () =>
      exploreStateToApiQuery({ ...urlState, cursor: null, page: 1 }).toString(),
    [urlState],
  );
  const pageKey = currentPageKey(urlState);

  if (prevQuery !== urlState.q) {
    setPrevQuery(urlState.q);
    setInputValue(urlState.q);
  }

  const current = data && data.base === baseQuery ? data : null;
  const entryIndex = current
    ? current.chain.findIndex((entry) => entry.key === pageKey)
    : -1;
  const visibleItems = useMemo(
    () =>
      current && entryIndex >= 0
        ? dedupeItems(
            current.chain
              .slice(0, entryIndex + 1)
              .flatMap((entry) => entry.items),
          )
        : [],
    [current, entryIndex],
  );
  const currentEntry =
    current && entryIndex >= 0 ? current.chain[entryIndex] : null;
  const nextCursor = currentEntry?.nextCursor ?? null;
  const total = current?.total ?? 0;
  const failed = failedQuery === apiQuery;
  const pending = entryIndex < 0 && !failed;
  const appending = pending && visibleItems.length > 0;

  const navigate = useCallback(
    (state: ExploreState, mode: "push" | "replace" = "push") => {
      trackExploreStateChange(urlState, state);
      const query = exploreStateToQueryString(state);
      const href = `${pathname}${query}`;
      // Shallow routing: update the URL via the History API so Next.js syncs
      // useSearchParams without re-rendering the server component — no
      // Suspense fallback flash or full explorer remount on every filter.
      if (mode === "replace") {
        window.history.replaceState(null, "", href);
      } else {
        window.history.pushState(null, "", href);
      }
    },
    [pathname, urlState],
  );

  const updateState = useCallback(
    (patch: Partial<ExploreState>, mode: "push" | "replace" = "push") => {
      const touchesFilters = Object.keys(patch).some((key) =>
        FILTER_PATCH_KEYS.has(key),
      );
      navigate(
        {
          ...urlState,
          ...patch,
          ...(touchesFilters ? { page: 1, cursor: null } : {}),
        },
        mode,
      );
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
      updateState({ q: inputValue }, "replace");
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [inputValue, updateState, urlState.q]);

  useEffect(() => {
    if (suggestDebounceRef.current) {
      clearTimeout(suggestDebounceRef.current);
    }
    const trimmed = inputValue.trim();
    if (trimmed.length < SUGGEST_MIN_LENGTH) {
      return;
    }
    let cancelled = false;
    suggestDebounceRef.current = setTimeout(() => {
      void fetchProjectSuggestions(trimmed).then((items) => {
        if (cancelled) return;
        setSuggestions(items);
        setActiveSuggestion(-1);
      });
    }, SUGGEST_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      if (suggestDebounceRef.current) {
        clearTimeout(suggestDebounceRef.current);
      }
    };
  }, [inputValue]);

  useEffect(() => {
    if (entryIndex >= 0 || failed) {
      return;
    }
    let cancelled = false;
    void fetchExploreProjects(apiQuery).then((result) => {
      if (cancelled) {
        return;
      }
      if (result) {
        setData((previous) => {
          const base =
            previous && previous.base === baseQuery
              ? previous
              : { base: baseQuery, total: result.total, limit: result.limit, chain: [] };
          const entry: ChainEntry = {
            key: pageKey,
            items: result.items,
            nextCursor: result.nextCursor ?? null,
          };
          const existing = base.chain.findIndex((item) => item.key === pageKey);
          const chain =
            existing >= 0
              ? [...base.chain.slice(0, existing), entry, ...base.chain.slice(existing + 1)]
              : [...base.chain, entry];
          return { ...base, total: result.total, limit: result.limit, chain };
        });
      } else {
        setFailedQuery(apiQuery);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [apiQuery, baseQuery, entryIndex, failed, pageKey]);

  const result = current;
  const showSkeleton = pending && visibleItems.length === 0;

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
  const lastNoResultsRef = useRef<string | null>(null);

  useEffect(() => {
    if (!urlState.q?.trim()) {
      lastSearchSignatureRef.current = null;
      lastNoResultsRef.current = null;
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
    if (result.total === 0 && lastNoResultsRef.current !== searchSignature) {
      lastNoResultsRef.current = searchSignature;
      trackSearchNoResults({ query: urlState.q, context: "explore" });
    }
  }, [result, searchSignature, urlState.q]);

  const chips = useMemo<Chip[]>(() => {
    const list: Chip[] = [];
    if (urlState.q) {
      list.push({
        id: "q",
        label: `"${urlState.q}"`,
        remove: () => updateState({ q: "" }),
      });
    }
    for (const tech of urlState.technologies) {
      list.push({
        id: `tech-${tech}`,
        label: tech,
        remove: () =>
          updateState({
            technologies: urlState.technologies.filter((t) => t !== tech),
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
          }),
      });
    }
    if (urlState.featured) {
      list.push({
        id: "featured",
        label: "Featured",
        remove: () => updateState({ featured: false }),
      });
    }
    if (urlState.approach) {
      list.push({
        id: "approach",
        label: approachLabel(urlState.approach),
        remove: () => updateState({ approach: "" }),
      });
    }
    if (urlState.complexity) {
      list.push({
        id: "complexity",
        label: complexityLabel(urlState.complexity),
        remove: () => updateState({ complexity: "" }),
      });
    }
    if (urlState.year) {
      list.push({
        id: "year",
        label: String(urlState.year),
        remove: () => updateState({ year: null }),
      });
    }
    return list;
  }, [urlState, updateState]);

  const filtersActive = hasActiveExploreFilters(urlState);
  const visibleSuggestions =
    inputValue.trim().length >= SUGGEST_MIN_LENGTH ? suggestions : [];
  const showSuggestions = suggestOpen && visibleSuggestions.length > 0;

  function selectSuggestion(suggestion: ProjectSuggestion) {
    trackSearchSuggestionSelected({
      query: inputValue,
      slug: suggestion.slug,
      context: "explore",
    });
    setInputValue(suggestion.title);
    setSuggestOpen(false);
    setActiveSuggestion(-1);
    updateState({ q: suggestion.title });
  }

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestions) {
      if (event.key === "Escape") setSuggestOpen(false);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestion((index) =>
        index < visibleSuggestions.length - 1 ? index + 1 : 0,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestion((index) =>
        index <= 0 ? visibleSuggestions.length - 1 : index - 1,
      );
    } else if (event.key === "Enter" && activeSuggestion >= 0) {
      event.preventDefault();
      const suggestion = visibleSuggestions[activeSuggestion];
      if (suggestion) selectSuggestion(suggestion);
    } else if (event.key === "Escape") {
      setSuggestOpen(false);
      setActiveSuggestion(-1);
    }
  }

  const sortOptions =
    urlState.q || urlState.sort === "relevance"
      ? exploreSortOptions
      : exploreSortOptions.filter((option) => option.value !== "relevance");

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
        <div className="relative">
          <label className="block">
            <span className="mb-2 block font-mono text-xs uppercase tracking-[0.18em] text-muted">
              Search projects
            </span>
            <input
              type="search"
              value={inputValue}
              onChange={(event) => {
                setInputValue(event.target.value);
                setSuggestOpen(true);
              }}
              onFocus={() => setSuggestOpen(true)}
              onBlur={() => {
                // Delay so suggestion clicks register before the list closes.
                setTimeout(() => setSuggestOpen(false), 150);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Try dashboard, rental, WebRTC, Angular…"
              role="combobox"
              aria-expanded={showSuggestions}
              aria-controls="project-search-suggestions"
              aria-autocomplete="list"
              aria-activedescendant={
                activeSuggestion >= 0
                  ? `project-suggestion-${activeSuggestion}`
                  : undefined
              }
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent"
            />
          </label>
          {showSuggestions ? (
            <ul
              id="project-search-suggestions"
              role="listbox"
              aria-label="Project suggestions"
              className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-border bg-surface shadow-xl"
            >
              {visibleSuggestions.map((suggestion, index) => (
                <li key={suggestion.slug} role="presentation">
                  <button
                    type="button"
                    id={`project-suggestion-${index}`}
                    role="option"
                    aria-selected={index === activeSuggestion}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectSuggestion(suggestion)}
                    onMouseEnter={() => setActiveSuggestion(index)}
                    className={`flex w-full flex-col px-4 py-2.5 text-left transition-colors ${
                      index === activeSuggestion
                        ? "bg-accent/10"
                        : "hover:bg-raised/60"
                    }`}
                  >
                    <span className="text-sm text-foreground">
                      {suggestion.title}
                    </span>
                    {suggestion.tagline ? (
                      <span className="truncate text-xs text-muted">
                        {suggestion.tagline}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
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
                })
              }
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          {result ? (
            <p className="text-sm text-muted" aria-live="polite">
              <span className="text-foreground">{total}</span>{" "}
              {total === 1 ? "project" : "projects"}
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
          ) : failed && visibleItems.length === 0 ? (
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
          ) : visibleItems.length > 0 ? (
            <>
              <div
                className={`grid gap-4 transition-opacity ${appending ? "opacity-60" : ""}`}
              >
                {visibleItems.map((project, index) => (
                  <TrackProjectClick
                    key={project.id}
                    context="explore"
                    searchQuery={urlState.q}
                  >
                    <ProjectListItem
                      project={project}
                      index={index + 1}
                      featured={project.isFeatured}
                      highlightQuery={urlState.q}
                    />
                  </TrackProjectClick>
                ))}
              </div>
              {appending ? (
                <div className="mt-6" aria-hidden="true">
                  <ProjectsGridSkeleton count={2} />
                </div>
              ) : null}
              {failed ? (
                <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface/50 p-6 text-center">
                  <p className="text-sm text-muted">
                    Could not load more projects —{" "}
                    <button
                      type="button"
                      onClick={() => setFailedQuery(null)}
                      className="text-foreground underline-offset-2 hover:text-accent hover:underline"
                    >
                      try again
                    </button>
                    .
                  </p>
                </div>
              ) : null}
            </>
          ) : result && visibleItems.length === 0 && !pending ? (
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

          {nextCursor && !failed ? (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() =>
                  updateState({ cursor: nextCursor, page: 1 }, "push")
                }
                disabled={pending}
                className="rounded-full border border-border px-6 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
              >
                {pending ? "Loading…" : "Load more projects"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
