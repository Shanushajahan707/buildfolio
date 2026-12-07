import type { MonitoringCheckResult } from '../entities/monitoring.entity.js';
import type { MonitoringDailyAggregate } from '../entities/monitoring.entity.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
/** Resources are scheduled at most every 24h; look back slightly beyond. */
const STATE_LOOKBACK_MS = 25 * HOUR_MS;
const MAX_CHECKS_PER_RANGE = 20000;

export const AVAILABILITY_WINDOWS = [
  { key: 'day', label: '24 hours', days: 1 },
  { key: 'week', label: '7 days', days: 7 },
  { key: 'month', label: '30 days', days: 30 },
] as const;
export type AvailabilityWindowKey = (typeof AVAILABILITY_WINDOWS)[number]['key'];

export interface IntervalStats {
  measuredMs: number;
  upMs: number;
  downMs: number;
  degradedMs: number;
  operationalMs: number;
  maintenanceMs: number;
  checkCount: number;
  responseSamples: number;
  responseTimeSumMs: number;
  responseTimeMaxMs: number;
}

function emptyStats(): IntervalStats {
  return {
    measuredMs: 0,
    upMs: 0,
    downMs: 0,
    degradedMs: 0,
    operationalMs: 0,
    maintenanceMs: 0,
    checkCount: 0,
    responseSamples: 0,
    responseTimeSumMs: 0,
    responseTimeMaxMs: 0,
  };
}

function mergeStats(into: IntervalStats, add: IntervalStats): IntervalStats {
  into.measuredMs += add.measuredMs;
  into.upMs += add.upMs;
  into.downMs += add.downMs;
  into.degradedMs += add.degradedMs;
  into.operationalMs += add.operationalMs;
  into.maintenanceMs += add.maintenanceMs;
  into.checkCount += add.checkCount;
  into.responseSamples += add.responseSamples;
  into.responseTimeSumMs += add.responseTimeSumMs;
  into.responseTimeMaxMs = Math.max(into.responseTimeMaxMs, add.responseTimeMaxMs);
  return into;
}

/**
 * Interval-based availability over raw check records.
 *
 * Each check's status is treated as the resource state from its `checkedAt`
 * until the next check. Periods before the first known check and periods in
 * `unknown`/`maintenance` state are excluded from the measured denominator —
 * missing checks are never counted as successes.
 *
 * `checks` may include records before `start`; the latest such record
 * determines the state at the window boundary.
 */
export function summarizeCheckIntervals(
  checks: MonitoringCheckResult[],
  start: Date,
  end: Date,
): IntervalStats {
  const stats = emptyStats();
  const startMs = start.getTime();
  const endMs = end.getTime();
  if (endMs <= startMs) return stats;

  const sorted = [...checks].sort(
    (a, b) => a.checkedAt.getTime() - b.checkedAt.getTime(),
  );

  // Determine state at window start from the most recent prior check.
  let currentStatus: MonitoringCheckResult['status'] = 'unknown';
  let cursor = startMs;
  const inWindow: MonitoringCheckResult[] = [];

  for (const check of sorted) {
    const t = check.checkedAt.getTime();
    if (t < startMs) {
      currentStatus = check.status;
      continue;
    }
    if (t >= endMs) break;
    inWindow.push(check);
  }

  const accumulate = (from: number, to: number, status: string) => {
    const duration = Math.max(0, to - from);
    if (duration === 0) return;
    if (status === 'operational' || status === 'degraded' || status === 'down') {
      stats.measuredMs += duration;
      if (status === 'operational') {
        stats.operationalMs += duration;
        stats.upMs += duration;
      } else if (status === 'degraded') {
        stats.degradedMs += duration;
        stats.upMs += duration;
      } else {
        stats.downMs += duration;
      }
    } else if (status === 'maintenance') {
      stats.maintenanceMs += duration;
    }
    // 'unknown' contributes to neither numerator nor denominator.
  };

  for (const check of inWindow) {
    const t = check.checkedAt.getTime();
    accumulate(cursor, t, currentStatus);
    currentStatus = check.status;
    cursor = t;

    stats.checkCount += 1;
    if (check.responseTimeMs !== null) {
      stats.responseSamples += 1;
      stats.responseTimeSumMs += check.responseTimeMs;
      stats.responseTimeMaxMs = Math.max(stats.responseTimeMaxMs, check.responseTimeMs);
    }
  }
  accumulate(cursor, endMs, currentStatus);

  return stats;
}

export interface WindowAvailability {
  window: AvailabilityWindowKey;
  label: string;
  days: number;
  /** Percentage of measured time the resource was operational or degraded. */
  uptimePercent: number | null;
  measuredMs: number;
  upMs: number;
  downMs: number;
  degradedMs: number;
  checkCount: number;
  responseSamples: number;
  responseTimeSumMs: number;
  avgResponseTimeMs: number | null;
  maxResponseTimeMs: number | null;
  /** Completed UTC days covered by data inside the window. */
  measuredDays: number;
  totalDays: number;
  incidentCount: number;
}

interface MutableWindow {
  stats: IntervalStats;
  incidentCount: number;
}

function statsToWindow(
  window: (typeof AVAILABILITY_WINDOWS)[number],
  mutable: MutableWindow,
): WindowAvailability {
  const { stats } = mutable;
  return {
    window: window.key,
    label: window.label,
    days: window.days,
    uptimePercent:
      stats.measuredMs > 0
        ? Math.round((stats.upMs / stats.measuredMs) * 10000) / 100
        : null,
    measuredMs: stats.measuredMs,
    upMs: stats.upMs,
    downMs: stats.downMs,
    degradedMs: stats.degradedMs,
    checkCount: stats.checkCount,
    responseSamples: stats.responseSamples,
    responseTimeSumMs: stats.responseTimeSumMs,
    avgResponseTimeMs:
      stats.responseSamples > 0
        ? Math.round(stats.responseTimeSumMs / stats.responseSamples)
        : null,
    maxResponseTimeMs: stats.responseSamples > 0 ? stats.responseTimeMaxMs : null,
    measuredDays: 0,
    totalDays: window.days,
    incidentCount: mutable.incidentCount,
  };
}

function utcDayStart(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function utcDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/**
 * Computes availability for one resource across the standard windows.
 *
 * Completed UTC days are served from daily aggregates when present; the
 * partial head/tail of each window (and any day missing an aggregate but
 * still inside check retention) is computed live from raw check records.
 */
export async function getResourceAvailability(
  repo: MonitoringRepository,
  resourceId: string,
  now: Date = new Date(),
): Promise<Record<AvailabilityWindowKey, WindowAvailability>> {
  const result = {} as Record<AvailabilityWindowKey, WindowAvailability>;

  for (const window of AVAILABILITY_WINDOWS) {
    const windowStart = new Date(now.getTime() - window.days * DAY_MS);
    const mutable: MutableWindow = {
      stats: emptyStats(),
      incidentCount: 0,
    };

    const todayStart = utcDayStart(now);
    // First UTC midnight strictly after windowStart = start of first
    // completed day inside the window.
    const firstCompleted = addDays(utcDayStart(windowStart), DAY_MS);
    const hasCompletedDays = firstCompleted.getTime() < todayStart.getTime();

    const ranges: Array<{ start: Date; end: Date }> = [];
    if (windowStart.getTime() < firstCompleted.getTime()) {
      ranges.push({ start: windowStart, end: firstCompleted });
    }
    ranges.push({ start: todayStart, end: now });

    // Completed days → daily aggregates (with raw fallback per missing day).
    let measuredDays = 0;
    if (hasCompletedDays) {
      const sinceDate = utcDateString(firstCompleted);
      const untilDate = utcDateString(addDays(todayStart, -DAY_MS));
      const aggregates = await repo.listDailyAggregates(
        [resourceId],
        sinceDate,
        untilDate,
      );
      const byDate = new Map(aggregates.map((agg) => [agg.date, agg]));

      let day = firstCompleted;
      while (day.getTime() < todayStart.getTime()) {
        const dateStr = utcDateString(day);
        const agg = byDate.get(dateStr);
        if (agg) {
          mergeStats(mutable.stats, {
            measuredMs: agg.measuredMs,
            upMs: agg.upMs,
            downMs: agg.downMs,
            degradedMs: agg.degradedMs,
            operationalMs: agg.operationalMs,
            maintenanceMs: agg.maintenanceMs,
            checkCount: agg.checks,
            responseSamples: agg.responseSamples,
            responseTimeSumMs: agg.responseTimeSumMs,
            responseTimeMaxMs: agg.responseTimeMaxMs,
          });
          measuredDays += 1;
        } else {
          // Aggregate missing — try raw checks for that day (bounded by TTL).
          const dayEnd = addDays(day, DAY_MS);
          const checks = await repo.listChecksForResource(
            resourceId,
            new Date(day.getTime() - STATE_LOOKBACK_MS),
            dayEnd,
            MAX_CHECKS_PER_RANGE,
          );
          const dayStats = summarizeCheckIntervals(checks, day, dayEnd);
          if (dayStats.checkCount > 0 || dayStats.measuredMs > 0) {
            mergeStats(mutable.stats, dayStats);
            measuredDays += 1;
          }
        }
        day = addDays(day, DAY_MS);
      }
    }

    // Partial ranges → raw checks.
    for (const range of ranges) {
      if (range.end.getTime() <= range.start.getTime()) continue;
      const checks = await repo.listChecksForResource(
        resourceId,
        new Date(range.start.getTime() - STATE_LOOKBACK_MS),
        range.end,
        MAX_CHECKS_PER_RANGE,
      );
      mergeStats(
        mutable.stats,
        summarizeCheckIntervals(checks, range.start, range.end),
      );
    }

    const incidents = await repo.listIncidents({
      resourceId,
      since: windowStart,
      limit: 500,
    });
    mutable.incidentCount = incidents.length;

    const availability = statsToWindow(window, mutable);
    availability.measuredDays = measuredDays;
    result[window.key] = availability;
  }

  return result;
}

/** Merges per-resource window stats into a single combined view. */
export function mergeAvailabilityWindows(
  windows: Array<Record<AvailabilityWindowKey, WindowAvailability>>,
): Record<AvailabilityWindowKey, WindowAvailability> {
  const merged = {} as Record<AvailabilityWindowKey, WindowAvailability>;
  for (const window of AVAILABILITY_WINDOWS) {
    const acc: MutableWindow = { stats: emptyStats(), incidentCount: 0 };
    let measuredDays = 0;
    for (const entry of windows) {
      const w = entry[window.key];
      mergeStats(acc.stats, {
        measuredMs: w.measuredMs,
        upMs: w.upMs,
        downMs: w.downMs,
        degradedMs: w.degradedMs,
        operationalMs: 0,
        maintenanceMs: 0,
        checkCount: w.checkCount,
        responseSamples: w.responseSamples,
        responseTimeSumMs: w.responseTimeSumMs,
        responseTimeMaxMs: w.maxResponseTimeMs ?? 0,
      });
      acc.incidentCount += w.incidentCount;
      measuredDays += w.measuredDays;
    }
    const out = statsToWindow(window, acc);
    out.measuredDays = measuredDays;
    merged[window.key] = out;
  }
  return merged;
}

export interface DailyRollupResult {
  resourceId: string;
  date: string;
  aggregate: Omit<MonitoringDailyAggregate, 'updatedAt'>;
}

/**
 * Computes the daily aggregate for one resource on one UTC day from raw
 * check records. Used by the scheduled maintenance job.
 */
export async function rollupResourceDay(
  repo: MonitoringRepository,
  resource: { id: string; projectId: string; projectSlug: string },
  date: Date,
): Promise<DailyRollupResult> {
  const dayStart = utcDayStart(date);
  const dayEnd = addDays(dayStart, DAY_MS);
  const dateStr = utcDateString(dayStart);

  const checks = await repo.listChecksForResource(
    resource.id,
    new Date(dayStart.getTime() - STATE_LOOKBACK_MS),
    dayEnd,
    MAX_CHECKS_PER_RANGE,
  );
  const dayChecks = checks.filter(
    (check) =>
      check.checkedAt.getTime() >= dayStart.getTime() &&
      check.checkedAt.getTime() < dayEnd.getTime(),
  );
  const stats = summarizeCheckIntervals(checks, dayStart, dayEnd);

  const counts = { operational: 0, degraded: 0, down: 0, unknown: 0, maintenance: 0 };
  for (const check of dayChecks) {
    if (check.status in counts) {
      counts[check.status as keyof typeof counts] += 1;
    }
  }

  return {
    resourceId: resource.id,
    date: dateStr,
    aggregate: {
      key: `${resource.id}:${dateStr}`,
      resourceId: resource.id,
      projectId: resource.projectId,
      projectSlug: resource.projectSlug,
      date: dateStr,
      checks: dayChecks.length,
      ...counts,
      responseTimeSumMs: stats.responseTimeSumMs,
      responseTimeMaxMs: stats.responseTimeMaxMs,
      responseSamples: stats.responseSamples,
      upMs: stats.upMs,
      downMs: stats.downMs,
      degradedMs: stats.degradedMs,
      operationalMs: stats.operationalMs,
      maintenanceMs: stats.maintenanceMs,
      measuredMs: stats.measuredMs,
    },
  };
}
