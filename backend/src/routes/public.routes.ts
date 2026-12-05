import { Router } from 'express';
import { createPublicProjectsController } from '../controllers/public-projects.controller.js';
import { createPublicQuestionsController } from '../controllers/public-questions.controller.js';
import { createPublicThemesController } from '../controllers/public-themes.controller.js';
import type { PublicRepositories } from '../repositories/index.js';

export function createPublicRouter(repos: PublicRepositories): Router {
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

  return router;
}
