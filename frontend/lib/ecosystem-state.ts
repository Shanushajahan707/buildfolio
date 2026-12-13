import {
  PROJECT_APPROACHES,
  PROJECT_CATEGORY_VALUES,
  PROJECT_COMPLEXITIES,
  type ProjectApproach,
  type ProjectCategory,
  type ProjectComplexity,
} from "@/types/project";
import {
  ECOSYSTEM_RELATIONSHIP_TYPES,
  type EcosystemFilters,
  type EcosystemRelationshipType,
} from "@/types/ecosystem";

export interface EcosystemState {
  category: ProjectCategory | "";
  technology: string;
  approach: ProjectApproach | "";
  complexity: ProjectComplexity | "";
  relationship: EcosystemRelationshipType | "";
  /** Currently selected project slug (drives the details panel). */
  project: string;
}

export const DEFAULT_ECOSYSTEM_STATE: EcosystemState = {
  category: "",
  technology: "",
  approach: "",
  complexity: "",
  relationship: "",
  project: "",
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface SearchParamsLike {
  get(key: string): string | null;
}

function first(value: string | null): string | null {
  return value && value.trim().length > 0 ? value.trim() : null;
}

function oneOf<T extends string>(
  value: string | null,
  allowed: readonly T[],
): T | "" {
  return value && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : "";
}

export function parseEcosystemState(
  params: SearchParamsLike,
): EcosystemState {
  const project = first(params.get("project")) ?? "";
  return {
    category: oneOf(params.get("category"), PROJECT_CATEGORY_VALUES),
    technology: first(params.get("technology"))?.slice(0, 100) ?? "",
    approach: oneOf(params.get("approach"), PROJECT_APPROACHES),
    complexity: oneOf(params.get("complexity"), PROJECT_COMPLEXITIES),
    relationship: oneOf(
      params.get("relationship"),
      ECOSYSTEM_RELATIONSHIP_TYPES,
    ),
    project:
      project.length <= 120 && SLUG_PATTERN.test(project) ? project : "",
  };
}

export function ecosystemStateToQueryString(state: EcosystemState): string {
  const params = new URLSearchParams();
  if (state.category) params.set("category", state.category);
  if (state.technology) params.set("technology", state.technology);
  if (state.approach) params.set("approach", state.approach);
  if (state.complexity) params.set("complexity", state.complexity);
  if (state.relationship) params.set("relationship", state.relationship);
  if (state.project) params.set("project", state.project);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function ecosystemStateToApiQuery(state: EcosystemState): string {
  const params = new URLSearchParams();
  if (state.category) params.set("category", state.category);
  if (state.technology) params.set("technology", state.technology);
  if (state.approach) params.set("approach", state.approach);
  if (state.complexity) params.set("complexity", state.complexity);
  if (state.relationship) params.set("relationship", state.relationship);
  return params.toString();
}

export function ecosystemStateToFilters(
  state: EcosystemState,
): EcosystemFilters {
  const filters: EcosystemFilters = {};
  if (state.category) filters.category = state.category;
  if (state.technology) filters.technology = state.technology;
  if (state.approach) filters.approach = state.approach;
  if (state.complexity) filters.complexity = state.complexity;
  if (state.relationship) filters.relationship = state.relationship;
  return filters;
}

export function hasActiveEcosystemFilters(state: EcosystemState): boolean {
  return (
    state.category !== "" ||
    state.technology !== "" ||
    state.approach !== "" ||
    state.complexity !== "" ||
    state.relationship !== ""
  );
}
