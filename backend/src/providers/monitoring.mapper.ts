import type { Document } from 'mongodb';
import type {
  MonitoringCheckResult,
  MonitoringConfig,
  MonitoringDailyAggregate,
  MonitoringErrorCategory,
  MonitoringHealthStatus,
  MonitoringIncident,
  MonitoringIncidentSeverity,
  MonitoringIncidentStatus,
  MonitoringNotification,
  MonitoringNotificationKind,
  MonitoringResourceType,
  MonitoringVisibility,
  MonitoredResource,
} from '../entities/monitoring.entity.js';

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function asRequiredDate(value: unknown, fallback: Date): Date {
  return asDate(value) ?? fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asStringOrNull(value: unknown): string | null {
  const text = asString(value);
  return text ? text : null;
}

function asNumberArray(value: unknown): number[] {
  return Array.isArray(value)
    ? value.filter(
        (entry): entry is number => typeof entry === 'number' && Number.isFinite(entry),
      )
    : [];
}

export function toMonitoringConfig(doc: Document): MonitoringConfig {
  const now = new Date();
  return {
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    enabled: asBoolean(doc.enabled, false),
    visibility: asString(doc.visibility, 'private') as MonitoringVisibility,
    monitoringIntervalMinutes: asNumber(doc.monitoringIntervalMinutes, 15),
    alertThreshold: asNumber(doc.alertThreshold, 3),
    retentionDays: asNumber(doc.retentionDays, 30),
    latencyThresholdMs: asNumber(doc.latencyThresholdMs, 5000),
    lastConfiguredAt: asRequiredDate(doc.lastConfiguredAt, now),
    createdAt: asRequiredDate(doc.createdAt, now),
    updatedAt: asRequiredDate(doc.updatedAt, now),
  };
}

export function toMonitoredResource(doc: Document): MonitoredResource {
  const now = new Date();
  return {
    id: asString(doc.id),
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    name: asString(doc.name),
    description: asString(doc.description),
    type: asString(doc.type, 'website') as MonitoringResourceType,
    url: asString(doc.url),
    enabled: asBoolean(doc.enabled, true),
    visibility: asString(doc.visibility, 'private') as MonitoringVisibility,
    expectedStatusCodes: asNumberArray(doc.expectedStatusCodes),
    timeoutMs: asNumber(doc.timeoutMs, 10000),
    intervalOverrideMinutes: asNumberOrNull(doc.intervalOverrideMinutes),
    group: asStringOrNull(doc.group),
    order: asNumber(doc.order, 0),
    maintenanceMode: asBoolean(doc.maintenanceMode, false),
    latencyThresholdMs: asNumberOrNull(doc.latencyThresholdMs),
    status: asString(doc.status, 'unknown') as MonitoringHealthStatus,
    consecutiveFailures: asNumber(doc.consecutiveFailures, 0),
    lastCheckedAt: asDate(doc.lastCheckedAt),
    lastStatusCode: asNumberOrNull(doc.lastStatusCode),
    lastResponseTimeMs: asNumberOrNull(doc.lastResponseTimeMs),
    nextCheckAt: asDate(doc.nextCheckAt),
    createdAt: asRequiredDate(doc.createdAt, now),
    updatedAt: asRequiredDate(doc.updatedAt, now),
  };
}

export function toMonitoringCheck(doc: Document): MonitoringCheckResult {
  return {
    resourceId: asString(doc.resourceId),
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    status: asString(doc.status, 'unknown') as MonitoringHealthStatus,
    responseStatusCode: asNumberOrNull(doc.responseStatusCode),
    responseTimeMs: asNumberOrNull(doc.responseTimeMs),
    checkedAt: asRequiredDate(doc.checkedAt, new Date(0)),
    errorCategory: asStringOrNull(doc.errorCategory) as MonitoringErrorCategory | null,
    shortPublicMessage: asStringOrNull(doc.shortPublicMessage),
    expiresAt: asRequiredDate(doc.expiresAt, new Date(0)),
  };
}

export function toMonitoringIncident(doc: Document): MonitoringIncident {
  const now = new Date();
  const updates = Array.isArray(doc.updates)
    ? doc.updates
        .map((entry) => {
          if (typeof entry !== 'object' || entry === null) return null;
          const record = entry as Record<string, unknown>;
          const message = asString(record.message);
          if (!message) return null;
          return {
            id: asString(record.id),
            message,
            createdBy: asString(record.createdBy, 'system'),
            createdAt: asRequiredDate(record.createdAt, now),
          };
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    : [];
  return {
    id: asString(doc.id),
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    resourceId: asStringOrNull(doc.resourceId),
    title: asString(doc.title),
    publicDescription: asString(doc.publicDescription),
    status: asString(doc.status, 'investigating') as MonitoringIncidentStatus,
    severity: asString(doc.severity, 'minor') as MonitoringIncidentSeverity,
    startedAt: asRequiredDate(doc.startedAt, now),
    detectedAt: asRequiredDate(doc.detectedAt, now),
    resolvedAt: asDate(doc.resolvedAt),
    createdBy: asString(doc.createdBy, 'system'),
    isAutomatic: asBoolean(doc.isAutomatic, false),
    updates,
    createdAt: asRequiredDate(doc.createdAt, now),
    updatedAt: asRequiredDate(doc.updatedAt, now),
  };
}

export function toMonitoringNotification(doc: Document): MonitoringNotification {
  return {
    id: asString(doc.id),
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    resourceId: asStringOrNull(doc.resourceId),
    incidentId: asStringOrNull(doc.incidentId),
    kind: asString(doc.kind, 'resource-down') as MonitoringNotificationKind,
    title: asString(doc.title),
    message: asString(doc.message),
    dedupeKey: asString(doc.dedupeKey),
    open: asBoolean(doc.open, true),
    createdAt: asRequiredDate(doc.createdAt, new Date(0)),
  };
}

export function toMonitoringDailyAggregate(doc: Document): MonitoringDailyAggregate {
  return {
    key: asString(doc.key),
    resourceId: asString(doc.resourceId),
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    date: asString(doc.date),
    checks: asNumber(doc.checks, 0),
    operational: asNumber(doc.operational, 0),
    degraded: asNumber(doc.degraded, 0),
    down: asNumber(doc.down, 0),
    unknown: asNumber(doc.unknown, 0),
    maintenance: asNumber(doc.maintenance, 0),
    responseTimeSumMs: asNumber(doc.responseTimeSumMs, 0),
    responseTimeMaxMs: asNumber(doc.responseTimeMaxMs, 0),
    responseSamples: asNumber(doc.responseSamples, 0),
    upMs: asNumber(doc.upMs, 0),
    downMs: asNumber(doc.downMs, 0),
    degradedMs: asNumber(doc.degradedMs, 0),
    operationalMs: asNumber(doc.operationalMs, 0),
    maintenanceMs: asNumber(doc.maintenanceMs, 0),
    measuredMs: asNumber(doc.measuredMs, 0),
    updatedAt: asRequiredDate(doc.updatedAt, new Date(0)),
  };
}
