import type { PublicRepositories } from '../repositories/index.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { QuestionRepository } from '../repositories/question.repository.js';
import type { ThemeRepository } from '../repositories/theme.repository.js';
import { getDatabase } from './database.provider.js';
import { createProjectRepository } from './project.repository.js';
import { createQuestionRepository } from './question.repository.js';
import { createThemeRepository } from './theme.repository.js';

function lazy<T>(factory: () => Promise<T>): () => Promise<T> {
  let cached: Promise<T> | null = null;
  return () => {
    cached ??= factory().catch((error: unknown) => {
      cached = null;
      throw error;
    });
    return cached;
  };
}

export function createLazyPublicRepositories(): PublicRepositories {
  const loadProjects = lazy(async () => createProjectRepository(await getDatabase()));
  const loadThemes = lazy(async () => createThemeRepository(await getDatabase()));
  const loadQuestions = lazy(async () => createQuestionRepository(await getDatabase()));

  const projects: ProjectRepository = {
    listPublished: (query) => loadProjects().then((repo) => repo.listPublished(query)),
    findPublishedBySlug: (slug) =>
      loadProjects().then((repo) => repo.findPublishedBySlug(slug)),
    findBySlug: (slug) => loadProjects().then((repo) => repo.findBySlug(slug)),
    listFeaturedPublished: (limit) =>
      loadProjects().then((repo) => repo.listFeaturedPublished(limit)),
    listLatestPublished: (limit) =>
      loadProjects().then((repo) => repo.listLatestPublished(limit)),
    listPublishedCategories: () =>
      loadProjects().then((repo) => repo.listPublishedCategories()),
    listPublishedTechnologies: () =>
      loadProjects().then((repo) => repo.listPublishedTechnologies()),
    save: (project) => loadProjects().then((repo) => repo.save(project)),
    setPublication: (slug, publication) =>
      loadProjects().then((repo) => repo.setPublication(slug, publication)),
    setVisibility: (slug, visibility) =>
      loadProjects().then((repo) => repo.setVisibility(slug, visibility)),
    deleteBySlug: (slug) => loadProjects().then((repo) => repo.deleteBySlug(slug)),
  };

  const themes: ThemeRepository = {
    findActivePublished: () => loadThemes().then((repo) => repo.findActivePublished()),
    findDefaultPublished: () => loadThemes().then((repo) => repo.findDefaultPublished()),
    findPublishedBySlug: (slug) =>
      loadThemes().then((repo) => repo.findPublishedBySlug(slug)),
    listPublished: () => loadThemes().then((repo) => repo.listPublished()),
  };

  const questions: QuestionRepository = {
    listPublishedTemplates: () =>
      loadQuestions().then((repo) => repo.listPublishedTemplates()),
    listAnswersForProject: (projectSlug) =>
      loadQuestions().then((repo) => repo.listAnswersForProject(projectSlug)),
    listTemplatesByKeys: (keys) =>
      loadQuestions().then((repo) => repo.listTemplatesByKeys(keys)),
  };

  return { projects, themes, questions };
}
