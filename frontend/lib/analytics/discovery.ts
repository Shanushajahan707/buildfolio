import { trackEvent } from "./client";
import type { ExploreState } from "@/lib/explore-state";

function diffList(
  before: string[],
  after: string[],
): { added: string[]; removed: string[] } {
  const beforeSet = new Set(before);
  const afterSet = new Set(after);
  return {
    added: after.filter((value) => !beforeSet.has(value)),
    removed: before.filter((value) => !afterSet.has(value)),
  };
}

export function trackExploreStateChange(
  previous: ExploreState,
  next: ExploreState,
): void {
  const technologies = diffList(previous.technologies, next.technologies);
  for (const value of technologies.added) {
    trackEvent({
      eventType: "technology_filter",
      pagePath: "/explore",
      metadata: { value, direction: "selected" },
    });
  }
  for (const value of technologies.removed) {
    trackEvent({
      eventType: "technology_filter",
      pagePath: "/explore",
      metadata: { value, direction: "removed" },
    });
  }

  const categories = diffList(previous.categories, next.categories);
  for (const value of categories.added) {
    trackEvent({
      eventType: "category_filter",
      pagePath: "/explore",
      metadata: { value, direction: "selected" },
    });
  }
  for (const value of categories.removed) {
    trackEvent({
      eventType: "category_filter",
      pagePath: "/explore",
      metadata: { value, direction: "removed" },
    });
  }

  const statuses = diffList(previous.statuses, next.statuses);
  for (const value of statuses.added) {
    trackEvent({
      eventType: "status_filter",
      pagePath: "/explore",
      metadata: { value, direction: "selected" },
    });
  }
  for (const value of statuses.removed) {
    trackEvent({
      eventType: "status_filter",
      pagePath: "/explore",
      metadata: { value, direction: "removed" },
    });
  }

  const singleFilters: Array<{
    filter: string;
    before: string;
    after: string;
  }> = [
    { filter: "featured", before: previous.featured ? "true" : "false", after: next.featured ? "true" : "false" },
    { filter: "approach", before: previous.approach, after: next.approach },
    { filter: "complexity", before: previous.complexity, after: next.complexity },
    { filter: "year", before: previous.year === null ? "" : String(previous.year), after: next.year === null ? "" : String(next.year) },
    { filter: "technologyMatch", before: previous.technologyMatch, after: next.technologyMatch },
  ];
  for (const entry of singleFilters) {
    if (entry.before === entry.after) continue;
    if (entry.after === "" || entry.after === "false" || entry.after === "any") {
      trackEvent({
        eventType: "filter_changed",
        pagePath: "/explore",
        metadata: { filter: entry.filter, value: entry.before, direction: "removed" },
      });
    } else if (entry.before === "" || entry.before === "false" || entry.before === "any") {
      trackEvent({
        eventType: "filter_changed",
        pagePath: "/explore",
        metadata: { filter: entry.filter, value: entry.after, direction: "selected" },
      });
    } else {
      trackEvent({
        eventType: "filter_changed",
        pagePath: "/explore",
        metadata: { filter: entry.filter, value: entry.after, direction: "changed" },
      });
    }
  }

  if (next.sort !== previous.sort) {
    trackEvent({
      eventType: "sort_changed",
      pagePath: "/explore",
      metadata: { value: next.sort },
    });
  }

  const filtersChanged =
    technologies.added.length + technologies.removed.length +
      categories.added.length + categories.removed.length +
      statuses.added.length + statuses.removed.length +
      (next.featured !== previous.featured ? 1 : 0) +
      (next.approach !== previous.approach ? 1 : 0) +
      (next.complexity !== previous.complexity ? 1 : 0) +
      (next.year !== previous.year ? 1 : 0) >
    0;

  const paginationChanged =
    next.page !== previous.page || next.cursor !== previous.cursor;
  if (paginationChanged && !filtersChanged) {
    const movedForward =
      next.page > previous.page || (next.cursor !== null && next.cursor !== previous.cursor);
    trackEvent({
      eventType: "pagination",
      pagePath: "/explore",
      metadata: {
        page: next.page,
        direction: movedForward ? "next" : "previous",
      },
    });
  }
}

export function trackSearchNoResults(input: {
  query: string;
  context?: string;
}): void {
  const query = input.query.trim();
  if (!query) return;
  trackEvent({
    eventType: "search_no_results",
    pagePath: typeof window !== "undefined" ? window.location.pathname + window.location.search : "/explore",
    metadata: {
      query: query.slice(0, 120),
      resultCount: 0,
      hasResults: false,
      ...(input.context ? { context: input.context } : {}),
    },
  });
}

export function trackSearchSuggestionSelected(input: {
  query: string;
  slug: string;
  context?: string;
}): void {
  trackEvent({
    eventType: "search_suggestion_selected",
    projectSlug: input.slug,
    pagePath: typeof window !== "undefined" ? window.location.pathname + window.location.search : "/explore",
    metadata: {
      query: input.query.trim().slice(0, 120),
      ...(input.context ? { context: input.context } : {}),
    },
  });
}

export function trackSearchSubmission(input: {
  query: string;
  resultCount?: number;
  context?: string;
}): void {
  const query = input.query.trim();
  if (!query) return;
  trackEvent({
    eventType: "search_submitted",
    pagePath: typeof window !== "undefined" ? window.location.pathname + window.location.search : "/explore",
    metadata: {
      query: query.slice(0, 120),
      ...(input.resultCount !== undefined
        ? { resultCount: input.resultCount, hasResults: input.resultCount > 0 }
        : {}),
      ...(input.context ? { context: input.context } : {}),
    },
  });
}
