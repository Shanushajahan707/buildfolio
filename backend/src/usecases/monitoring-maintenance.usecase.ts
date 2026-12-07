import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import { rollupResourceDay } from './monitoring-metrics.usecase.js';

export interface MonitoringMaintenanceDeps {
  monitoring: MonitoringRepository;
  aggregateRetentionDays: number;
}

export interface MonitoringMaintenanceResult {
  configsProcessed: number;
  daysRolledUp: number;
  aggregatesPurged: number;
}

function utcDayStart(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

/**
 * Rolls up yesterday's (UTC) raw check records into daily aggregates for
 * every enabled monitoring config, then purges aggregates older than the
 * configured retention. Idempotent: aggregates are upserted by key.
 */
export async function runMonitoringMaintenance(
  deps: MonitoringMaintenanceDeps,
  now: Date = new Date(),
): Promise<MonitoringMaintenanceResult> {
  const result: MonitoringMaintenanceResult = {
    configsProcessed: 0,
    daysRolledUp: 0,
    aggregatesPurged: 0,
  };

  const configs = await deps.monitoring.listEnabledConfigs();
  const yesterday = new Date(utcDayStart(now).getTime() - 24 * 60 * 60 * 1000);
  // Also refresh today-so-far so dashboards have partial-day data; the
  // aggregate for the current day is overwritten on each maintenance run.
  const days = [yesterday, utcDayStart(now)];

  for (const config of configs) {
    result.configsProcessed += 1;
    const resources = await deps.monitoring.listResourcesForProject(
      config.projectId,
    );
    for (const resource of resources) {
      for (const day of days) {
        try {
          const { aggregate } = await rollupResourceDay(
            deps.monitoring,
            resource,
            day,
          );
          if (aggregate.checks > 0 || aggregate.measuredMs > 0) {
            await deps.monitoring.upsertDailyAggregate({
              ...aggregate,
              updatedAt: now,
            });
            result.daysRolledUp += 1;
          }
        } catch {
          // A single resource/day failure must not stop the maintenance run.
        }
      }
    }
  }

  const cutoff = new Date(
    now.getTime() - deps.aggregateRetentionDays * 24 * 60 * 60 * 1000,
  );
  result.aggregatesPurged = await deps.monitoring.purgeDailyAggregatesBefore(
    cutoff.toISOString().slice(0, 10),
  );

  return result;
}
