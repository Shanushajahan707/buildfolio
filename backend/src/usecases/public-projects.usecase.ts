import type {
  PublicProjectCategoryDto,
  PublicProjectDetailDto,
  PublicProjectListDto,
  PublicProjectSuggestionListDto,
  PublicProjectTechnologyDto,
} from '../entities/public.dto.js';
import type { PublicRepositories } from '../repositories/index.js';
import type { ProjectListQuery } from '../repositories/project.repository.js';
import { AppError } from '../utils/app-error.js';
import { createTtlCache } from '../utils/ttl-cache.js';
import { resolveProjectSeo } from './seo-metadata.usecase.js';
import {
  toPublicProjectAnswer,
  toPublicProjectSummary,
  toPublicTheme,
} from './mappers.js';

export async function listPublicProjects(
  repos: PublicRepositories,
  query: ProjectListQuery,
): Promise<PublicProjectListDto> {
  const result = await repos.projects.listPublished(query);
  return {
    items: result.items.map(toPublicProjectSummary),
    nextCursor: result.nextCursor,
  };
}

export async function listFeaturedPublicProjects(
  repos: PublicRepositories,
  limit: number,
): Promise<PublicProjectListDto> {
  const items = await repos.projects.listFeaturedPublished(limit);
  return { items: items.map(toPublicProjectSummary), nextCursor: null };
}

export async function listLatestPublicProjects(
  repos: PublicRepositories,
  limit: number,
): Promise<PublicProjectListDto> {
  const items = await repos.projects.listLatestPublished(limit);
  return { items: items.map(toPublicProjectSummary), nextCursor: null };
}

// Suggestion queries are regex scans over the whole public catalog; cache
// normalized query+limit pairs briefly. Staleness is bounded by the TTL.
const suggestCache = createTtlCache<PublicProjectSuggestionListDto>({
  ttlMs: 30_000,
  maxEntries: 200,
});

/** Test hook — clears the cached search-suggestion responses. */
export function clearProjectSuggestionCache(): void {
  suggestCache.clear();
}

export async function suggestPublicProjects(
  repos: PublicRepositories,
  query: string,
  limit: number,
): Promise<PublicProjectSuggestionListDto> {
  const cacheKey = `${query.trim().toLowerCase()}::${limit}`;
  const cached = suggestCache.get(cacheKey);
  if (cached) {
    return cached;
  }
  const items = await repos.projects.suggestPublished(query, limit);
  const result: PublicProjectSuggestionListDto = { items };
  suggestCache.set(cacheKey, result);
  return result;
}

export async function listPublicProjectCategories(
  repos: PublicRepositories,
): Promise<PublicProjectCategoryDto[]> {
  return repos.projects.listPublishedCategories();
}

export async function listPublicProjectTechnologies(
  repos: PublicRepositories,
): Promise<PublicProjectTechnologyDto[]> {
  return repos.projects.listPublishedTechnologies();
}

export async function getPublicProjectBySlug(
  repos: PublicRepositories,
  slug: string,
): Promise<PublicProjectDetailDto> {
  const project = await repos.projects.findPublishedBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }

  // Answers/templates and the theme chain are independent — resolve them in
  // parallel instead of paying three sequential round trips.
  const [answerData, theme] = await Promise.all([
    (async () => {
      const projectAnswers = await repos.questions.listAnswersForProject(
        project.slug,
      );
      const templates = await repos.questions.listTemplatesByKeys(
        projectAnswers.map((answer) => answer.templateKey),
      );
      return {
        answers: projectAnswers,
        labelByKey: new Map(
          templates.map((template) => [template.key, template.label]),
        ),
      };
    })(),
    (async () => {
      const projectTheme = project.themeSlug
        ? await repos.themes.findPublishedBySlug(project.themeSlug)
        : null;
      return (
        projectTheme ??
        (await repos.themes.findActivePublished()) ??
        (await repos.themes.findDefaultPublished())
      );
    })(),
  ]);
  const { answers: projectAnswers, labelByKey } = answerData;

  return {
    ...toPublicProjectSummary(project),
    fullDescription: project.fullDescription,
    links: project.links,
    sections: project.sections,
    story: project.story,
    documentation:
      project.documentation?.enabled && project.documentation.visibility !== 'private'
        ? { title: project.documentation.title ?? null }
        : null,
    architecture:
      project.architecture?.enabled && project.architecture.visibility !== 'private'
        ? { title: project.architecture.title ?? null }
        : null,
    seo: resolveProjectSeo(project),
    answers: projectAnswers.map((answer) =>
      toPublicProjectAnswer(answer, labelByKey.get(answer.templateKey) ?? answer.templateKey),
    ),
    theme: theme ? toPublicTheme(theme) : null,
  };
}
