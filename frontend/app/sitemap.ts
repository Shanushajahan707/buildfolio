import type { MetadataRoute } from "next";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://shanubuildfolio.vercel.app";
const REQUEST_TIMEOUT_MS = 8000;
const MAX_PAGES = 20;

interface ProjectSummary {
  slug: string;
  publishedAt: string | null;
}

interface ProjectsPage {
  items: ProjectSummary[];
  nextCursor: string | null;
}

interface TechnologyFacet {
  name: string;
  count: number;
}

async function fetchTechnologyNames(): Promise<string[]> {
  try {
    const response = await fetch(`${API_URL}/api/public/projects/technologies`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      next: { revalidate: 300 },
    });
    if (!response.ok) {
      return [];
    }
    const data = (await response.json()) as { items: TechnologyFacet[] };
    return data.items.map((item) => item.name);
  } catch {
    return [];
  }
}

async function fetchProjectSlugs(): Promise<ProjectSummary[]> {
  const projects: ProjectSummary[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const params = new URLSearchParams({ limit: "50" });
    if (cursor) {
      params.set("cursor", cursor);
    }
    const response = await fetch(`${API_URL}/api/public/projects?${params}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      next: { revalidate: 300 },
    });
    if (!response.ok) {
      break;
    }
    const data = (await response.json()) as ProjectsPage;
    projects.push(...data.items);
    cursor = data.nextCursor;
    if (!cursor) {
      break;
    }
  }

  return projects;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/projects`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/explore`, changeFrequency: "weekly", priority: 0.8 },
  ];

  try {
    const [projects, technologies] = await Promise.all([
      fetchProjectSlugs(),
      fetchTechnologyNames(),
    ]);
    const projectRoutes: MetadataRoute.Sitemap = projects.map((project) => ({
      url: `${SITE_URL}/projects/${project.slug}`,
      lastModified: project.publishedAt ?? undefined,
      changeFrequency: "monthly",
      priority: 0.6,
    }));
    const technologyRoutes: MetadataRoute.Sitemap = technologies.map((name) => ({
      url: `${SITE_URL}/explore/technology/${encodeURIComponent(name)}`,
      changeFrequency: "weekly",
      priority: 0.5,
    }));
    return [...staticRoutes, ...projectRoutes, ...technologyRoutes];
  } catch {
    return staticRoutes;
  }
}
