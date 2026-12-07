export const MONITORING_RESOURCE_TYPES = [
  "live-demo",
  "api-health",
  "website",
  "documentation",
  "repository",
  "external-dependency",
] as const;
export type MonitoringResourceType = (typeof MONITORING_RESOURCE_TYPES)[number];

export const MONITORING_VISIBILITIES = ["public", "private"] as const;
export type MonitoringVisibility = (typeof MONITORING_VISIBILITIES)[number];

export const MONITORING_HEALTH_STATUSES = [
  "operational",
  "degraded",
  "down",
  "unknown",
  "maintenance",
] as const;
export type MonitoringHealthStatus = (typeof MONITORING_HEALTH_STATUSES)[number];

export const MONITORING_INCIDENT_STATUSES = [
  "investigating",
  "identified",
  "monitoring",
  "resolved",
] as const;
export type MonitoringIncidentStatus = (typeof MONITORING_INCIDENT_STATUSES)[number];

export const MONITORING_INCIDENT_SEVERITIES = [
  "minor",
  "major",
  "critical",
] as const;
export type MonitoringIncidentSeverity =
  (typeof MONITORING_INCIDENT_SEVERITIES)[number];

export interface MonitoringConfig {
  projectId: string;
  projectSlug: string;
  enabled: boolean;
  visibility: MonitoringVisibility;
  monitoringIntervalMinutes: number;
  alertThreshold: number;
  retentionDays: number;
  latencyThresholdMs: number;
  lastConfiguredAt: string;
  createdAt: string;
  updatedAt: string;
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
  lastCheckedAt: string | null;
  lastStatusCode: number | null;
  lastResponseTimeMs: number | null;
  nextCheckAt: string | null;
  createdAt: string;
  updatedAt: string;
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
  checkedAt: string;
  errorCategory: string | null;
  shortPublicMessage: string | null;
  expiresAt: string;
}

export interface MonitoringIncidentUpdate {
  id: string;
  message: string;
  createdBy: string;
  createdAt: string;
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
  startedAt: string;
  detectedAt: string;
  resolvedAt: string | null;
  createdBy: string;
  isAutomatic: boolean;
  updates: MonitoringIncidentUpdate[];
  createdAt: string;
  updatedAt: string;
}

export interface MonitoringNotification {
  id: string;
  projectId: string;
  projectSlug: string;
  resourceId: string | null;
  incidentId: string | null;
  kind: string;
  title: string;
  message: string;
  dedupeKey: string;
  open: boolean;
  createdAt: string;
}

export interface MonitoringOverview {
  monitoredProjects: number;
  enabledProjects: number;
  totalResources: number;
  enabledResources: number;
  operational: number;
  degraded: number;
  down: number;
  unknown: number;
  maintenance: number;
  activeIncidents: number;
  recentChecks: number;
  recentNotifications: number;
}

export interface MonitoringProjectOverview {
  project: { id: string; slug: string; title: string };
  config: MonitoringConfig | null;
  resources: MonitoredResource[];
}

// ----- public DTOs (mirror backend public.dto.ts) -----

export interface PublicMonitoringAvailability {
  uptimePercent: number | null;
  measuredDays: number;
  totalDays: number;
}

export interface PublicMonitoringDay {
  date: string;
  uptimePercent: number | null;
  avgResponseTimeMs: number | null;
  maxResponseTimeMs: number | null;
  checks: number;
}

export interface PublicMonitoringResource {
  id: string;
  name: string;
  type: string;
  group: string | null;
  status: MonitoringHealthStatus;
  lastCheckedAt: string | null;
  lastResponseTimeMs: number | null;
  availability: {
    day: PublicMonitoringAvailability;
    week: PublicMonitoringAvailability;
    month: PublicMonitoringAvailability;
  };
  history: PublicMonitoringDay[];
}

export interface PublicMonitoringIncident {
  id: string;
  title: string;
  publicDescription: string;
  status: MonitoringIncidentStatus;
  severity: MonitoringIncidentSeverity;
  startedAt: string;
  resolvedAt: string | null;
}

export interface PublicProjectStatus {
  projectSlug: string;
  projectTitle: string;
  overallStatus: MonitoringHealthStatus;
  monitored: boolean;
  generatedAt: string;
  resources: PublicMonitoringResource[];
  incidents: PublicMonitoringIncident[];
}

export interface PublicStatusProject {
  slug: string;
  title: string;
  overallStatus: MonitoringHealthStatus;
  lastCheckedAt: string | null;
}

export interface PublicStatusOverview {
  generatedAt: string;
  projects: PublicStatusProject[];
}
