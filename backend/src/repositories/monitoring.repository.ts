import type {
  MonitoringCheckResult,
  MonitoringConfig,
  MonitoringConfigWrite,
  MonitoringDailyAggregate,
  MonitoringHealthStatus,
  MonitoringIncident,
  MonitoringIncidentSeverity,
  MonitoringIncidentStatus,
  MonitoringIncidentWrite,
  MonitoringIncidentUpdate,
  MonitoringNotification,
  MonitoringNotificationKind,
  MonitoredResource,
  MonitoredResourceWrite,
} from '../entities/monitoring.entity.js';

export interface MonitoringConfigPatch {
  enabled?: boolean | undefined;
  visibility?: MonitoringConfig['visibility'] | undefined;
  monitoringIntervalMinutes?: number | undefined;
  alertThreshold?: number | undefined;
  retentionDays?: number | undefined;
  latencyThresholdMs?: number | undefined;
}

export interface MonitoredResourcePatch {
  name?: string | undefined;
  description?: string | undefined;
  type?: MonitoredResource['type'] | undefined;
  url?: string | undefined;
  enabled?: boolean | undefined;
  visibility?: MonitoredResource['visibility'] | undefined;
  expectedStatusCodes?: number[] | undefined;
  timeoutMs?: number | undefined;
  intervalOverrideMinutes?: number | null | undefined;
  group?: string | null | undefined;
  order?: number | undefined;
  maintenanceMode?: boolean | undefined;
  latencyThresholdMs?: number | null | undefined;
}

export interface ResourceRuntimePatch {
  status?: MonitoringHealthStatus;
  consecutiveFailures?: number;
  lastCheckedAt?: Date | null;
  lastStatusCode?: number | null;
  lastResponseTimeMs?: number | null;
  nextCheckAt?: Date | null;
}

export interface IncidentPatch {
  title?: string | undefined;
  publicDescription?: string | undefined;
  status?: MonitoringIncidentStatus | undefined;
  severity?: MonitoringIncidentSeverity | undefined;
  resolvedAt?: Date | null | undefined;
}

export interface MonitoringListQuery {
  projectId?: string | undefined;
  status?: MonitoringIncidentStatus | undefined;
  resourceId?: string | undefined;
  resourceIds?: string[] | undefined;
  since?: Date | undefined;
  limit?: number | undefined;
}

export interface MonitoringRepository {
  // ----- per-project configuration -----
  getConfig(projectId: string): Promise<MonitoringConfig | null>;
  getConfigBySlug(projectSlug: string): Promise<MonitoringConfig | null>;
  upsertConfig(
    projectId: string,
    projectSlug: string,
    write: MonitoringConfigWrite,
  ): Promise<MonitoringConfig>;
  patchConfig(
    projectId: string,
    patch: MonitoringConfigPatch,
  ): Promise<MonitoringConfig | null>;
  listEnabledConfigs(): Promise<MonitoringConfig[]>;

  // ----- monitored resources -----
  listResourcesForProject(projectId: string): Promise<MonitoredResource[]>;
  findResource(resourceId: string): Promise<MonitoredResource | null>;
  createResource(
    projectId: string,
    projectSlug: string,
    write: MonitoredResourceWrite,
  ): Promise<MonitoredResource>;
  updateResource(
    resourceId: string,
    patch: MonitoredResourcePatch,
  ): Promise<MonitoredResource | null>;
  deleteResource(resourceId: string): Promise<boolean>;
  listResourcesDue(now: Date, limit: number): Promise<MonitoredResource[]>;
  listResourcesByIds(resourceIds: string[]): Promise<MonitoredResource[]>;
  updateResourceRuntime(
    resourceId: string,
    patch: ResourceRuntimePatch,
  ): Promise<void>;
  countResources(filter?: {
    projectId?: string;
    enabled?: boolean;
    visibility?: MonitoredResource['visibility'];
  }): Promise<number>;
  listAllResources(limit?: number): Promise<MonitoredResource[]>;

  // ----- check results -----
  insertCheck(check: MonitoringCheckResult): Promise<void>;
  listChecksForResource(
    resourceId: string,
    since: Date,
    until?: Date,
    limit?: number,
  ): Promise<MonitoringCheckResult[]>;
  listChecksForResources(
    resourceIds: string[],
    since: Date,
    until?: Date,
    limitPerResource?: number,
  ): Promise<MonitoringCheckResult[]>;
  listRecentChecks(limit: number): Promise<MonitoringCheckResult[]>;

  // ----- incidents -----
  createIncident(
    write: MonitoringIncidentWrite,
    options: { isAutomatic: boolean; createdBy: string },
  ): Promise<MonitoringIncident>;
  findIncident(incidentId: string): Promise<MonitoringIncident | null>;
  findOpenAutomaticIncident(resourceId: string): Promise<MonitoringIncident | null>;
  listIncidents(query: MonitoringListQuery): Promise<MonitoringIncident[]>;
  countActiveIncidents(): Promise<number>;
  updateIncident(
    incidentId: string,
    patch: IncidentPatch,
  ): Promise<MonitoringIncident | null>;
  addIncidentUpdate(
    incidentId: string,
    update: MonitoringIncidentUpdate,
  ): Promise<MonitoringIncident | null>;
  resolveAutomaticIncidentsForResource(
    resourceId: string,
    resolvedAt: Date,
  ): Promise<MonitoringIncident[]>;

  // ----- internal notifications (audit records; no external delivery) -----
  createNotification(input: {
    projectId: string;
    projectSlug: string;
    resourceId: string | null;
    incidentId: string | null;
    kind: MonitoringNotificationKind;
    title: string;
    message: string;
    dedupeKey: string;
  }): Promise<MonitoringNotification | null>;
  closeOpenNotifications(dedupeKeys: string[]): Promise<void>;
  listRecentNotifications(limit: number): Promise<MonitoringNotification[]>;

  // ----- daily aggregates -----
  upsertDailyAggregate(
    aggregate: Omit<MonitoringDailyAggregate, 'updatedAt'> & { updatedAt?: Date },
  ): Promise<void>;
  listDailyAggregates(
    resourceIds: string[],
    sinceDate: string,
    untilDate?: string,
  ): Promise<MonitoringDailyAggregate[]>;
  purgeDailyAggregatesBefore(date: string): Promise<number>;

  // ----- lifecycle -----
  deleteByProject(projectId: string): Promise<void>;
}
