import {
  EXPLORE_SORTS,
  PROJECT_APPROACHES,
  PROJECT_CATEGORY_VALUES,
  PROJECT_COMPLEXITIES,
  PROJECT_STATUS_VALUES,
  type ExploreSort,
  type ProjectApproach,
  type ProjectCategory,
  type ProjectComplexity,
  type ProjectStatus,
  type TechnologyMatchMode,
} from "@/types/project";

export const EXPLORE_PAGE_SIZE = 12;

export interface ExploreState {
  q: string;
  technologies: string[];
  technologyMatch: TechnologyMatchMode;
  categories: ProjectCategory[];
  statuses: ProjectStatus[];
  featured: boolean;
  approach: ProjectApproach | "";
  complexity: ProjectComplexity | "";
  year: number | null;
  sort: ExploreSort;
  page: number;
  cursor: string | null;
}

export const DEFAULT_EXPLORE_STATE: ExploreState = {
  q: "",
  technologies: [],
  technologyMatch: "any",
  categories: [],
  statuses: [],
  featured: false,
  approach: "",
  complexity: "",
  year: null,
  sort: "latest",
  page: 1,
  cursor: null,
};

const CURSOR_PATTERN = /^[A-Za-z0-9_-]{1,1024}$/;

interface SearchParamsLike {
  get(key: string): string | null;
}

function first(value: string | null): string | null {
  return value && value.trim().length > 0 ? value.trim() : null;
}

function csv(value: string | null): string[] {
  if (!value) return [];
  return [
    ...new Set(
      value
        .split(",")
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0),
    ),
  ].slice(0, 20);
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | null {
  return value && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : null;
}

export function parseExploreState(params: SearchParamsLike): ExploreState {
  const state: ExploreState = { ...DEFAULT_EXPLORE_STATE };

  state.q = first(params.get("q"))?.slice(0, 120) ?? "";
  state.technologies = csv(params.get("technology"))
    .map((entry) => entry.slice(0, 100))
    .filter((entry) => entry.length > 0);
  state.technologyMatch =
    oneOf(params.get("techMatch"), ["any", "all"] as const) ?? "any";
  state.categories = csv(params.get("category"))
    .map((entry) => oneOf(entry, PROJECT_CATEGORY_VALUES))
    .filter((entry): entry is ProjectCategory => entry !== null);
  state.statuses = csv(params.get("status"))
    .map((entry) => oneOf(entry, PROJECT_STATUS_VALUES))
    .filter((entry): entry is ProjectStatus => entry !== null);
  state.featured = params.get("featured") === "true";
  state.approach = oneOf(params.get("approach"), PROJECT_APPROACHES) ?? "";
  state.complexity = oneOf(params.get("complexity"), PROJECT_COMPLEXITIES) ?? "";

  const year = Number.parseInt(params.get("year") ?? "", 10);
  state.year = Number.isInteger(year) && year >= 1990 && year <= 2100 ? year : null;

  state.sort = oneOf(params.get("sort"), EXPLORE_SORTS) ?? "latest";
  const page = Number.parseInt(params.get("page") ?? "", 10);
  state.page = Number.isInteger(page) && page >= 1 ? Math.min(page, 10000) : 1;
  const cursor = params.get("cursor");
  state.cursor = cursor && CURSOR_PATTERN.test(cursor) ? cursor : null;

  return state;
}

export function exploreStateToQueryString(state: ExploreState): string {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.technologies.length > 0) {
    params.set("technology", state.technologies.join(","));
  }
  if (state.technologyMatch === "all" && state.technologies.length > 0) {
    params.set("techMatch", "all");
  }
  if (state.categories.length > 0) {
    params.set("category", state.categories.join(","));
  }
  if (state.statuses.length > 0) {
    params.set("status", state.statuses.join(","));
  }
  if (state.featured) params.set("featured", "true");
  if (state.approach) params.set("approach", state.approach);
  if (state.complexity) params.set("complexity", state.complexity);
  if (state.year) params.set("year", String(state.year));
  if (state.sort !== "latest") params.set("sort", state.sort);
  if (state.cursor) {
    params.set("cursor", state.cursor);
  } else if (state.page > 1) {
    params.set("page", String(state.page));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function exploreStateToApiQuery(state: ExploreState): URLSearchParams {
  const params = new URLSearchParams();
  params.set("limit", String(EXPLORE_PAGE_SIZE));
  if (state.cursor) {
    params.set("cursor", state.cursor);
  } else {
    params.set("page", String(state.page));
  }
  params.set("sort", state.sort);
  if (state.q) params.set("q", state.q);
  if (state.technologies.length > 0) {
    params.set("technology", state.technologies.join(","));
    params.set("technologyMatch", state.technologyMatch);
  }
  if (state.categories.length > 0) {
    params.set("category", state.categories.join(","));
  }
  if (state.statuses.length > 0) {
    params.set("status", state.statuses.join(","));
  }
  if (state.featured) params.set("featured", "true");
  if (state.approach) params.set("approach", state.approach);
  if (state.complexity) params.set("complexity", state.complexity);
  if (state.year) params.set("year", String(state.year));
  return params;
}

export function hasActiveExploreFilters(state: ExploreState): boolean {
  return (
    state.q.length > 0 ||
    state.technologies.length > 0 ||
    state.categories.length > 0 ||
    state.statuses.length > 0 ||
    state.featured ||
    state.approach !== "" ||
    state.complexity !== "" ||
    state.year !== null
  );
}

export function exploreStatesEqual(a: ExploreState, b: ExploreState): boolean {
  return exploreStateToQueryString(a) === exploreStateToQueryString(b);
}
