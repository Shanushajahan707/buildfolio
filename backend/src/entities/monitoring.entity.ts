export const MONITORING_RESOURCE_TYPES = [
  'live-demo',
  'api-health',
  'website',
  'documentation',
  'repository',
  'external-dependency',
] as const;
export type MonitoringResourceType = (typeof MONITORING_RESOURCE_TYPES)[number];

export const MONITORING_VISIBILITIES = ['public', 'private'] as const;
export type MonitoringVisibility = (typeof MONITORING_VISIBILITIES)[number];

export const MONITORING_HEALTH_STATUSES = [
  'operational',
  'degraded',
  'down',
  'unknown',
  'maintenance',
] as const;
export type MonitoringHealthStatus = (typeof MONITORING_HEALTH_STATUSES)[number];

export const MONITORING_ERROR_CATEGORIES = [
  'dns',
  'timeout',
  'connection',
  'tls',
  'http-status',
  'redirect',
  'invalid-url',
  'blocked',
  'unknown',
] as const;
export type MonitoringErrorCategory = (typeof MONITORING_ERROR_CATEGORIES)[number];

export const MONITORING_INCIDENT_STATUSES = [
  'investigating',
  'identified',
  'monitoring',
  'resolved',
] as const;
export type MonitoringIncidentStatus =
  (typeof MONITORING_INCIDENT_STATUSES)[number];

export const MONITORING_INCIDENT_SEVERITIES = [
  'minor',
  'major',
  'critical',
] as const;
export type MonitoringIncidentSeverity =
  (typeof MONITORING_INCIDENT_SEVERITIES)[number];

export const MONITORING_NOTIFICATION_KINDS = [
  'resource-down',
  'resource-recovered',
  'incident-created',
  'incident-resolved',
] as const;
export type MonitoringNotificationKind =
  (typeof MONITORING_NOTIFICATION_KINDS)[number];

export interface MonitoringConfig {
  projectId: string;
  projectSlug: string;
  enabled: boolean;
  visibility: MonitoringVisibility;
  monitoringIntervalMinutes: number;
  alertThreshold: number;
  retentionDays: number;
  latencyThresholdMs: number;
  lastConfiguredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface MonitoringConfigWrite {
  enabled: boolean;
  visibility: MonitoringVisibility;
  monitoringIntervalMinutes: number;
  alertThreshold: number;
  retentionDays: number;
  latencyThresholdMs: number;
}

export interface MonitoredResource {
  id: string;
  projectId: string;
  projectSlug: string;
  name: string;
  description: string;
  type: MonitoringResourceType;
  url: string;
  enabled: boolean;
  visibility: MonitoringVisibility;
  expectedStatusCodes: number[];
  timeoutMs: number;
  intervalOverrideMinutes: number | null;
  group: string | null;
  order: number;
  maintenanceMode: boolean;
  latencyThresholdMs: number | null;
  status: MonitoringHealthStatus;
  consecutiveFailures: number;
  lastCheckedAt: Date | null;
  lastStatusCode: number | null;
  lastResponseTimeMs: number | null;
  nextCheckAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MonitoredResourceWrite {
  name: string;
  description: string;
  type: MonitoringResourceType;
  url: string;
  enabled: boolean;
  visibility: MonitoringVisibility;
  expectedStatusCodes: number[];
  timeoutMs: number;
  intervalOverrideMinutes: number | null;
  group: string | null;
  order: number;
  maintenanceMode: boolean;
  latencyThresholdMs: number | null;
}

export interface MonitoringCheckResult {
  resourceId: string;
  projectId: string;
  projectSlug: string;
  status: MonitoringHealthStatus;
  responseStatusCode: number | null;
  responseTimeMs: number | null;
  checkedAt: Date;
  errorCategory: MonitoringErrorCategory | null;
  shortPublicMessage: string | null;
  expiresAt: Date;
}

export interface MonitoringIncidentUpdate {
  id: string;
  message: string;
  createdBy: string;
  createdAt: Date;
}

export interface MonitoringIncident {
  id: string;
  projectId: string;
  projectSlug: string;
  resourceId: string | null;
  title: string;
  publicDescription: string;
  status: MonitoringIncidentStatus;
  severity: MonitoringIncidentSeverity;
  startedAt: Date;
  detectedAt: Date;
  resolvedAt: Date | null;
  createdBy: string;
  isAutomatic: boolean;
  updates: MonitoringIncidentUpdate[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MonitoringIncidentWrite {
  projectId: string;
  projectSlug: string;
  resourceId: string | null;
  title: string;
  publicDescription: string;
  severity: MonitoringIncidentSeverity;
}

export interface MonitoringNotification {
  id: string;
  projectId: string;
  projectSlug: string;
  resourceId: string | null;
  incidentId: string | null;
  kind: MonitoringNotificationKind;
  title: string;
  message: string;
  dedupeKey: string;
  open: boolean;
  createdAt: Date;
}

export interface MonitoringDailyAggregate {
  key: string;
  resourceId: string;
  projectId: string;
  projectSlug: string;
  date: string;
  checks: number;
  operational: number;
  degraded: number;
  down: number;
  unknown: number;
  maintenance: number;
  responseTimeSumMs: number;
  responseTimeMaxMs: number;
  responseSamples: number;
  upMs: number;
  downMs: number;
  degradedMs: number;
  operationalMs: number;
  maintenanceMs: number;
  measuredMs: number;
  updatedAt: Date;
}
