import type { MetadataRoute } from "next";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://shanubuildfolio.vercel.app";
const REQUEST_TIMEOUT_MS = 8000;
const MAX_PAGES = 20;
// Well under Google's 50k URL / 50MB sitemap limits; splitting only kicks in
// if the archive grows substantially.
const SITEMAP_URL_LIMIT = 5000;

interface ProjectSummary {
  slug: string;
  publishedAt: string | null;
  updatedAt?: string | null;
}

interface ProjectsPage {
  items: ProjectSummary[];
  nextCursor: string | null;
}

interface TechnologyFacet {
  name: string;
  count: number;
}

interface DocsNavPage {
  slug: string;
  visibility: string;
}

interface DocsNavGroup {
  pages: DocsNavPage[];
}

interface DocsIndex {
  visibility: string;
  groups: DocsNavGroup[];
}

interface ArchitectureIndex {
  overview: { visibility: string };
  diagrams: { slug: string; visibility: string }[];
}

interface ProjectStatusIndex {
  monitored: boolean;
  resources: unknown[];
}

interface ToursIndex {
  tours: { slug: string; stepCount: number }[];
}

interface PlaygroundsIndex {
  playgrounds: { slug: string; moduleCount: number }[];
}

interface LearningPathsIndex {
  items: { slug: string; publishedAt: string | null }[];
}

interface SitemapEntry {
  url: string;
  lastModified?: string;
  changeFrequency: "hourly" | "weekly" | "monthly";
  priority: number;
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

const MAX_DOCS_PAGES = 500;

async function fetchDocsIndex(slug: string): Promise<DocsIndex | null> {
  try {
    const response = await fetch(
      `${API_URL}/api/public/projects/${encodeURIComponent(slug)}/docs`,
      {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        next: { revalidate: 300 },
      },
    );
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as DocsIndex;
  } catch {
    return null;
  }
}

async function fetchArchitectureIndex(slug: string): Promise<ArchitectureIndex | null> {
  try {
    const response = await fetch(
      `${API_URL}/api/public/projects/${encodeURIComponent(slug)}/architecture`,
      {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        next: { revalidate: 300 },
      },
    );
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as ArchitectureIndex;
  } catch {
    return null;
  }
}

async function fetchProjectStatus(slug: string): Promise<ProjectStatusIndex | null> {
  try {
    const response = await fetch(
      `${API_URL}/api/public/projects/${encodeURIComponent(slug)}/status`,
      {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        next: { revalidate: 300 },
      },
    );
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as ProjectStatusIndex;
  } catch {
    return null;
  }
}

async function fetchProjectTours(slug: string): Promise<ToursIndex | null> {
  try {
    const response = await fetch(
      `${API_URL}/api/public/projects/${encodeURIComponent(slug)}/tours`,
      {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        next: { revalidate: 300 },
      },
    );
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as ToursIndex;
  } catch {
    return null;
  }
}

async function fetchProjectPlaygrounds(slug: string): Promise<PlaygroundsIndex | null> {
  try {
    const response = await fetch(
      `${API_URL}/api/public/projects/${encodeURIComponent(slug)}/playgrounds`,
      {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        next: { revalidate: 300 },
      },
    );
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as PlaygroundsIndex;
  } catch {
    return null;
  }
}

async function fetchLearningPaths(): Promise<LearningPathsIndex | null> {
  try {
    const response = await fetch(
      `${API_URL}/api/public/learning-paths?limit=100`,
      {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        next: { revalidate: 300 },
      },
    );
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as LearningPathsIndex;
  } catch {
    return null;
  }
}

async function fetchProjects(): Promise<ProjectSummary[]> {
  const projects: ProjectSummary[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const params = new URLSearchParams({ limit: "50" });
    if (cursor) {
      params.set("cursor", cursor);
    }
    try {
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
    } catch {
      break;
    }
  }

  return projects;
}

const STATIC_ENTRIES: SitemapEntry[] = [
  { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
  { url: `${SITE_URL}/projects`, changeFrequency: "weekly", priority: 0.8 },
  { url: `${SITE_URL}/explore`, changeFrequency: "weekly", priority: 0.8 },
  { url: `${SITE_URL}/ecosystem`, changeFrequency: "weekly", priority: 0.7 },
  { url: `${SITE_URL}/discover`, changeFrequency: "weekly", priority: 0.7 },
  { url: `${SITE_URL}/status`, changeFrequency: "hourly", priority: 0.5 },
  { url: `${SITE_URL}/learning-paths`, changeFrequency: "weekly", priority: 0.7 },
];

/**
 * Collect every indexable public URL. The public API only returns published +
 * public projects, so drafts, unlisted, private, admin, and compare pages can
 * never leak into the sitemap. URLs are deduplicated by canonical location.
 */
async function collectEntries(): Promise<SitemapEntry[]> {
  const seen = new Set<string>();
  const entries: SitemapEntry[] = [];
  const push = (entry: SitemapEntry) => {
    if (seen.has(entry.url)) return;
    seen.add(entry.url);
    entries.push(entry);
  };

  for (const entry of STATIC_ENTRIES) push(entry);

  try {
    const [projects, technologies] = await Promise.all([
      fetchProjects(),
      fetchTechnologyNames(),
    ]);
    for (const project of projects) {
      push({
        url: `${SITE_URL}/projects/${project.slug}`,
        lastModified: project.updatedAt ?? project.publishedAt ?? undefined,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
    // Documentation URLs are only emitted for indexable (public) docs on
    // published + public projects — the public docs API never exposes
    // drafts, private pages, or disabled documentation.
    let docsPagesAdded = 0;
    const docsResults = await Promise.all(
      projects.map((project) => fetchDocsIndex(project.slug)),
    );
    for (const [index, docs] of docsResults.entries()) {
      if (!docs || docs.visibility !== "public" || docsPagesAdded >= MAX_DOCS_PAGES) {
        continue;
      }
      const project = projects[index];
      if (!project) continue;
      const pages = docs.groups.flatMap((group) => group.pages);
      const publicPages = pages.filter((page) => page.visibility === "public");
      if (publicPages.length === 0) continue;
      push({
        url: `${SITE_URL}/projects/${project.slug}/docs`,
        lastModified: project.updatedAt ?? project.publishedAt ?? undefined,
        changeFrequency: "monthly",
        priority: 0.5,
      });
      for (const page of publicPages) {
        if (docsPagesAdded >= MAX_DOCS_PAGES) break;
        push({
          url: `${SITE_URL}/projects/${project.slug}/docs/${page.slug}`,
          lastModified: project.updatedAt ?? project.publishedAt ?? undefined,
          changeFrequency: "monthly",
          priority: 0.5,
        });
        docsPagesAdded += 1;
      }
    }
    // Architecture URLs are only emitted for public overview + public
    // diagrams on published + public projects — unlisted/private content is
    // reachable but never indexed.
    const archResults = await Promise.all(
      projects.map((project) => fetchArchitectureIndex(project.slug)),
    );
    for (const [index, arch] of archResults.entries()) {
      if (!arch || arch.overview.visibility !== "public") continue;
      const project = projects[index];
      if (!project) continue;
      const publicDiagrams = arch.diagrams.filter(
        (diagram) => diagram.visibility === "public",
      );
      if (publicDiagrams.length === 0) continue;
      const lastModified =
        project.updatedAt ?? project.publishedAt ?? undefined;
      push({
        url: `${SITE_URL}/projects/${project.slug}/architecture`,
        lastModified,
        changeFrequency: "monthly",
        priority: 0.5,
      });
      for (const diagram of publicDiagrams) {
        push({
          url: `${SITE_URL}/projects/${project.slug}/architecture/${diagram.slug}`,
          lastModified,
          changeFrequency: "monthly",
          priority: 0.5,
        });
      }
    }
    // Status pages are only indexed when the project actually publishes
    // monitored public resources — empty status pages stay out of the index.
    const statusResults = await Promise.all(
      projects.map((project) => fetchProjectStatus(project.slug)),
    );
    for (const [index, status] of statusResults.entries()) {
      if (!status?.monitored || status.resources.length === 0) continue;
      const project = projects[index];
      if (!project) continue;
      push({
        url: `${SITE_URL}/projects/${project.slug}/status`,
        lastModified: project.updatedAt ?? project.publishedAt ?? undefined,
        changeFrequency: "hourly",
        priority: 0.4,
      });
    }
    // Guided tour URLs are only emitted for published + public tours with at
    // least one step — the public tours API never exposes drafts, private,
    // archived, or unlisted tours.
    const tourResults = await Promise.all(
      projects.map((project) => fetchProjectTours(project.slug)),
    );
    for (const [index, tours] of tourResults.entries()) {
      if (!tours || tours.tours.length === 0) continue;
      const project = projects[index];
      if (!project) continue;
      const lastModified =
        project.updatedAt ?? project.publishedAt ?? undefined;
      for (const tour of tours.tours) {
        if (tour.stepCount === 0) continue;
        push({
          url: `${SITE_URL}/projects/${project.slug}/tours/${tour.slug}`,
          lastModified,
          changeFrequency: "monthly",
          priority: 0.5,
        });
      }
    }
    // Playground URLs are only emitted for published + public playgrounds
    // with at least one module — the public playgrounds API never exposes
    // drafts, private, archived, or unlisted playgrounds.
    const playgroundResults = await Promise.all(
      projects.map((project) => fetchProjectPlaygrounds(project.slug)),
    );
    for (const [index, playgrounds] of playgroundResults.entries()) {
      if (!playgrounds || playgrounds.playgrounds.length === 0) continue;
      const project = projects[index];
      if (!project) continue;
      const lastModified =
        project.updatedAt ?? project.publishedAt ?? undefined;
      for (const playground of playgrounds.playgrounds) {
        if (playground.moduleCount === 0) continue;
        push({
          url: `${SITE_URL}/projects/${project.slug}/playgrounds/${playground.slug}`,
          lastModified,
          changeFrequency: "monthly",
          priority: 0.5,
        });
      }
    }
    // Learning path URLs come from the public list endpoint, which only
    // returns published + public paths — drafts, private, and unlisted paths
    // can never leak into the sitemap.
    const learningPaths = await fetchLearningPaths();
    for (const path of learningPaths?.items ?? []) {
      push({
        url: `${SITE_URL}/learning-paths/${path.slug}`,
        lastModified: path.publishedAt ?? undefined,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
    for (const name of technologies) {
      push({
        url: `${SITE_URL}/explore/technology/${encodeURIComponent(name)}`,
        changeFrequency: "weekly",
        priority: 0.5,
      });
    }
  } catch {
    // API unavailable — static routes still produce a valid sitemap.
  }

  return entries;
}

export async function generateSitemaps(): Promise<{ id: number }[]> {
  const entries = await collectEntries();
  const count = Math.max(1, Math.ceil(entries.length / SITEMAP_URL_LIMIT));
  return Array.from({ length: count }, (_, id) => ({ id }));
}

export default async function sitemap({
  id,
}: {
  id: Promise<number>;
}): Promise<MetadataRoute.Sitemap> {
  const entries = await collectEntries();
  const sitemapId = await id;
  return entries
    .slice(sitemapId * SITEMAP_URL_LIMIT, (sitemapId + 1) * SITEMAP_URL_LIMIT)
    .map((entry) => ({
      url: entry.url,
      lastModified: entry.lastModified,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
    }));
}
