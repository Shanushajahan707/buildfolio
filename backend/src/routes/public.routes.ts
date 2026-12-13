import { Router } from 'express';
import { createAnalyticsController } from '../controllers/analytics.controller.js';
import { createPublicArchitectureController } from '../controllers/public-architecture.controller.js';
import { createPublicCommunityController } from '../controllers/public-community.controller.js';
import { createPublicComparisonController } from '../controllers/public-comparison.controller.js';
import { createPublicDiscoveryController } from '../controllers/public-discovery.controller.js';
import { createPublicDocumentationController } from '../controllers/public-documentation.controller.js';
import { createPublicEcosystemController } from '../controllers/public-ecosystem.controller.js';
import { createPublicLearningPathsController } from '../controllers/public-learning-paths.controller.js';
import { createPublicMonitoringController } from '../controllers/public-monitoring.controller.js';
import { createPublicPlaygroundsController } from '../controllers/public-playgrounds.controller.js';
import { createPublicProjectsController } from '../controllers/public-projects.controller.js';
import { createPublicQuestionsController } from '../controllers/public-questions.controller.js';
import { createPublicThemesController } from '../controllers/public-themes.controller.js';
import { createPublicToursController } from '../controllers/public-tours.controller.js';
import { createRateLimit } from '../middlewares/rate-limit.middleware.js';
import { createOptionalAdmin } from '../middlewares/auth.middleware.js';
import { tokenService } from '../providers/token.provider.js';
import type { AnalyticsRepository } from '../repositories/analytics.repository.js';
import type { DiscoveryRepository } from '../repositories/discovery.repository.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type { PublicRepositories } from '../repositories/index.js';
import {
  createLazyDiscoveryRepository,
  createLazyLearningPathRepository,
  createLazyMonitoringRepository,
  createLazyPlaygroundRepository,
  createLazyTourRepository,
  getAnalyticsRetentionDays,
} from '../providers/index.js';
import type { AnalyticsIngestDeps } from '../usecases/analytics-ingest.usecase.js';

export function createPublicRouter(
  repos: PublicRepositories,
  analytics?: AnalyticsRepository,
  monitoring?: MonitoringRepository,
  tours?: TourRepository,
  playgrounds?: PlaygroundRepository,
  learningPaths?: LearningPathRepository,
  discovery?: DiscoveryRepository,
): Router {
  const router = Router();
  router.use((req, res, next) => {
    if (req.method === 'GET') {
      res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    }
    next();
  });
  const projects = createPublicProjectsController(repos);
  const themes = createPublicThemesController(repos);
  const questions = createPublicQuestionsController(repos);
  const documentation = createPublicDocumentationController(repos);
  const architecture = createPublicArchitectureController(repos);
  const status = createPublicMonitoringController(
    repos.projects,
    monitoring ?? createLazyMonitoringRepository(),
  );
  const projectTours = createPublicToursController(
    repos.projects,
    tours ?? createLazyTourRepository(),
    monitoring,
  );
  const projectPlaygrounds = createPublicPlaygroundsController(
    repos.projects,
    playgrounds ?? createLazyPlaygroundRepository(),
  );
  const learningPathRoutes = createPublicLearningPathsController(
    learningPaths ?? createLazyLearningPathRepository(),
    repos.projects,
    tours ?? createLazyTourRepository(),
    playgrounds ?? createLazyPlaygroundRepository(),
  );
  const discoveryRoutes = createPublicDiscoveryController(
    repos.projects,
    learningPaths ?? createLazyLearningPathRepository(),
    tours ?? createLazyTourRepository(),
    playgrounds ?? createLazyPlaygroundRepository(),
    discovery ?? createLazyDiscoveryRepository(),
  );
  const comparisons = createPublicComparisonController(
    repos.projects,
    tours ?? createLazyTourRepository(),
    playgrounds ?? createLazyPlaygroundRepository(),
    learningPaths ?? createLazyLearningPathRepository(),
  );
  const ecosystem = createPublicEcosystemController(repos);
  const recommendationsLimiter = createRateLimit({
    windowMs: 60 * 1000,
    max: 30,
    keyFn: (req) => req.ip ?? 'unknown',
  });
  const playgroundExecuteLimiter = createRateLimit({
    windowMs: 60 * 1000,
    max: 30,
    keyFn: (req) => req.ip ?? 'unknown',
  });

  router.get('/projects', projects.list);
  router.get('/projects/featured', projects.featured);
  router.get('/projects/latest', projects.latest);
  router.get('/projects/suggest', projects.suggest);
  router.get('/projects/categories', projects.categories);
  router.get('/projects/technologies', projects.technologies);
  router.get('/projects/explore', projects.explore);
  router.get('/projects/filters', projects.filters);
  router.get('/projects/compare', projects.compare);
  router.get('/projects/technology/:name', projects.technology);
  router.get('/projects/:slug/related', projects.related);
  router.get('/projects/:slug/discovery', discoveryRoutes.projectDiscovery);
  router.get('/projects/:slug/docs', documentation.index);
  router.get('/projects/:slug/docs/search', documentation.search);
  router.get('/projects/:slug/docs/:pageSlug', documentation.page);
  router.get('/projects/:slug/architecture', architecture.index);
  router.get('/projects/:slug/architecture/:diagramSlug', architecture.diagram);
  router.get('/status', status.overview);
  router.get('/projects/:slug/status', status.projectStatus);
  router.get('/projects/:slug/tours', projectTours.list);
  router.get('/projects/:slug/tours/:tourSlug', projectTours.detail);
  router.get('/projects/:slug/playgrounds', projectPlaygrounds.list);
  router.get(
    '/projects/:slug/playgrounds/:playgroundSlug',
    projectPlaygrounds.detail,
  );
  router.post(
    '/projects/:slug/playgrounds/:playgroundSlug/execute',
    playgroundExecuteLimiter,
    projectPlaygrounds.execute,
  );
  router.get('/learning-paths/:slug/related', discoveryRoutes.learningPathRelated);
  router.get('/learning-paths', learningPathRoutes.list);
  router.get('/learning-paths/:slug/items/:itemId', learningPathRoutes.item);
  router.post(
    '/learning-paths/:slug/assessments/:itemId/submit',
    playgroundExecuteLimiter,
    learningPathRoutes.submitAssessment,
  );
  router.get('/learning-paths/:slug', learningPathRoutes.detail);
  router.get('/projects/:slug', projects.detail);

  router.get('/comparisons/projects', comparisons.projects);
  router.get('/ecosystem/graph', ecosystem.graph);
  router.get('/ecosystem/projects/:slug', ecosystem.project);
  router.get('/discovery/metadata', discoveryRoutes.metadata);
  router.post(
    '/discovery/recommendations',
    recommendationsLimiter,
    discoveryRoutes.recommendations,
  );
  router.get('/discovery/continue-exploring', discoveryRoutes.continueExploring);

  router.get('/themes/active', themes.active);
  router.get('/themes/:slug', themes.detail);

  router.get('/questions/templates', questions.listTemplates);

  const community = createPublicCommunityController(repos);
  const optionalAdmin = createOptionalAdmin(tokenService);
  const submitLimiter = createRateLimit({
    windowMs: 60 * 60 * 1000,
    max: 12,
    keyFn: (req) => `${req.ip ?? 'unknown'}:${req.path}`,
  });
  const interactLimiter = createRateLimit({
    windowMs: 60 * 60 * 1000,
    max: 90,
    keyFn: (req) => req.ip ?? 'unknown',
  });
  const reportLimiter = createRateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    keyFn: (req) => req.ip ?? 'unknown',
  });

  router.get('/projects/:slug/feedback', community.listFeedback);
  router.post(
    '/projects/:slug/feedback',
    submitLimiter,
    optionalAdmin,
    community.submitFeedback,
  );
  router.patch('/feedback/:id', optionalAdmin, community.updateFeedback);
  router.delete('/feedback/:id', optionalAdmin, community.removeFeedback);
  router.post('/feedback/:id/vote', interactLimiter, optionalAdmin, community.toggleVote);

  router.get('/projects/:slug/discussions', community.listDiscussions);
  router.post(
    '/projects/:slug/discussions',
    submitLimiter,
    optionalAdmin,
    community.submitDiscussion,
  );
  router.get('/discussions/:id', community.getDiscussion);
  router.patch('/discussions/:id', optionalAdmin, community.updateDiscussion);
  router.delete('/discussions/:id', optionalAdmin, community.removeDiscussion);
  router.post(
    '/discussions/:id/replies',
    submitLimiter,
    optionalAdmin,
    community.submitReply,
  );
  router.patch('/replies/:id', optionalAdmin, community.updateReply);
  router.delete('/replies/:id', optionalAdmin, community.removeReply);

  router.get('/projects/:slug/appreciation', community.getAppreciation);
  router.post(
    '/projects/:slug/appreciate',
    interactLimiter,
    optionalAdmin,
    community.toggleAppreciation,
  );

  router.post('/community/reports', reportLimiter, optionalAdmin, community.createReport);

  if (analytics) {
    const ingestDeps: AnalyticsIngestDeps = {
      analytics,
      projects: repos.projects,
      retentionDays: getAnalyticsRetentionDays(),
    };
    const analyticsController = createAnalyticsController(ingestDeps);
    const analyticsLimiter = createRateLimit({
      windowMs: 60 * 1000,
      max: 60,
      keyFn: (req) => req.ip ?? 'unknown',
    });
    router.post('/analytics/events', analyticsLimiter, analyticsController.ingest);
  }

  return router;
}
