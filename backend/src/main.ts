import { loadEnv } from './config/env.js';
import { createApp } from './app.js';
import {
  closeDatabase,
  ensureIndexes,
} from './providers/database.provider.js';
import {
  createLazyAdminRepositories,
  createLazyAnalyticsRepository,
  createLazyPublicRepositories,
  getAnalyticsRetentionDays,
} from './providers/index.js';
import { tokenService } from './providers/token.provider.js';
import { ensureInitialAdmin } from './usecases/admin-auth.usecase.js';
import { runAnalyticsMaintenance } from './usecases/analytics-report.usecase.js';

const env = loadEnv();
const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`Project Universe API listening on port ${env.PORT}`);
});

ensureIndexes()
  .then(() => console.log('MongoDB indexes ready'))
  .catch((error: unknown) => {
    console.error('MongoDB index setup failed:', error);
  });

const adminRepos = createLazyAdminRepositories();
ensureInitialAdmin(
  { admins: adminRepos.admins, sessions: adminRepos.sessions, tokens: tokenService },
  env,
)
  .then((created) => {
    if (created) {
      console.log('Initial admin account created from environment');
    }
  })
  .catch((error: unknown) => {
    console.error('Initial admin setup failed:', error);
  });

const analyticsMaintenanceDeps = {
  analytics: createLazyAnalyticsRepository(),
  projects: createLazyPublicRepositories().projects,
  retentionDays: getAnalyticsRetentionDays(),
};

function runAnalyticsJob(): void {
  void runAnalyticsMaintenance(analyticsMaintenanceDeps)
    .then((result) => {
      if (result.documentsUpserted > 0 || result.rawEventsPurged > 0) {
        console.log(
          `Analytics maintenance: ${result.documentsUpserted} aggregate docs, ${result.rawEventsPurged} raw events purged`,
        );
      }
    })
    .catch((error: unknown) => {
      console.error('Analytics maintenance failed:', error);
    });
}

runAnalyticsJob();
setInterval(runAnalyticsJob, 60 * 60 * 1000).unref();

server.on('error', (error) => {
  console.error('Failed to start Project Universe API:', error);
  process.exit(1);
});

async function shutdown(): Promise<void> {
  server.close(async () => {
    await closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
