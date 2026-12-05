import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import type { AnalyticsRepository } from '../repositories/analytics.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { QuestionRepository } from '../repositories/question.repository.js';
import type { ThemeRepository } from '../repositories/theme.repository.js';
import { getDatabase } from './database.provider.js';
import { createAdminRepository } from './admin.repository.js';
import { createAnalyticsRepository } from './analytics.repository.js';
import { createAuthSessionRepository } from './auth-session.repository.js';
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
    explore: (query) => loadProjects().then((repo) => repo.explore(query)),
    listDiscoveryFacets: () =>
      loadProjects().then((repo) => repo.listDiscoveryFacets()),
    getTechnologyOverview: (name, limit, page) =>
      loadProjects().then((repo) => repo.getTechnologyOverview(name, limit, page)),
    listPublishedForScoring: () =>
      loadProjects().then((repo) => repo.listPublishedForScoring()),
    findPublishedBySlugs: (slugs) =>
      loadProjects().then((repo) => repo.findPublishedBySlugs(slugs)),
    listAll: (options) => loadProjects().then((repo) => repo.listAll(options)),
    listMediaReferences: (publicId) =>
      loadProjects().then((repo) => repo.listMediaReferences(publicId)),
    countAll: () => loadProjects().then((repo) => repo.countAll()),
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
    listAll: () => loadThemes().then((repo) => repo.listAll()),
    findBySlug: (slug) => loadThemes().then((repo) => repo.findBySlug(slug)),
    insert: (write) => loadThemes().then((repo) => repo.insert(write)),
    update: (slug, patch) => loadThemes().then((repo) => repo.update(slug, patch)),
    deleteBySlug: (slug) => loadThemes().then((repo) => repo.deleteBySlug(slug)),
  };

  const questions: QuestionRepository = {
    listPublishedTemplates: () =>
      loadQuestions().then((repo) => repo.listPublishedTemplates()),
    listAnswersForProject: (projectSlug) =>
      loadQuestions().then((repo) => repo.listAnswersForProject(projectSlug)),
    listTemplatesByKeys: (keys) =>
      loadQuestions().then((repo) => repo.listTemplatesByKeys(keys)),
    listAllTemplates: () => loadQuestions().then((repo) => repo.listAllTemplates()),
    findTemplateByKey: (key) =>
      loadQuestions().then((repo) => repo.findTemplateByKey(key)),
    saveTemplate: (write) => loadQuestions().then((repo) => repo.saveTemplate(write)),
    updateTemplate: (key, patch) =>
      loadQuestions().then((repo) => repo.updateTemplate(key, patch)),
    deleteTemplateByKey: (key) =>
      loadQuestions().then((repo) => repo.deleteTemplateByKey(key)),
    upsertAnswer: (projectSlug, templateKey, value) =>
      loadQuestions().then((repo) => repo.upsertAnswer(projectSlug, templateKey, value)),
    deleteAnswer: (projectSlug, templateKey) =>
      loadQuestions().then((repo) => repo.deleteAnswer(projectSlug, templateKey)),
  };

  return { projects, themes, questions };
}

export function getAnalyticsRetentionDays(): number {
  const value = Number(process.env.ANALYTICS_EVENT_RETENTION_DAYS ?? 90);
  return Number.isInteger(value) && value >= 1 && value <= 3650 ? value : 90;
}

export function createLazyAnalyticsRepository(): AnalyticsRepository {
  const load = lazy(async () => createAnalyticsRepository(await getDatabase()));
  return {
    insertEvents: (events) => load().then((repo) => repo.insertEvents(events)),
    touchSessions: (touches) => load().then((repo) => repo.touchSessions(touches)),
    countEvents: (range) => load().then((repo) => repo.countEvents(range)),
    dailySeries: (range) => load().then((repo) => repo.dailySeries(range)),
    countByEventType: (range) =>
      load().then((repo) => repo.countByEventType(range)),
    groupBy: (query) => load().then((repo) => repo.groupBy(query)),
    groupByPair: (query) => load().then((repo) => repo.groupByPair(query)),
    projectStats: (range) => load().then((repo) => repo.projectStats(range)),
    sessionStats: (range) => load().then((repo) => repo.sessionStats(range)),
    sessionGroupBy: (range, field, limit) =>
      load().then((repo) => repo.sessionGroupBy(range, field, limit)),
    listEvents: (query) => load().then((repo) => repo.listEvents(query)),
    listEventsForExport: (range, eventType, limit) =>
      load().then((repo) => repo.listEventsForExport(range, eventType, limit)),
    listDailyAggregates: (range) =>
      load().then((repo) => repo.listDailyAggregates(range)),
    latestAggregateDate: () => load().then((repo) => repo.latestAggregateDate()),
    aggregateDays: (dates) => load().then((repo) => repo.aggregateDays(dates)),
    purgeEventsBefore: (cutoff) =>
      load().then((repo) => repo.purgeEventsBefore(cutoff)),
    coverage: () => load().then((repo) => repo.coverage()),
  };
}

export function createLazyAdminRepositories(): AdminRepositories {
  const loadAdmins = lazy(async () => createAdminRepository(await getDatabase()));
  const loadSessions = lazy(async () => createAuthSessionRepository(await getDatabase()));

  return {
    admins: {
      findByEmail: (email) => loadAdmins().then((repo) => repo.findByEmail(email)),
      findById: (id) => loadAdmins().then((repo) => repo.findById(id)),
      count: () => loadAdmins().then((repo) => repo.count()),
      create: (user) => loadAdmins().then((repo) => repo.create(user)),
      touchLastLogin: (id) => loadAdmins().then((repo) => repo.touchLastLogin(id)),
      updatePasswordHash: (id, passwordHash) =>
        loadAdmins().then((repo) => repo.updatePasswordHash(id, passwordHash)),
    },
    sessions: {
      create: (session) => loadSessions().then((repo) => repo.create(session)),
      findActiveByTokenHash: (tokenHash, now) =>
        loadSessions().then((repo) => repo.findActiveByTokenHash(tokenHash, now)),
      revoke: (id) => loadSessions().then((repo) => repo.revoke(id)),
      revokeAllForAdmin: (adminId) =>
        loadSessions().then((repo) => repo.revokeAllForAdmin(adminId)),
    },
  };
}
