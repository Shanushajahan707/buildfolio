import { cacheLife } from "next/cache";

const PUBLIC_CACHE_LIFE: { stale: number; revalidate: number; expire: number } =
  process.env.NODE_ENV === "production"
    ? { stale: 300, revalidate: 60, expire: 3600 }
    : { stale: 15, revalidate: 15, expire: 60 };
import type {
  CompareProject,
  DiscoveryFacets,
  ExploreResult,
  PublicProject,
  PublicProjectSummary,
  PublicProjectTechnologyCount,
  PublicTheme,
  RelatedProject,
  TechnologyDetail,
} from "@/types/project";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const PUBLIC_BASE = `${API_URL}/api/public`;
const REQUEST_TIMEOUT_MS = 8000;
const MAX_ATTEMPTS = 2;

type ApiSummary = Omit<PublicProjectSummary, "publishedAt"> & {
  publishedAt: string | null;
};

type ApiDetail = Omit<PublicProject, "publishedAt"> & {
  publishedAt: string | null;
};

interface PublicProjectListResponse {
  items: ApiSummary[];
  nextCursor: string | null;
}

async function apiGet<T>(path: string): Promise<T | null> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(`${PUBLIC_BASE}${path}`, {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.ok) {
        return (await response.json()) as T;
      }
      if (response.status < 500) {
        return null;
      }
    } catch {
      // Network error or timeout — retry once below.
    }
    if (attempt < MAX_ATTEMPTS - 1) {
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
  return null;
}

function normalizeSummary(project: ApiSummary): PublicProjectSummary {
  return { ...project, publishedAt: project.publishedAt ?? "" };
}

export interface PublicProjectsPage {
  items: PublicProjectSummary[];
  nextCursor: string | null;
}

export async function getPublicProjectsPage(
  cursor?: string,
): Promise<PublicProjectsPage> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  const params = new URLSearchParams({ limit: "24" });
  if (cursor) {
    params.set("cursor", cursor);
  }
  const data = await apiGet<PublicProjectListResponse>(
    `/projects?${params.toString()}`,
  );
  if (!data) {
    return { items: [], nextCursor: null };
  }
  return {
    items: data.items.map(normalizeSummary),
    nextCursor: data.nextCursor,
  };
}

export async function getFeaturedProjects(
  limit = 4,
): Promise<PublicProjectSummary[]> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  const data = await apiGet<PublicProjectListResponse>(
    `/projects/featured?limit=${limit}`,
  );
  if (!data) {
    return [];
  }
  return data.items.map(normalizeSummary);
}

export async function getProjectBySlug(
  slug: string,
): Promise<PublicProject | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  const project = await apiGet<ApiDetail>(
    `/projects/${encodeURIComponent(slug)}`,
  );
  if (!project) {
    return null;
  }
  const { publishedAt, ...rest } = project;
  return { ...rest, publishedAt: publishedAt ?? "" };
}

export async function getActiveTheme(): Promise<PublicTheme | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  return apiGet<PublicTheme>("/themes/active");
}

export async function getExploreProjects(
  apiQuery: string,
): Promise<ExploreResult | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  return apiGet<ExploreResult>(`/projects/explore?${apiQuery}`);
}

export async function getDiscoveryFacets(): Promise<DiscoveryFacets | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  return apiGet<DiscoveryFacets>("/projects/filters");
}

export async function getPublicTechnologies(): Promise<
  PublicProjectTechnologyCount[]
> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  const data = await apiGet<{ items: PublicProjectTechnologyCount[] }>(
    "/projects/technologies",
  );
  return data?.items ?? [];
}

export async function getTechnologyDetail(
  name: string,
  page = 1,
): Promise<TechnologyDetail | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  const params = new URLSearchParams({ page: String(page), limit: "12" });
  return apiGet<TechnologyDetail>(
    `/projects/technology/${encodeURIComponent(name)}?${params.toString()}`,
  );
}

export async function getRelatedProjects(
  slug: string,
  limit = 6,
): Promise<RelatedProject[] | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  const data = await apiGet<{ items: RelatedProject[] }>(
    `/projects/${encodeURIComponent(slug)}/related?limit=${limit}`,
  );
  return data?.items ?? null;
}

export async function getCompareProjects(
  slugs: string[],
): Promise<CompareProject[] | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  if (slugs.length < 2) {
    return null;
  }
  const params = new URLSearchParams({ slugs: slugs.join(",") });
  const data = await apiGet<{ items: CompareProject[] }>(
    `/projects/compare?${params.toString()}`,
  );
  return data?.items ?? null;
}
