import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import { createHealthRouter } from './routes/health.routes.js';
import { pingDatabase } from './providers/database.provider.js';
import { createAdminRouter } from './routes/admin.routes.js';
import { createPublicRouter } from './routes/public.routes.js';
import type { AnalyticsRepository } from './repositories/analytics.repository.js';
import type { DiscoveryRepository } from './repositories/discovery.repository.js';
import type { LearningPathRepository } from './repositories/learning-path.repository.js';
import type { MonitoringRepository } from './repositories/monitoring.repository.js';
import type { PlaygroundRepository } from './repositories/playground.repository.js';
import type { TourRepository } from './repositories/tour.repository.js';
import type { AdminRepositories, PublicRepositories } from './repositories/index.js';
import {
  createLazyAdminRepositories,
  createLazyAnalyticsRepository,
  createLazyDiscoveryRepository,
  createLazyLearningPathRepository,
  createLazyMonitoringRepository,
  createLazyPlaygroundRepository,
  createLazyPublicRepositories,
  createLazyTourRepository,
} from './providers/index.js';
import { getAllowedOrigins } from './config/allowed-origins.js';
import { requestLogger } from './middlewares/request-log.middleware.js';
import { notFoundHandler } from './middlewares/not-found.middleware.js';
import { securityHeaders } from './middlewares/security-headers.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';

export function createApp(
  repositories?: PublicRepositories,
  adminRepositories?: AdminRepositories,
  analytics?: AnalyticsRepository,
  monitoring?: MonitoringRepository,
  tours?: TourRepository,
  playgrounds?: PlaygroundRepository,
  learningPaths?: LearningPathRepository,
  discovery?: DiscoveryRepository,
): Express {
  const publicRepos = repositories ?? createLazyPublicRepositories();
  const adminRepos = adminRepositories ?? createLazyAdminRepositories();
  const analyticsRepo = analytics ?? createLazyAnalyticsRepository();
  const monitoringRepo = monitoring ?? createLazyMonitoringRepository();
  const toursRepo = tours ?? createLazyTourRepository();
  const playgroundsRepo = playgrounds ?? createLazyPlaygroundRepository();
  const learningPathsRepo =
    learningPaths ?? createLazyLearningPathRepository();
  const discoveryRepo = discovery ?? createLazyDiscoveryRepository();
  const app = express();

  app.disable('x-powered-by');
  // Render sits behind a single proxy hop; trust it so req.ip reflects the client
  // IP for rate limiting instead of the load balancer address.
  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(requestLogger);
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(
    '/api',
    cors({
      origin: getAllowedOrigins(),
      credentials: true,
    }),
  );
  app.use('/api/health', createHealthRouter(pingDatabase));
  app.use(
    '/api/public',
    createPublicRouter(
      publicRepos,
      analyticsRepo,
      monitoringRepo,
      toursRepo,
      playgroundsRepo,
      learningPathsRepo,
      discoveryRepo,
    ),
  );
  app.use(
    '/api/admin',
    createAdminRouter({
      public: publicRepos,
      admin: adminRepos,
      analytics: analyticsRepo,
      monitoring: monitoringRepo,
      tours: toursRepo,
      playgrounds: playgroundsRepo,
      learningPaths: learningPathsRepo,
      discovery: discoveryRepo,
    }),
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
