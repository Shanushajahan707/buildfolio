import { cacheLife } from "next/cache";
import type {
  PublicProject,
  PublicProjectSummary,
  PublicTheme,
} from "@/types/project";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const PUBLIC_BASE = `${API_URL}/api/public`;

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
  try {
    const response = await fetch(`${PUBLIC_BASE}${path}`, {
      next: { revalidate: 60 },
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function normalizeSummary(project: ApiSummary): PublicProjectSummary {
  return { ...project, publishedAt: project.publishedAt ?? "" };
}

export async function getPublicProjects(): Promise<PublicProjectSummary[]> {
  "use cache";
  cacheLife("minutes");

  const data = await apiGet<PublicProjectListResponse>("/projects?limit=100");
  return (data?.items ?? [])
    .map(normalizeSummary)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function getFeaturedProjects(
  limit = 4,
): Promise<PublicProjectSummary[]> {
  "use cache";
  cacheLife("minutes");

  const projects = await getPublicProjects();
  return projects.filter((project) => project.isFeatured).slice(0, limit);
}

export async function getProjectBySlug(
  slug: string,
): Promise<PublicProject | null> {
  "use cache";
  cacheLife("minutes");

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
  cacheLife("minutes");

  return apiGet<PublicTheme>("/themes/active");
}
