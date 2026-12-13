import { Router } from 'express';
import { createAdminAnalyticsController } from '../controllers/admin-analytics.controller.js';
import { createAdminArchitectureController } from '../controllers/admin-architecture.controller.js';
import { createAdminAuthController } from '../controllers/admin-auth.controller.js';
import { createAdminCommunityController } from '../controllers/admin-community.controller.js';
import { createAdminDiscoveryController } from '../controllers/admin-discovery.controller.js';
import { createAdminDiscoveryAnalyticsController } from '../controllers/admin-discovery-analytics.controller.js';
import { createAdminDocumentationController } from '../controllers/admin-documentation.controller.js';
import { createAdminDiagnosticsController } from '../controllers/admin-diagnostics.controller.js';
import { createAdminLearningPathAnalyticsController } from '../controllers/admin-learning-path-analytics.controller.js';
import { createAdminLearningPathsController } from '../controllers/admin-learning-paths.controller.js';
import { createAdminMonitoringController } from '../controllers/admin-monitoring.controller.js';
import { createAdminPlaygroundsController } from '../controllers/admin-playgrounds.controller.js';
import { createAdminProjectsController } from '../controllers/admin-projects.controller.js';
import { createAdminQuestionsController } from '../controllers/admin-questions.controller.js';
import { createAdminSeoController } from '../controllers/admin-seo.controller.js';
import { createAdminThemesController } from '../controllers/admin-themes.controller.js';
import { createAdminTourAnalyticsController } from '../controllers/admin-tour-analytics.controller.js';
import { createAdminToursController } from '../controllers/admin-tours.controller.js';
import { createAdminUploadsController } from '../controllers/admin-uploads.controller.js';
import { createRequireAdmin } from '../middlewares/auth.middleware.js';
import { requireAllowedOrigin } from '../middlewares/origin-check.middleware.js';
import { createRateLimit } from '../middlewares/rate-limit.middleware.js';
import { tokenService } from '../providers/token.provider.js';
import {
  createMediaProvider,
  type MediaProvider,
} from '../providers/cloudinary.provider.js';
import type { AnalyticsRepository } from '../repositories/analytics.repository.js';
import type { DiscoveryRepository } from '../repositories/discovery.repository.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import {
  createLazyAnalyticsRepository,
  createLazyDiscoveryRepository,
  createLazyLearningPathRepository,
  createLazyMonitoringRepository,
  createLazyPlaygroundRepository,
  createLazyTourRepository,
  getAnalyticsRetentionDays,
} from '../providers/index.js';
import type { AuthDeps } from '../usecases/admin-auth.usecase.js';
import type { AnalyticsReportDeps } from '../usecases/analytics-report.usecase.js';
import type { TourAnalyticsDeps } from '../usecases/tour-analytics.usecase.js';

export interface AdminRouteDeps {
  public: PublicRepositories;
  admin: AdminRepositories;
  media?: MediaProvider;
  analytics?: AnalyticsRepository;
  monitoring?: MonitoringRepository;
  tours?: TourRepository;
  playgrounds?: PlaygroundRepository;
  learningPaths?: LearningPathRepository;
  discovery?: DiscoveryRepository;
}

export function createAdminRouter(deps: AdminRouteDeps): Router {
  const router = Router();
  const authDeps: AuthDeps = {
    admins: deps.admin.admins,
    sessions: deps.admin.sessions,
    tokens: tokenService,
  };
  const auth = createAdminAuthController(authDeps);
  const monitoringRepo = deps.monitoring ?? createLazyMonitoringRepository();
  const toursRepo = deps.tours ?? createLazyTourRepository();
  const playgroundsRepo = deps.playgrounds ?? createLazyPlaygroundRepository();
  const learningPathsRepo =
    deps.learningPaths ?? createLazyLearningPathRepository();
  const projects = createAdminProjectsController(
    deps.public,
    monitoringRepo,
    toursRepo,
    playgroundsRepo,
  );
  const monitoring = createAdminMonitoringController(
    deps.public.projects,
    monitoringRepo,
  );
  const questions = createAdminQuestionsController(deps.public);
  const themes = createAdminThemesController(deps.public);
  const diagnostics = createAdminDiagnosticsController({
    public: deps.public,
    admin: deps.admin,
  });
  const media = deps.media ?? createMediaProvider();
  const uploads = createAdminUploadsController(deps.public, media);
  const analyticsRepo = deps.analytics ?? createLazyAnalyticsRepository();
  const analyticsDeps: AnalyticsReportDeps = {
    analytics: analyticsRepo,
    projects: deps.public.projects,
    retentionDays: getAnalyticsRetentionDays(),
  };
  const analytics = createAdminAnalyticsController(analyticsDeps);
  const tourAnalytics = createAdminTourAnalyticsController({
    analytics: analyticsRepo,
    projects: deps.public.projects,
    tours: toursRepo,
  } satisfies TourAnalyticsDeps);
  const seo = createAdminSeoController({
    public: deps.public,
    analytics: analyticsRepo,
  });
  const community = createAdminCommunityController(deps.public);
  const documentation = createAdminDocumentationController(deps.public);
  const architecture = createAdminArchitectureController(deps.public);
  const tours = createAdminToursController(deps.public.projects, toursRepo);
  const playgrounds = createAdminPlaygroundsController(
    deps.public.projects,
    playgroundsRepo,
  );
  const learningPaths = createAdminLearningPathsController(
    deps.public.projects,
    toursRepo,
    playgroundsRepo,
    learningPathsRepo,
  );
  const learningPathAnalytics = createAdminLearningPathAnalyticsController({
    analytics: analyticsRepo,
    learningPaths: learningPathsRepo,
  });
  const discoveryRepo = deps.discovery ?? createLazyDiscoveryRepository();
  const discovery = createAdminDiscoveryController(discoveryRepo);
  const discoveryAnalytics = createAdminDiscoveryAnalyticsController(analyticsRepo);
  const requireAdmin = createRequireAdmin(tokenService);
  const loginLimiter = createRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyFn: (req) => {
      const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : '';
      return `${req.ip ?? 'unknown'}:${email}`;
    },
  });

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.use(requireAllowedOrigin);

  router.post('/auth/login', loginLimiter, auth.login);
  router.post('/auth/refresh', auth.refresh);
  router.post('/auth/logout', auth.logout);
  router.get('/auth/me', requireAdmin, auth.me);

  router.use(requireAdmin);

  router.post('/auth/change-password', auth.changePassword);
  router.get('/diagnostics', diagnostics.show);

  const uploadLimiter = createRateLimit({
    windowMs: 60 * 60 * 1000,
    max: 30,
    keyFn: (req) => req.admin?.sub ?? req.ip ?? 'unknown',
  });
  router.post('/uploads/signature', uploadLimiter, uploads.signature);
  router.delete('/uploads', uploadLimiter, uploads.remove);

  router.get('/projects', projects.list);
  router.post('/projects', projects.create);
  router.get('/projects/:slug', projects.detail);
  router.patch('/projects/:slug', projects.update);
  router.delete('/projects/:slug', projects.remove);
  router.post('/projects/:slug/publish', projects.publish);
  router.post('/projects/:slug/unpublish', projects.unpublish);
  router.post('/projects/:slug/archive', projects.archive);
  router.patch('/projects/:slug/visibility', projects.setVisibility);
  router.get('/projects/:slug/docs', documentation.detail);
  router.patch('/projects/:slug/docs', documentation.update);
  router.get('/projects/:slug/architecture', architecture.detail);
  router.patch('/projects/:slug/architecture', architecture.update);
  router.get('/projects/:slug/monitoring', monitoring.projectMonitoring);
  router.put('/projects/:slug/monitoring', monitoring.updateConfig);
  router.patch('/projects/:slug/monitoring', monitoring.patchConfig);
  router.post('/projects/:slug/monitoring/resources', monitoring.createResource);
  router.get('/projects/:slug/tours', tours.list);
  router.post('/projects/:slug/tours', tours.create);
  router.patch('/projects/:slug/tours/order', tours.reorder);
  router.get('/projects/:slug/tours/:tourId', tours.detail);
  router.patch('/projects/:slug/tours/:tourId', tours.update);
  router.delete('/projects/:slug/tours/:tourId', tours.remove);
  router.post('/projects/:slug/tours/:tourId/publish', tours.publish);
  router.post('/projects/:slug/tours/:tourId/unpublish', tours.unpublish);
  router.post('/projects/:slug/tours/:tourId/archive', tours.archive);
  router.get('/projects/:slug/playgrounds', playgrounds.list);
  router.post('/projects/:slug/playgrounds', playgrounds.create);
  router.patch('/projects/:slug/playgrounds/order', playgrounds.reorder);
  router.get('/projects/:slug/playgrounds/:playgroundId', playgrounds.detail);
  router.patch('/projects/:slug/playgrounds/:playgroundId', playgrounds.update);
  router.delete('/projects/:slug/playgrounds/:playgroundId', playgrounds.remove);
  router.post(
    '/projects/:slug/playgrounds/:playgroundId/publish',
    playgrounds.publish,
  );
  router.post(
    '/projects/:slug/playgrounds/:playgroundId/unpublish',
    playgrounds.unpublish,
  );
  router.post(
    '/projects/:slug/playgrounds/:playgroundId/archive',
    playgrounds.archive,
  );
  router.post(
    '/projects/:slug/playgrounds/:playgroundId/duplicate',
    playgrounds.duplicate,
  );

  router.get('/learning-paths', learningPaths.list);
  router.post('/learning-paths', learningPaths.create);
  router.patch('/learning-paths/order', learningPaths.reorder);
  router.get('/learning-paths/slug/:slug', learningPaths.detailBySlug);
  router.get('/learning-paths/:id', learningPaths.detail);
  router.patch('/learning-paths/:id', learningPaths.update);
  router.delete('/learning-paths/:id', learningPaths.remove);
  router.post('/learning-paths/:id/publish', learningPaths.publish);
  router.post('/learning-paths/:id/unpublish', learningPaths.unpublish);
  router.post('/learning-paths/:id/archive', learningPaths.archive);
  router.post('/learning-paths/:id/duplicate', learningPaths.duplicate);

  router.get('/questions/templates', questions.listTemplates);
  router.post('/questions/templates', questions.createTemplate);
  router.patch('/questions/templates/:key', questions.updateTemplate);
  router.delete('/questions/templates/:key', questions.removeTemplate);

  router.get('/projects/:slug/answers', questions.listAnswers);
  router.put('/projects/:slug/answers/:templateKey', questions.upsertAnswer);
  router.delete('/projects/:slug/answers/:templateKey', questions.removeAnswer);

  router.get('/themes', themes.list);
  router.post('/themes', themes.create);
  router.get('/themes/:slug', themes.detail);
  router.patch('/themes/:slug', themes.update);
  router.delete('/themes/:slug', themes.remove);
  router.post('/themes/:slug/publish', themes.publish);
  router.post('/themes/:slug/unpublish', themes.unpublish);
  router.post('/themes/:slug/archive', themes.archive);
  router.post('/themes/:slug/default', themes.setDefault);
  router.post('/themes/:slug/activate', themes.setActive);
  router.post('/themes/:slug/duplicate', themes.duplicate);

  router.get('/analytics/overview', analytics.overview);
  router.get('/analytics/traffic', analytics.traffic);
  router.get('/analytics/projects', analytics.projects);
  router.get('/analytics/discovery', analytics.discovery);
  router.get('/analytics/engagement', analytics.engagement);
  router.get('/analytics/events', analytics.events);
  router.get('/analytics/daily', analytics.daily);
  router.get('/analytics/export', analytics.exportCsv);
  router.post('/analytics/maintenance', analytics.maintenance);
  router.get('/analytics/tours/overview', tourAnalytics.overview);
  router.get('/analytics/tours/timeline', tourAnalytics.timeline);
  router.get('/analytics/tours/performance', tourAnalytics.performance);
  router.get('/analytics/tours/compare', tourAnalytics.compare);
  router.get('/analytics/tours/resources', tourAnalytics.resources);
  router.get(
    '/analytics/projects/:slug/tours/:tourSlug',
    tourAnalytics.detail,
  );
  router.get('/analytics/learning-paths/overview', learningPathAnalytics.overview);
  router.get(
    '/analytics/learning-paths/performance',
    learningPathAnalytics.performance,
  );
  router.get(
    '/analytics/learning-paths/:slug',
    learningPathAnalytics.detail,
  );
  router.get('/analytics/discovery/overview', discoveryAnalytics.overview);
  router.get('/analytics/discovery/breakdown', discoveryAnalytics.breakdown);

  router.get('/discovery/overrides', discovery.listOverrides);
  router.put('/discovery/overrides/:resourceType/:slug', discovery.upsertOverride);
  router.delete('/discovery/overrides/:resourceType/:slug', discovery.deleteOverride);
  router.get('/discovery/config', discovery.getConfig);
  router.put('/discovery/config', discovery.saveConfig);

  router.get('/seo/overview', seo.overview);
  router.get('/seo/projects', seo.list);
  router.get('/seo/projects/:slug', seo.detail);
  router.patch('/seo/projects/:slug', seo.update);
  router.post('/seo/audit/run', seo.runAudit);
  router.get('/seo/internal-links', seo.internalLinks);
  router.get('/seo/insights', seo.insights);

  const checkLimiter = createRateLimit({
    windowMs: 60 * 60 * 1000,
    max: 30,
    keyFn: (req) => req.admin?.sub ?? req.ip ?? 'unknown',
  });
  router.get('/monitoring/overview', monitoring.overview);
  router.get('/monitoring/resources', monitoring.listResources);
  router.patch('/monitoring/resources/:id', monitoring.updateResource);
  router.delete('/monitoring/resources/:id', monitoring.deleteResource);
  router.post(
    '/monitoring/resources/:id/check',
    checkLimiter,
    monitoring.triggerCheck,
  );
  router.get('/monitoring/resources/:id/checks', monitoring.listChecks);
  router.get('/monitoring/notifications', monitoring.listNotifications);
  router.get('/monitoring/incidents', monitoring.listIncidents);
  router.post('/monitoring/incidents', monitoring.createIncident);
  router.patch('/monitoring/incidents/:id', monitoring.updateIncident);
  router.post('/monitoring/incidents/:id/updates', monitoring.addIncidentUpdate);

  router.get('/community/overview', community.overview);
  router.get('/community/audit', community.audit);
  router.get('/community/feedback', community.listFeedback);
  router.get('/community/feedback/:id', community.getFeedback);
  router.patch('/community/feedback/:id', community.updateFeedback);
  router.delete('/community/feedback/:id', community.removeFeedback);
  router.get('/community/discussions', community.listDiscussions);
  router.get('/community/discussions/:id', community.getDiscussion);
  router.patch('/community/discussions/:id', community.updateDiscussion);
  router.delete('/community/discussions/:id', community.removeDiscussion);
  router.post('/community/discussions/:id/replies', community.createReply);
  router.patch('/community/replies/:id', community.updateReply);
  router.delete('/community/replies/:id', community.removeReply);
  router.get('/community/reports', community.listReports);
  router.patch('/community/reports/:id', community.updateReport);

  return router;
}
