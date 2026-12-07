import type {
  MonitoringCheckResult,
  MonitoringConfig,
  MonitoringHealthStatus,
  MonitoredResource,
} from '../entities/monitoring.entity.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import { AppError } from '../utils/app-error.js';
import {
  probeResource,
  type ProbeOutcome,
} from './monitoring-probe.usecase.js';

export interface MonitoringEngineDeps {
  monitoring: MonitoringRepository;
}

/** Resource ids with a check currently executing (scheduled or manual). */
export const activeResourceChecks = new Set<string>();

const DEFAULT_BATCH_LIMIT = 200;
const DEFAULT_CONCURRENCY = 4;
const MIN_INTERVAL_MINUTES = 5;

export interface MonitoringCycleResult {
  due: number;
  checked: number;
  skipped: number;
  failed: number;
}

export interface CheckClassification {
  status: MonitoringHealthStatus;
  consecutiveFailures: number;
  errorCategory: MonitoringCheckResult['errorCategory'];
  shortPublicMessage: string | null;
  responseStatusCode: number | null;
  responseTimeMs: number | null;
}

function clampInterval(minutes: number): number {
  return Math.min(Math.max(minutes, MIN_INTERVAL_MINUTES), 24 * 60);
}

function resourceIntervalMinutes(
  resource: MonitoredResource,
  config: MonitoringConfig,
): number {
  return clampInterval(
    resource.intervalOverrideMinutes ?? config.monitoringIntervalMinutes,
  );
}

function latencyThreshold(
  resource: MonitoredResource,
  config: MonitoringConfig,
): number {
  return resource.latencyThresholdMs ?? config.latencyThresholdMs;
}

/**
 * Deterministic classification of a single probe outcome.
 *
 * - Expected status + within latency budget → operational.
 * - Expected status + slow → degraded (service is up but impaired).
 * - Unexpected status or transport failure → failure; degraded until the
 *   configured consecutive-failure threshold is reached, then down.
 */
export function classifyCheckOutcome(
  resource: MonitoredResource,
  config: MonitoringConfig,
  outcome: ProbeOutcome,
): CheckClassification {
  if (outcome.kind === 'response') {
    const expected = resource.expectedStatusCodes.includes(outcome.statusCode);
    if (expected) {
      const slow = outcome.responseTimeMs > latencyThreshold(resource, config);
      return {
        status: slow ? 'degraded' : 'operational',
        consecutiveFailures: 0,
        errorCategory: null,
        shortPublicMessage: slow
          ? 'Response slower than expected'
          : null,
        responseStatusCode: outcome.statusCode,
        responseTimeMs: outcome.responseTimeMs,
      };
    }
    const failures = resource.consecutiveFailures + 1;
    const isRedirect = outcome.statusCode >= 300 && outcome.statusCode < 400;
    const down = failures >= config.alertThreshold;
    return {
      status: down ? 'down' : 'degraded',
      consecutiveFailures: failures,
      errorCategory: isRedirect ? 'redirect' : 'http-status',
      shortPublicMessage: `Unexpected HTTP ${outcome.statusCode}`,
      responseStatusCode: outcome.statusCode,
      responseTimeMs: outcome.responseTimeMs,
    };
  }

  const failures = resource.consecutiveFailures + 1;
  const down = failures >= config.alertThreshold;
  return {
    status: down ? 'down' : 'degraded',
    consecutiveFailures: failures,
    errorCategory: outcome.errorCategory,
    shortPublicMessage: outcome.publicMessage,
    responseStatusCode: null,
    responseTimeMs: outcome.responseTimeMs,
  };
}

async function recordNotification(
  deps: MonitoringEngineDeps,
  input: {
    projectId: string;
    projectSlug: string;
    resourceId: string | null;
    incidentId: string | null;
    kind: 'resource-down' | 'resource-recovered' | 'incident-created' | 'incident-resolved';
    title: string;
    message: string;
    dedupeKey: string;
  },
): Promise<void> {
  try {
    await deps.monitoring.createNotification(input);
  } catch {
    // Notifications are best-effort audit records; never fail a check cycle.
  }
}

/**
 * Applies a probe outcome to a resource: persists the check record, updates
 * runtime state, and drives incident/notification transitions.
 */
export async function applyCheckOutcome(
  deps: MonitoringEngineDeps,
  resource: MonitoredResource,
  config: MonitoringConfig,
  outcome: ProbeOutcome,
  checkedAt: Date,
): Promise<void> {
  const previousStatus = resource.status;
  const classification = classifyCheckOutcome(resource, config, outcome);

  const check: MonitoringCheckResult = {
    resourceId: resource.id,
    projectId: resource.projectId,
    projectSlug: resource.projectSlug,
    status: classification.status,
    responseStatusCode: classification.responseStatusCode,
    responseTimeMs: classification.responseTimeMs,
    checkedAt,
    errorCategory: classification.errorCategory,
    shortPublicMessage: classification.shortPublicMessage,
    expiresAt: new Date(
      checkedAt.getTime() + config.retentionDays * 24 * 60 * 60 * 1000,
    ),
  };
  await deps.monitoring.insertCheck(check);

  const nextCheckAt = new Date(
    checkedAt.getTime() +
      resourceIntervalMinutes(resource, config) * 60 * 1000,
  );
  await deps.monitoring.updateResourceRuntime(resource.id, {
    status: classification.status,
    consecutiveFailures: classification.consecutiveFailures,
    lastCheckedAt: checkedAt,
    lastStatusCode: classification.responseStatusCode,
    lastResponseTimeMs: classification.responseTimeMs,
    nextCheckAt,
  });

  const enteredDown = classification.status === 'down' && previousStatus !== 'down';
  const recovered =
    classification.status === 'operational' &&
    previousStatus !== 'operational' &&
    previousStatus !== 'unknown';

  if (enteredDown) {
    const existing = await deps.monitoring.findOpenAutomaticIncident(resource.id);
    let incidentId: string | null = existing?.id ?? null;
    if (!existing) {
      const incident = await deps.monitoring.createIncident(
        {
          projectId: resource.projectId,
          projectSlug: resource.projectSlug,
          resourceId: resource.id,
          title: `${resource.name} is down`,
          publicDescription:
            'This monitored service is currently unreachable. We are investigating.',
          severity: 'major',
        },
        { isAutomatic: true, createdBy: 'system' },
      );
      incidentId = incident.id;
      await recordNotification(deps, {
        projectId: resource.projectId,
        projectSlug: resource.projectSlug,
        resourceId: resource.id,
        incidentId: incident.id,
        kind: 'incident-created',
        title: `Incident: ${resource.name} is down`,
        message: incident.publicDescription,
        dedupeKey: `incident-created:${incident.id}`,
      });
    }
    await recordNotification(deps, {
      projectId: resource.projectId,
      projectSlug: resource.projectSlug,
      resourceId: resource.id,
      incidentId,
      kind: 'resource-down',
      title: `${resource.name} is down`,
      message: classification.shortPublicMessage ?? 'Service unreachable',
      dedupeKey: `resource-down:${resource.id}`,
    });
  }

  if (recovered) {
    const resolved = await deps.monitoring.resolveAutomaticIncidentsForResource(
      resource.id,
      checkedAt,
    );
    await deps.monitoring.closeOpenNotifications([
      `resource-down:${resource.id}`,
      `resource-recovered:${resource.id}`,
    ]);
    for (const incident of resolved) {
      await recordNotification(deps, {
        projectId: resource.projectId,
        projectSlug: resource.projectSlug,
        resourceId: resource.id,
        incidentId: incident.id,
        kind: 'incident-resolved',
        title: `Incident resolved: ${resource.name}`,
        message: 'The service recovered and the incident was resolved.',
        dedupeKey: `incident-resolved:${incident.id}`,
      });
    }
    if (resolved.length > 0 || previousStatus === 'down' || previousStatus === 'degraded') {
      await recordNotification(deps, {
        projectId: resource.projectId,
        projectSlug: resource.projectSlug,
        resourceId: resource.id,
        incidentId: null,
        kind: 'resource-recovered',
        title: `${resource.name} recovered`,
        message: 'The service is responding normally again.',
        dedupeKey: `resource-recovered:${resource.id}`,
      });
    }
  }
}

async function processResource(
  deps: MonitoringEngineDeps,
  resource: MonitoredResource,
  config: MonitoringConfig,
): Promise<void> {
  if (activeResourceChecks.has(resource.id)) {
    return;
  }
  activeResourceChecks.add(resource.id);
  try {
    const now = new Date();
    const nextCheckAt = new Date(
      now.getTime() + resourceIntervalMinutes(resource, config) * 60 * 1000,
    );

    if (resource.maintenanceMode) {
      if (resource.status !== 'maintenance') {
        const check: MonitoringCheckResult = {
          resourceId: resource.id,
          projectId: resource.projectId,
          projectSlug: resource.projectSlug,
          status: 'maintenance',
          responseStatusCode: null,
          responseTimeMs: null,
          checkedAt: now,
          errorCategory: null,
          shortPublicMessage: 'Under maintenance',
          expiresAt: new Date(
            now.getTime() + config.retentionDays * 24 * 60 * 60 * 1000,
          ),
        };
        await deps.monitoring.insertCheck(check);
      }
      await deps.monitoring.updateResourceRuntime(resource.id, {
        status: 'maintenance',
        nextCheckAt,
      });
      return;
    }

    const outcome = await probeResource(resource);
    await applyCheckOutcome(deps, resource, config, outcome, new Date());
  } finally {
    activeResourceChecks.delete(resource.id);
  }
}

/**
 * Runs one bounded monitoring cycle over resources that are due.
 * Safe to invoke on an interval; per-resource in-flight guards prevent
 * overlapping checks for the same resource.
 */
export async function runMonitoringCycle(
  deps: MonitoringEngineDeps,
  options: { limit?: number; concurrency?: number } = {},
): Promise<MonitoringCycleResult> {
  const now = new Date();
  const limit = options.limit ?? DEFAULT_BATCH_LIMIT;
  const concurrency = Math.max(
    1,
    Math.min(options.concurrency ?? DEFAULT_CONCURRENCY, 8),
  );

  const due = await deps.monitoring.listResourcesDue(now, limit);
  const result: MonitoringCycleResult = {
    due: due.length,
    checked: 0,
    skipped: 0,
    failed: 0,
  };
  if (due.length === 0) return result;

  const projectIds = [...new Set(due.map((resource) => resource.projectId))];
  const configEntries = await Promise.all(
    projectIds.map(async (projectId) => {
      const config = await deps.monitoring.getConfig(projectId);
      return [projectId, config] as const;
    }),
  );
  const configs = new Map(configEntries);

  const eligible = due.filter((resource) => {
    const config = configs.get(resource.projectId);
    if (!config?.enabled || !resource.enabled) {
      result.skipped += 1;
      return false;
    }
    if (activeResourceChecks.has(resource.id)) {
      result.skipped += 1;
      return false;
    }
    return true;
  });

  let cursor = 0;
  async function worker(): Promise<void> {
    while (cursor < eligible.length) {
      const index = cursor;
      cursor += 1;
      const resource = eligible[index];
      if (!resource) continue;
      const config = configs.get(resource.projectId);
      if (!config) continue;
      try {
        await processResource(deps, resource, config);
        result.checked += 1;
      } catch {
        result.failed += 1;
        // Ensure a failure cannot hot-loop the resource: push the next
        // scheduled check forward by the configured interval.
        try {
          await deps.monitoring.updateResourceRuntime(resource.id, {
            nextCheckAt: new Date(
              now.getTime() +
                resourceIntervalMinutes(resource, config) * 60 * 1000,
            ),
          });
        } catch {
          // ignore
        }
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, eligible.length) }, () =>
      worker(),
    ),
  );
  return result;
}

/**
 * Admin-triggered manual check for a single resource. Shares the same
 * in-flight guard as scheduled checks so a resource is never probed twice
 * concurrently.
 */
export async function runManualResourceCheck(
  deps: MonitoringEngineDeps,
  resourceId: string,
): Promise<MonitoredResource> {
  const resource = await deps.monitoring.findResource(resourceId);
  if (!resource) {
    throw new AppError(404, 'Monitored resource not found', 'RESOURCE_NOT_FOUND');
  }
  if (activeResourceChecks.has(resource.id)) {
    throw new AppError(
      409,
      'A check is already running for this resource',
      'CHECK_IN_PROGRESS',
    );
  }
  const config = await deps.monitoring.getConfig(resource.projectId);
  if (!config) {
    throw new AppError(
      409,
      'Monitoring is not configured for this project',
      'MONITORING_NOT_CONFIGURED',
    );
  }

  // Per-resource cooldown to bound manual check abuse.
  const cooldownMs = 30 * 1000;
  if (
    resource.lastCheckedAt &&
    Date.now() - resource.lastCheckedAt.getTime() < cooldownMs
  ) {
    throw new AppError(
      429,
      'This resource was checked very recently; try again shortly',
      'CHECK_RATE_LIMITED',
    );
  }

  activeResourceChecks.add(resource.id);
  try {
    const now = new Date();
    if (resource.maintenanceMode) {
      await deps.monitoring.updateResourceRuntime(resource.id, {
        status: 'maintenance',
        lastCheckedAt: now,
      });
    } else {
      const outcome = await probeResource(resource);
      await applyCheckOutcome(deps, resource, config, outcome, now);
      // Push the scheduled check out so the manual run is not duplicated.
      await deps.monitoring.updateResourceRuntime(resource.id, {
        nextCheckAt: new Date(
          now.getTime() + resourceIntervalMinutes(resource, config) * 60 * 1000,
        ),
      });
    }
  } finally {
    activeResourceChecks.delete(resource.id);
  }

  const updated = await deps.monitoring.findResource(resource.id);
  return updated ?? resource;
}
