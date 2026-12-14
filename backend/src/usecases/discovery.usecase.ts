import type {
  DiscoveryFacetsDto,
  ExploreProjectListDto,
  PublicProjectCompareDto,
  PublicTechnologyDetailDto,
  RelatedProjectsDto,
} from '../entities/public.dto.js';
import type { Project } from '../entities/project.entity.js';
import type { PublicRepositories } from '../repositories/index.js';
import type { ExploreProjectQuery } from '../repositories/project.repository.js';
import { AppError } from '../utils/app-error.js';
import { createTtlCache } from '../utils/ttl-cache.js';
import { toPublicProjectSummary } from './mappers.js';
import type { ExploreQuery } from '../validators/index.js';

const RELATED_LIMIT_DEFAULT = 6;
const RELATED_LIMIT_MAX = 12;
const RELATED_MIN_RESULTS = 3;

// Facets and related lists are derived from the full published catalog;
// cache them briefly so repeat requests skip the aggregations/scoring pass.
// Staleness is bounded by the TTL and matches the public Cache-Control window.
const PUBLIC_DERIVED_CACHE_TTL_MS = 60_000;

const facetsCache = createTtlCache<DiscoveryFacetsDto>({
  ttlMs: PUBLIC_DERIVED_CACHE_TTL_MS,
  maxEntries: 4,
});

const relatedCache = createTtlCache<RelatedProjectsDto>({
  ttlMs: PUBLIC_DERIVED_CACHE_TTL_MS,
  maxEntries: 200,
});

/** Test hook — clears the cached facets and related-project responses. */
export function clearDiscoveryCaches(): void {
  facetsCache.clear();
  relatedCache.clear();
}

export async function exploreProjects(
  repos: PublicRepositories,
  query: ExploreQuery,
): Promise<ExploreProjectListDto> {
  const repoQuery: ExploreProjectQuery = {
    sort: query.sort,
    page: query.page,
    limit: query.limit,
    technologyMatch: query.technologyMatch,
  };
  if (query.q) {
    repoQuery.q = query.q;
  }
  if (query.technology && query.technology.length > 0) {
    repoQuery.technologies = query.technology;
  }
  if (query.category && query.category.length > 0) {
    repoQuery.categories = query.category;
  }
  if (query.status && query.status.length > 0) {
    repoQuery.statuses = query.status;
  }
  if (query.featured !== undefined) {
    repoQuery.featuredOnly = query.featured;
  }
  if (query.approach) {
    repoQuery.approach = query.approach;
  }
  if (query.complexity) {
    repoQuery.complexity = query.complexity;
  }
  if (query.year !== undefined) {
    repoQuery.year = query.year;
  }
  if (query.cursor !== undefined) {
    repoQuery.cursor = query.cursor;
  }

  const result = await repos.projects.explore(repoQuery);
  return {
    items: result.items.map(toPublicProjectSummary),
    total: result.total,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
    nextCursor: result.nextCursor,
  };
}

export async function getDiscoveryFacets(
  repos: PublicRepositories,
): Promise<DiscoveryFacetsDto> {
  const cached = facetsCache.get('facets');
  if (cached) {
    return cached;
  }
  const facets = await repos.projects.listDiscoveryFacets();
  facetsCache.set('facets', facets);
  return facets;
}

export async function getTechnologyDetail(
  repos: PublicRepositories,
  name: string,
  page: number,
  limit: number,
): Promise<PublicTechnologyDetailDto> {
  const overview = await repos.projects.getTechnologyOverview(name, limit, page);
  if (!overview) {
    throw new AppError(404, 'Technology not found', 'TECHNOLOGY_NOT_FOUND');
  }
  return {
    name: overview.name,
    count: overview.count,
    categories: overview.categories,
    relatedTechnologies: overview.relatedTechnologies,
    projects: overview.projects.map(toPublicProjectSummary),
    page,
    totalPages: overview.totalPages,
  };
}

interface ScoredProject {
  project: Project;
  score: number;
  sharedTechnologies: string[];
}

function scoreCandidate(source: Project, candidate: Project): ScoredProject {
  const sourceTech = new Set(
    source.technologies.map((tech) => tech.name.toLowerCase()),
  );
  const sharedTechnologies = [
    ...new Set(
      candidate.technologies
        .map((tech) => tech.name)
        .filter((name) => sourceTech.has(name.toLowerCase())),
    ),
  ];

  let score = sharedTechnologies.length * 4;
  if (candidate.category === source.category) {
    score += 2;
  }
  if (
    source.approach &&
    candidate.approach &&
    source.approach === candidate.approach
  ) {
    score += 1;
  }
  if (
    source.complexity &&
    candidate.complexity &&
    source.complexity === candidate.complexity
  ) {
    score += 1;
  }

  return { project: candidate, score, sharedTechnologies };
}

function byRelevance(a: ScoredProject, b: ScoredProject): number {
  if (b.score !== a.score) {
    return b.score - a.score;
  }
  if (a.project.isFeatured !== b.project.isFeatured) {
    return a.project.isFeatured ? -1 : 1;
  }
  const aDate = a.project.publishedAt?.getTime() ?? 0;
  const bDate = b.project.publishedAt?.getTime() ?? 0;
  if (bDate !== aDate) {
    return bDate - aDate;
  }
  return a.project.displayOrder - b.project.displayOrder;
}

function byRecency(a: Project, b: Project): number {
  const aDate = a.publishedAt?.getTime() ?? a.createdAt.getTime();
  const bDate = b.publishedAt?.getTime() ?? b.createdAt.getTime();
  if (bDate !== aDate) {
    return bDate - aDate;
  }
  return a.displayOrder - b.displayOrder;
}

export async function getRelatedProjects(
  repos: PublicRepositories,
  slug: string,
  limit: number = RELATED_LIMIT_DEFAULT,
): Promise<RelatedProjectsDto> {
  const boundedLimit = Math.min(Math.max(limit, 1), RELATED_LIMIT_MAX);
  const cacheKey = `${slug}::${boundedLimit}`;
  const cached = relatedCache.get(cacheKey);
  if (cached) {
    return cached;
  }
  const source = await repos.projects.findPublishedBySlug(slug);
  if (!source) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }

  const candidates = await repos.projects.listPublishedForScoring();
  const others = candidates.filter((candidate) => candidate.id !== source.id);

  const scored = others
    .map((candidate) => scoreCandidate(source, candidate))
    .filter((entry) => entry.score > 0)
    .sort(byRelevance);

  const selected = scored.slice(0, boundedLimit);
  const selectedIds = new Set(selected.map((entry) => entry.project.id));

  const minimum = Math.min(RELATED_MIN_RESULTS, boundedLimit);
  if (selected.length < minimum) {
    const fallback = others
      .filter((candidate) => !selectedIds.has(candidate.id))
      .sort(byRecency)
      .slice(0, minimum - selected.length);
    for (const project of fallback) {
      selected.push({ project, score: 0, sharedTechnologies: [] });
      selectedIds.add(project.id);
    }
  }

  const result: RelatedProjectsDto = {
    items: selected.map((entry) => ({
      ...toPublicProjectSummary(entry.project),
      sharedTechnologies: entry.sharedTechnologies,
    })),
  };
  relatedCache.set(cacheKey, result);
  return result;
}

export async function compareProjects(
  repos: PublicRepositories,
  slugs: string[],
): Promise<PublicProjectCompareDto[]> {
  const uniqueSlugs = [...new Set(slugs)];
  const projects = await repos.projects.findPublishedBySlugs(uniqueSlugs);
  const bySlug = new Map(projects.map((project) => [project.slug, project]));
  const ordered = uniqueSlugs
    .map((slug) => bySlug.get(slug))
    .filter((project): project is Project => project !== undefined);

  if (ordered.length === 0) {
    throw new AppError(404, 'No matching public projects found', 'PROJECT_NOT_FOUND');
  }

  return ordered.map((project) => ({
    ...toPublicProjectSummary(project),
    links: project.links,
    approach: project.approach ?? null,
    complexity: project.complexity ?? null,
    updatedAt: project.updatedAt ? project.updatedAt.toISOString() : null,
  }));
}
