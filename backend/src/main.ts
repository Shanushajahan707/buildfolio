import { loadEnv } from './config/env.js';
import { createApp } from './app.js';
import {
  closeDatabase,
  ensureIndexes,
} from './providers/database.provider.js';
import {
  createLazyAdminRepositories,
  createLazyAnalyticsRepository,
  createLazyMonitoringRepository,
  createLazyPublicRepositories,
  getAnalyticsRetentionDays,
  getMonitoringAggregateRetentionDays,
} from './providers/index.js';
import { tokenService } from './providers/token.provider.js';
import { ensureInitialAdmin } from './usecases/admin-auth.usecase.js';
import { runAnalyticsMaintenance } from './usecases/analytics-report.usecase.js';
import { runMonitoringCycle } from './usecases/monitoring-engine.usecase.js';
import { runMonitoringMaintenance } from './usecases/monitoring-maintenance.usecase.js';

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

const monitoringDeps = { monitoring: createLazyMonitoringRepository() };
let monitoringCycleRunning = false;

function runMonitoringJob(): void {
  // In-process guard prevents overlapping cycles; per-resource in-flight
  // guards inside the engine prevent duplicate checks for the same resource.
  if (monitoringCycleRunning) return;
  monitoringCycleRunning = true;
  void runMonitoringCycle(monitoringDeps)
    .then((result) => {
      if (result.checked > 0 || result.failed > 0) {
        console.log(
          `Monitoring cycle: ${result.checked} checked, ${result.skipped} skipped, ${result.failed} failed (${result.due} due)`,
        );
      }
    })
    .catch((error: unknown) => {
      console.error('Monitoring cycle failed:', error);
    })
    .finally(() => {
      monitoringCycleRunning = false;
    });
}

function runMonitoringMaintenanceJob(): void {
  void runMonitoringMaintenance({
    monitoring: monitoringDeps.monitoring,
    aggregateRetentionDays: getMonitoringAggregateRetentionDays(),
  })
    .then((result) => {
      if (result.daysRolledUp > 0 || result.aggregatesPurged > 0) {
        console.log(
          `Monitoring maintenance: ${result.daysRolledUp} daily aggregates, ${result.aggregatesPurged} purged`,
        );
      }
    })
    .catch((error: unknown) => {
      console.error('Monitoring maintenance failed:', error);
    });
}

// First cycle shortly after boot so freshly deployed instances do not wait a
// full interval; subsequent cycles run every minute.
setTimeout(runMonitoringJob, 15 * 1000).unref();
setInterval(runMonitoringJob, 60 * 1000).unref();
setTimeout(runMonitoringMaintenanceJob, 60 * 1000).unref();
setInterval(runMonitoringMaintenanceJob, 60 * 60 * 1000).unref();

server.on('error', (error) => {
  console.error('Failed to start Project Universe API:', error);
  process.exit(1);
});

function logFatal(kind: string, error: unknown): void {
  console.error(
    JSON.stringify({
      ts: new Date().toISOString(),
      level: 'error',
      msg: kind,
      error:
        error instanceof Error
          ? { name: error.name, message: error.message, stack: error.stack }
          : { message: String(error) },
    }),
  );
}

process.on('unhandledRejection', (reason) => {
  logFatal('unhandled_rejection', reason);
});

process.on('uncaughtException', (error) => {
  logFatal('uncaught_exception', error);
  process.exit(1);
});

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function shutdown(signal: string): Promise<void> {
  console.log(
    JSON.stringify({
      ts: new Date().toISOString(),
      level: 'info',
      msg: 'shutdown_started',
      signal,
    }),
  );
  const forceExit = setTimeout(() => {
    console.error('Graceful shutdown timed out; forcing exit');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  server.close(async () => {
    try {
      await closeDatabase();
    } finally {
      clearTimeout(forceExit);
      process.exit(0);
    }
  });
  // Node >=18.2: close idle keep-alive sockets so server.close() can finish.
  server.closeIdleConnections?.();
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
