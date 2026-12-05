import { Router } from 'express';
import { createAnalyticsController } from '../controllers/analytics.controller.js';
import { createPublicProjectsController } from '../controllers/public-projects.controller.js';
import { createPublicQuestionsController } from '../controllers/public-questions.controller.js';
import { createPublicThemesController } from '../controllers/public-themes.controller.js';
import { createRateLimit } from '../middlewares/rate-limit.middleware.js';
import type { AnalyticsRepository } from '../repositories/analytics.repository.js';
import type { PublicRepositories } from '../repositories/index.js';
import { getAnalyticsRetentionDays } from '../providers/index.js';
import type { AnalyticsIngestDeps } from '../usecases/analytics-ingest.usecase.js';

export function createPublicRouter(
  repos: PublicRepositories,
  analytics?: AnalyticsRepository,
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

  router.get('/projects', projects.list);
  router.get('/projects/featured', projects.featured);
  router.get('/projects/latest', projects.latest);
  router.get('/projects/categories', projects.categories);
  router.get('/projects/technologies', projects.technologies);
  router.get('/projects/explore', projects.explore);
  router.get('/projects/filters', projects.filters);
  router.get('/projects/compare', projects.compare);
  router.get('/projects/technology/:name', projects.technology);
  router.get('/projects/:slug/related', projects.related);
  router.get('/projects/:slug', projects.detail);

  router.get('/themes/active', themes.active);
  router.get('/themes/:slug', themes.detail);

  router.get('/questions/templates', questions.listTemplates);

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
