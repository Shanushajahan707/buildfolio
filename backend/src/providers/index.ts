import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import type { AnalyticsRepository } from '../repositories/analytics.repository.js';
import type { CommunityRepository } from '../repositories/community.repository.js';
import type { DiscoveryRepository } from '../repositories/discovery.repository.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { QuestionRepository } from '../repositories/question.repository.js';
import type { ThemeRepository } from '../repositories/theme.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import { getDatabase } from './database.provider.js';
import { createAdminRepository } from './admin.repository.js';
import { createAnalyticsRepository } from './analytics.repository.js';
import { createAuthSessionRepository } from './auth-session.repository.js';
import { createCommunityRepository } from './community.repository.js';
import { createDiscoveryRepository } from './discovery.repository.js';
import { createLearningPathRepository } from './learning-path.repository.js';
import { createMonitoringRepository } from './monitoring.repository.js';
import { createPlaygroundRepository } from './playground.repository.js';
import { createProjectRepository } from './project.repository.js';
import { createQuestionRepository } from './question.repository.js';
import { createThemeRepository } from './theme.repository.js';
import { createTourRepository } from './tour.repository.js';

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
  const loadCommunity = lazy(async () => createCommunityRepository(await getDatabase()));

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
    suggestPublished: (query, limit) =>
      loadProjects().then((repo) => repo.suggestPublished(query, limit)),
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

  const community: CommunityRepository = {
    createFeedback: (write) => loadCommunity().then((repo) => repo.createFeedback(write)),
    findFeedbackById: (id) => loadCommunity().then((repo) => repo.findFeedbackById(id)),
    listApprovedFeedback: (projectSlug, query) =>
      loadCommunity().then((repo) => repo.listApprovedFeedback(projectSlug, query)),
    listFeedbackAdmin: (query) =>
      loadCommunity().then((repo) => repo.listFeedbackAdmin(query)),
    findDuplicateFeedback: (projectSlug, authorKey, titleKey) =>
      loadCommunity().then((repo) => repo.findDuplicateFeedback(projectSlug, authorKey, titleKey)),
    updateFeedback: (id, patch) =>
      loadCommunity().then((repo) => repo.updateFeedback(id, patch)),
    deleteFeedback: (id) => loadCommunity().then((repo) => repo.deleteFeedback(id)),
    countFeedbackByProject: (projectSlug) =>
      loadCommunity().then((repo) => repo.countFeedbackByProject(projectSlug)),
    createDiscussion: (write) => loadCommunity().then((repo) => repo.createDiscussion(write)),
    findDiscussionById: (id) => loadCommunity().then((repo) => repo.findDiscussionById(id)),
    listApprovedDiscussions: (projectSlug, page, limit) =>
      loadCommunity().then((repo) => repo.listApprovedDiscussions(projectSlug, page, limit)),
    listDiscussionsAdmin: (query) =>
      loadCommunity().then((repo) => repo.listDiscussionsAdmin(query)),
    findDuplicateDiscussion: (projectSlug, authorKey, titleKey) =>
      loadCommunity().then((repo) => repo.findDuplicateDiscussion(projectSlug, authorKey, titleKey)),
    updateDiscussion: (id, patch) =>
      loadCommunity().then((repo) => repo.updateDiscussion(id, patch)),
    deleteDiscussion: (id) => loadCommunity().then((repo) => repo.deleteDiscussion(id)),
    createReply: (write) => loadCommunity().then((repo) => repo.createReply(write)),
    findReplyById: (id) => loadCommunity().then((repo) => repo.findReplyById(id)),
    listApprovedReplies: (discussionId) =>
      loadCommunity().then((repo) => repo.listApprovedReplies(discussionId)),
    listRepliesForDiscussion: (discussionId) =>
      loadCommunity().then((repo) => repo.listRepliesForDiscussion(discussionId)),
    updateReply: (id, patch) => loadCommunity().then((repo) => repo.updateReply(id, patch)),
    deleteReply: (id) => loadCommunity().then((repo) => repo.deleteReply(id)),
    addAppreciation: (projectId, projectSlug, identityKey) =>
      loadCommunity().then((repo) => repo.addAppreciation(projectId, projectSlug, identityKey)),
    removeAppreciation: (projectId, identityKey) =>
      loadCommunity().then((repo) => repo.removeAppreciation(projectId, identityKey)),
    hasAppreciation: (projectId, identityKey) =>
      loadCommunity().then((repo) => repo.hasAppreciation(projectId, identityKey)),
    countAppreciations: (projectId) =>
      loadCommunity().then((repo) => repo.countAppreciations(projectId)),
    addVote: (targetType, targetId, identityKey) =>
      loadCommunity().then((repo) => repo.addVote(targetType, targetId, identityKey)),
    removeVote: (targetType, targetId, identityKey) =>
      loadCommunity().then((repo) => repo.removeVote(targetType, targetId, identityKey)),
    hasVote: (targetType, targetId, identityKey) =>
      loadCommunity().then((repo) => repo.hasVote(targetType, targetId, identityKey)),
    createReport: (write) => loadCommunity().then((repo) => repo.createReport(write)),
    findOpenReport: (contentType, contentId, reporterKey) =>
      loadCommunity().then((repo) => repo.findOpenReport(contentType, contentId, reporterKey)),
    findReportById: (id) => loadCommunity().then((repo) => repo.findReportById(id)),
    listReports: (query) => loadCommunity().then((repo) => repo.listReports(query)),
    updateReport: (id, patch) => loadCommunity().then((repo) => repo.updateReport(id, patch)),
    recordAudit: (entry) => loadCommunity().then((repo) => repo.recordAudit(entry)),
    listAuditEntries: (limit) => loadCommunity().then((repo) => repo.listAuditEntries(limit)),
    getOverview: () => loadCommunity().then((repo) => repo.getOverview()),
  };

  return { projects, themes, questions, community };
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
    tourDiscovery: (range) => load().then((repo) => repo.tourDiscovery(range)),
    tourSessionEvents: (range, scope) =>
      load().then((repo) => repo.tourSessionEvents(range, scope)),
    tourResourceEngagement: (range, scope) =>
      load().then((repo) => repo.tourResourceEngagement(range, scope)),
    tourTimeline: (range) => load().then((repo) => repo.tourTimeline(range)),
    learningPathDiscovery: (range) =>
      load().then((repo) => repo.learningPathDiscovery(range)),
    learningPathSessionEvents: (range, scope) =>
      load().then((repo) => repo.learningPathSessionEvents(range, scope)),
  };
}

export function getMonitoringAggregateRetentionDays(): number {
  const value = Number(process.env.MONITORING_AGGREGATE_RETENTION_DAYS ?? 365);
  return Number.isInteger(value) && value >= 30 && value <= 3650 ? value : 365;
}

export function createLazyMonitoringRepository(): MonitoringRepository {
  const load = lazy(async () => createMonitoringRepository(await getDatabase()));
  return {
    getConfig: (projectId) => load().then((repo) => repo.getConfig(projectId)),
    getConfigBySlug: (projectSlug) =>
      load().then((repo) => repo.getConfigBySlug(projectSlug)),
    upsertConfig: (projectId, projectSlug, write) =>
      load().then((repo) => repo.upsertConfig(projectId, projectSlug, write)),
    patchConfig: (projectId, patch) =>
      load().then((repo) => repo.patchConfig(projectId, patch)),
    listEnabledConfigs: () => load().then((repo) => repo.listEnabledConfigs()),
    listResourcesForProject: (projectId) =>
      load().then((repo) => repo.listResourcesForProject(projectId)),
    findResource: (resourceId) =>
      load().then((repo) => repo.findResource(resourceId)),
    createResource: (projectId, projectSlug, write) =>
      load().then((repo) => repo.createResource(projectId, projectSlug, write)),
    updateResource: (resourceId, patch) =>
      load().then((repo) => repo.updateResource(resourceId, patch)),
    deleteResource: (resourceId) =>
      load().then((repo) => repo.deleteResource(resourceId)),
    listResourcesDue: (now, limit) =>
      load().then((repo) => repo.listResourcesDue(now, limit)),
    listResourcesByIds: (resourceIds) =>
      load().then((repo) => repo.listResourcesByIds(resourceIds)),
    updateResourceRuntime: (resourceId, patch) =>
      load().then((repo) => repo.updateResourceRuntime(resourceId, patch)),
    countResources: (filter) => load().then((repo) => repo.countResources(filter)),
    listAllResources: (limit) =>
      load().then((repo) => repo.listAllResources(limit)),
    insertCheck: (check) => load().then((repo) => repo.insertCheck(check)),
    listChecksForResource: (resourceId, since, until, limit) =>
      load().then((repo) =>
        repo.listChecksForResource(resourceId, since, until, limit),
      ),
    listChecksForResources: (resourceIds, since, until, limitPerResource) =>
      load().then((repo) =>
        repo.listChecksForResources(
          resourceIds,
          since,
          until,
          limitPerResource,
        ),
      ),
    listRecentChecks: (limit) =>
      load().then((repo) => repo.listRecentChecks(limit)),
    createIncident: (write, options) =>
      load().then((repo) => repo.createIncident(write, options)),
    findIncident: (incidentId) =>
      load().then((repo) => repo.findIncident(incidentId)),
    findOpenAutomaticIncident: (resourceId) =>
      load().then((repo) => repo.findOpenAutomaticIncident(resourceId)),
    listIncidents: (query) => load().then((repo) => repo.listIncidents(query)),
    countActiveIncidents: () =>
      load().then((repo) => repo.countActiveIncidents()),
    updateIncident: (incidentId, patch) =>
      load().then((repo) => repo.updateIncident(incidentId, patch)),
    addIncidentUpdate: (incidentId, update) =>
      load().then((repo) => repo.addIncidentUpdate(incidentId, update)),
    resolveAutomaticIncidentsForResource: (resourceId, resolvedAt) =>
      load().then((repo) =>
        repo.resolveAutomaticIncidentsForResource(resourceId, resolvedAt),
      ),
    createNotification: (input) =>
      load().then((repo) => repo.createNotification(input)),
    closeOpenNotifications: (dedupeKeys) =>
      load().then((repo) => repo.closeOpenNotifications(dedupeKeys)),
    listRecentNotifications: (limit) =>
      load().then((repo) => repo.listRecentNotifications(limit)),
    upsertDailyAggregate: (aggregate) =>
      load().then((repo) => repo.upsertDailyAggregate(aggregate)),
    listDailyAggregates: (resourceIds, sinceDate, untilDate) =>
      load().then((repo) =>
        repo.listDailyAggregates(resourceIds, sinceDate, untilDate),
      ),
    purgeDailyAggregatesBefore: (date) =>
      load().then((repo) => repo.purgeDailyAggregatesBefore(date)),
    deleteByProject: (projectId) =>
      load().then((repo) => repo.deleteByProject(projectId)),
  };
}

export function createLazyTourRepository(): TourRepository {
  const load = lazy(async () => createTourRepository(await getDatabase()));
  return {
    listForProject: (projectId) =>
      load().then((repo) => repo.listForProject(projectId)),
    listByProjectSlug: (projectSlug) =>
      load().then((repo) => repo.listByProjectSlug(projectSlug)),
    findById: (tourId) => load().then((repo) => repo.findById(tourId)),
    findBySlug: (projectId, slug) =>
      load().then((repo) => repo.findBySlug(projectId, slug)),
    create: (projectId, projectSlug, write) =>
      load().then((repo) => repo.create(projectId, projectSlug, write)),
    update: (tourId, patch) => load().then((repo) => repo.update(tourId, patch)),
    setStatus: (tourId, status, publishedAt) =>
      load().then((repo) => repo.setStatus(tourId, status, publishedAt)),
    delete: (tourId) => load().then((repo) => repo.delete(tourId)),
    deleteByProject: (projectId) =>
      load().then((repo) => repo.deleteByProject(projectId)),
    listPublicForProject: (projectId, options) =>
      load().then((repo) => repo.listPublicForProject(projectId, options)),
    listAllPublic: (limit) =>
      load().then((repo) => repo.listAllPublic(limit)),
  };
}

export function createLazyPlaygroundRepository(): PlaygroundRepository {
  const load = lazy(async () => createPlaygroundRepository(await getDatabase()));
  return {
    listForProject: (projectId) =>
      load().then((repo) => repo.listForProject(projectId)),
    listByProjectSlug: (projectSlug) =>
      load().then((repo) => repo.listByProjectSlug(projectSlug)),
    findById: (playgroundId) =>
      load().then((repo) => repo.findById(playgroundId)),
    findBySlug: (projectId, slug) =>
      load().then((repo) => repo.findBySlug(projectId, slug)),
    create: (projectId, projectSlug, write) =>
      load().then((repo) => repo.create(projectId, projectSlug, write)),
    update: (playgroundId, patch) =>
      load().then((repo) => repo.update(playgroundId, patch)),
    setStatus: (playgroundId, status, publishedAt) =>
      load().then((repo) => repo.setStatus(playgroundId, status, publishedAt)),
    delete: (playgroundId) => load().then((repo) => repo.delete(playgroundId)),
    deleteByProject: (projectId) =>
      load().then((repo) => repo.deleteByProject(projectId)),
    listPublicForProject: (projectId, options) =>
      load().then((repo) => repo.listPublicForProject(projectId, options)),
    listAllPublic: (limit) =>
      load().then((repo) => repo.listAllPublic(limit)),
  };
}

export function createLazyLearningPathRepository(): LearningPathRepository {
  const load = lazy(async () => createLearningPathRepository(await getDatabase()));
  return {
    listAll: () => load().then((repo) => repo.listAll()),
    listPublic: (query) => load().then((repo) => repo.listPublic(query)),
    listPublicCategories: () =>
      load().then((repo) => repo.listPublicCategories()),
    listAllPublic: (limit) =>
      load().then((repo) => repo.listAllPublic(limit)),
    findById: (id) => load().then((repo) => repo.findById(id)),
    findBySlug: (slug) => load().then((repo) => repo.findBySlug(slug)),
    findPublicBySlug: (slug) =>
      load().then((repo) => repo.findPublicBySlug(slug)),
    create: (write) => load().then((repo) => repo.create(write)),
    update: (id, patch) => load().then((repo) => repo.update(id, patch)),
    setStatus: (id, status, publishedAt) =>
      load().then((repo) => repo.setStatus(id, status, publishedAt)),
    delete: (id) => load().then((repo) => repo.delete(id)),
  };
}

export function createLazyDiscoveryRepository(): DiscoveryRepository {
  const load = lazy(async () => createDiscoveryRepository(await getDatabase()));
  return {
    listOverrides: () => load().then((repo) => repo.listOverrides()),
    upsertOverride: (resourceType, slug, patch) =>
      load().then((repo) => repo.upsertOverride(resourceType, slug, patch)),
    deleteOverride: (resourceType, slug) =>
      load().then((repo) => repo.deleteOverride(resourceType, slug)),
    getConfig: () => load().then((repo) => repo.getConfig()),
    saveConfig: (config) => load().then((repo) => repo.saveConfig(config)),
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
