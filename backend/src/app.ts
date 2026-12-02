import express, { type Express } from 'express';
import { healthRouter } from './routes/health.routes.js';
import { createPublicRouter } from './routes/public.routes.js';
import type { PublicRepositories } from './repositories/index.js';
import { createLazyPublicRepositories } from './providers/index.js';
import { notFoundHandler } from './middlewares/not-found.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';

export function createApp(repositories?: PublicRepositories): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/health', healthRouter);
  app.use(
    '/api/public',
    createPublicRouter(repositories ?? createLazyPublicRepositories()),
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
