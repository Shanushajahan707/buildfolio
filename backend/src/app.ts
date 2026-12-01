import express, { type Express } from 'express';
import { healthRouter } from './routes/health.routes.js';
import { notFoundHandler } from './middlewares/not-found.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/health', healthRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
