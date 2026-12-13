import type {
  CompareProject,
  ExploreResult,
  ProjectSuggestion,
  PublicProjectSummary,
} from "@/types/project";

const API_PROXY = "/api-proxy";
const PAGE_SIZE = 24;
const REQUEST_TIMEOUT_MS = 8000;

interface ApiSummary {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  shortDescription: string;
  category: PublicProjectSummary["category"];
  status: PublicProjectSummary["status"];
  technologies: PublicProjectSummary["technologies"];
  accentColor: string;
  isFeatured: boolean;
  displayOrder: number;
  publishedAt: string | null;
}

interface ProjectsPageResponse {
  items: ApiSummary[];
  nextCursor: string | null;
}

export interface ClientProjectsPage {
  items: PublicProjectSummary[];
  nextCursor: string | null;
}

export async function fetchPublicProjectsPage(
  cursor: string,
): Promise<ClientProjectsPage | null> {
  try {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), cursor });
    const response = await fetch(`${API_PROXY}/public/projects?${params}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as ProjectsPageResponse;
    return {
      items: data.items.map((item) => ({
        ...item,
        publishedAt: item.publishedAt ?? "",
      })),
      nextCursor: data.nextCursor,
    };
  } catch {
    return null;
  }
}

export async function fetchExploreProjects(
  apiQuery: string,
): Promise<ExploreResult | null> {
  try {
    const response = await fetch(`${API_PROXY}/public/projects/explore?${apiQuery}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as ExploreResult;
    return {
      ...data,
      items: data.items.map((item) => ({
        ...item,
        publishedAt: item.publishedAt ?? "",
      })),
    };
  } catch {
    return null;
  }
}

export async function fetchProjectSuggestions(
  query: string,
): Promise<ProjectSuggestion[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }
  try {
    const params = new URLSearchParams({ q: trimmed, limit: "8" });
    const response = await fetch(
      `${API_PROXY}/public/projects/suggest?${params.toString()}`,
      { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    );
    if (!response.ok) {
      return [];
    }
    const data = (await response.json()) as { items?: ProjectSuggestion[] };
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function fetchCompareProjects(
  slugs: string[],
): Promise<CompareProject[] | null> {
  if (slugs.length < 2) {
    return [];
  }
  try {
    const params = new URLSearchParams({ slugs: slugs.join(",") });
    const response = await fetch(
      `${API_PROXY}/public/projects/compare?${params.toString()}`,
      { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    );
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as { items: CompareProject[] };
    return data.items.map((item) => ({
      ...item,
      publishedAt: item.publishedAt ?? "",
    }));
  } catch {
    return null;
  }
}

export async function fetchProjectOptions(
  query = "",
): Promise<PublicProjectSummary[]> {
  try {
    const params = new URLSearchParams({
      limit: "48",
      sort: "title-asc",
    });
    if (query.trim()) {
      params.set("q", query.trim());
    }
    const response = await fetch(
      `${API_PROXY}/public/projects/explore?${params.toString()}`,
      { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    );
    if (!response.ok) {
      return [];
    }
    const data = (await response.json()) as ExploreResult;
    return data.items.map((item) => ({
      ...item,
      publishedAt: item.publishedAt ?? "",
    }));
  } catch {
    return [];
  }
}
