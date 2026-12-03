import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import { healthRouter } from './routes/health.routes.js';
import { createAdminRouter } from './routes/admin.routes.js';
import { createPublicRouter } from './routes/public.routes.js';
import type { AdminRepositories, PublicRepositories } from './repositories/index.js';
import {
  createLazyAdminRepositories,
  createLazyPublicRepositories,
} from './providers/index.js';
import { notFoundHandler } from './middlewares/not-found.middleware.js';
import { securityHeaders } from './middlewares/security-headers.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';

export function createApp(
  repositories?: PublicRepositories,
  adminRepositories?: AdminRepositories,
): Express {
  const publicRepos = repositories ?? createLazyPublicRepositories();
  const adminRepos = adminRepositories ?? createLazyAdminRepositories();
  const app = express();
  const frontendOrigin = (process.env.FRONTEND_URL ?? 'http://localhost:3000').replace(
    /\/+$/,
    '',
  );

  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(
    '/api',
    cors({
      origin: frontendOrigin,
      credentials: true,
    }),
  );
  app.use('/api/health', healthRouter);
  app.use('/api/public', createPublicRouter(publicRepos));
  app.use('/api/admin', createAdminRouter({ public: publicRepos, admin: adminRepos }));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
