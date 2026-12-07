import { randomUUID } from 'node:crypto';
import type { Project } from '../entities/project.entity.js';
import type {
  MonitoringConfig,
  MonitoringConfigWrite,
  MonitoringIncident,
  MonitoringIncidentSeverity,
  MonitoringIncidentStatus,
  MonitoredResource,
  MonitoredResourceWrite,
} from '../entities/monitoring.entity.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type {
  IncidentPatch,
  MonitoringConfigPatch,
  MonitoringRepository,
  MonitoredResourcePatch,
} from '../repositories/monitoring.repository.js';
import { AppError } from '../utils/app-error.js';
import { urlValidationOptions, validateMonitorableUrl } from '../utils/url-security.js';

export interface MonitoringAdminDeps {
  projects: ProjectRepository;
  monitoring: MonitoringRepository;
}

export interface MonitoringProjectOverview {
  project: Project;
  config: MonitoringConfig | null;
  resources: MonitoredResource[];
}

export interface MonitoringDashboardOverview {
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

async function requireProject(
  deps: MonitoringAdminDeps,
  slug: string,
): Promise<Project> {
  const project = await deps.projects.findBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  return project;
}

function assertUrlAllowed(url: string): void {
  const result = validateMonitorableUrl(url, urlValidationOptions());
  if (!result.ok) {
    throw new AppError(
      422,
      'Monitoring URL is not allowed',
      'MONITORING_URL_REJECTED',
      { reason: result.error },
    );
  }
}

const DEFAULT_CONFIG_WRITE: MonitoringConfigWrite = {
  enabled: false,
  visibility: 'private',
  monitoringIntervalMinutes: 15,
  alertThreshold: 3,
  retentionDays: 30,
  latencyThresholdMs: 5000,
};

async function ensureConfig(
  deps: MonitoringAdminDeps,
  project: Project,
): Promise<MonitoringConfig> {
  const existing = await deps.monitoring.getConfig(project.id);
  if (existing) return existing;
  return deps.monitoring.upsertConfig(project.id, project.slug, {
    ...DEFAULT_CONFIG_WRITE,
  });
}

export async function getProjectMonitoring(
  deps: MonitoringAdminDeps,
  slug: string,
): Promise<MonitoringProjectOverview> {
  const project = await requireProject(deps, slug);
  const [config, resources] = await Promise.all([
    deps.monitoring.getConfig(project.id),
    deps.monitoring.listResourcesForProject(project.id),
  ]);
  return { project, config, resources };
}

export async function updateMonitoringConfig(
  deps: MonitoringAdminDeps,
  slug: string,
  write: MonitoringConfigWrite,
): Promise<MonitoringConfig> {
  const project = await requireProject(deps, slug);
  return deps.monitoring.upsertConfig(project.id, project.slug, write);
}

export async function patchMonitoringConfig(
  deps: MonitoringAdminDeps,
  slug: string,
  patch: MonitoringConfigPatch,
): Promise<MonitoringConfig | null> {
  const project = await requireProject(deps, slug);
  return deps.monitoring.patchConfig(project.id, patch);
}

export async function addMonitoredResource(
  deps: MonitoringAdminDeps,
  slug: string,
  write: MonitoredResourceWrite,
): Promise<MonitoredResource> {
  const project = await requireProject(deps, slug);
  assertUrlAllowed(write.url);
  await ensureConfig(deps, project);
  return deps.monitoring.createResource(project.id, project.slug, write);
}

export async function updateMonitoredResource(
  deps: MonitoringAdminDeps,
  resourceId: string,
  patch: MonitoredResourcePatch,
): Promise<MonitoredResource> {
  const existing = await deps.monitoring.findResource(resourceId);
  if (!existing) {
    throw new AppError(404, 'Monitored resource not found', 'RESOURCE_NOT_FOUND');
  }
  if (patch.url !== undefined) {
    assertUrlAllowed(patch.url);
  }
  const updated = await deps.monitoring.updateResource(resourceId, patch);
  return updated ?? existing;
}

export async function removeMonitoredResource(
  deps: MonitoringAdminDeps,
  resourceId: string,
): Promise<void> {
  const deleted = await deps.monitoring.deleteResource(resourceId);
  if (!deleted) {
    throw new AppError(404, 'Monitored resource not found', 'RESOURCE_NOT_FOUND');
  }
}

export async function listMonitoredResources(
  deps: MonitoringAdminDeps,
  filter: {
    projectId?: string | undefined;
    status?: MonitoredResource['status'] | undefined;
    enabled?: boolean | undefined;
    visibility?: MonitoredResource['visibility'] | undefined;
    limit?: number | undefined;
  } = {},
): Promise<MonitoredResource[]> {
  const all = await deps.monitoring.listAllResources(filter.limit ?? 500);
  return all.filter((resource) => {
    if (filter.projectId && resource.projectId !== filter.projectId) return false;
    if (filter.status && resource.status !== filter.status) return false;
    if (filter.enabled !== undefined && resource.enabled !== filter.enabled) {
      return false;
    }
    if (filter.visibility && resource.visibility !== filter.visibility) {
      return false;
    }
    return true;
  });
}

export async function getMonitoringOverview(
  deps: MonitoringAdminDeps,
): Promise<MonitoringDashboardOverview> {
  const [configs, resources, activeIncidents, recentChecks, notifications] =
    await Promise.all([
      deps.monitoring.listEnabledConfigs(),
      deps.monitoring.listAllResources(1000),
      deps.monitoring.countActiveIncidents(),
      deps.monitoring.listRecentChecks(20),
      deps.monitoring.listRecentNotifications(10),
    ]);

  const overview: MonitoringDashboardOverview = {
    monitoredProjects: configs.length,
    enabledProjects: configs.filter((config) => config.enabled).length,
    totalResources: resources.length,
    enabledResources: resources.filter((resource) => resource.enabled).length,
    operational: 0,
    degraded: 0,
    down: 0,
    unknown: 0,
    maintenance: 0,
    activeIncidents,
    recentChecks: recentChecks.length,
    recentNotifications: notifications.length,
  };
  const statusCounts: Record<MonitoredResource['status'], number> = {
    operational: 0,
    degraded: 0,
    down: 0,
    unknown: 0,
    maintenance: 0,
  };
  for (const resource of resources) {
    statusCounts[resource.status] += 1;
  }
  return {
    ...overview,
    operational: statusCounts.operational,
    degraded: statusCounts.degraded,
    down: statusCounts.down,
    unknown: statusCounts.unknown,
    maintenance: statusCounts.maintenance,
  };
}

export async function listMonitoringNotifications(
  deps: MonitoringAdminDeps,
  limit = 20,
) {
  return deps.monitoring.listRecentNotifications(limit);
}

export async function listResourceChecks(
  deps: MonitoringAdminDeps,
  resourceId: string,
  sinceHours = 24,
) {
  const resource = await deps.monitoring.findResource(resourceId);
  if (!resource) {
    throw new AppError(404, 'Monitored resource not found', 'RESOURCE_NOT_FOUND');
  }
  const since = new Date(Date.now() - sinceHours * 60 * 60 * 1000);
  return deps.monitoring.listChecksForResource(resourceId, since, undefined, 500);
}

// ----- incidents -----

export async function listMonitoringIncidents(
  deps: MonitoringAdminDeps,
  query: {
    projectId?: string | undefined;
    status?: MonitoringIncidentStatus | undefined;
    resourceId?: string | undefined;
    limit?: number | undefined;
  } = {},
): Promise<MonitoringIncident[]> {
  return deps.monitoring.listIncidents(query);
}

export async function createManualIncident(
  deps: MonitoringAdminDeps,
  input: {
    projectSlug: string;
    resourceId?: string | null | undefined;
    title: string;
    publicDescription: string;
    severity: MonitoringIncidentSeverity;
  },
  adminEmail: string,
): Promise<MonitoringIncident> {
  const project = await requireProject(deps, input.projectSlug);
  if (input.resourceId) {
    const resource = await deps.monitoring.findResource(input.resourceId);
    if (!resource || resource.projectId !== project.id) {
      throw new AppError(
        422,
        'Resource does not belong to this project',
        'RESOURCE_PROJECT_MISMATCH',
      );
    }
  }
  const incident = await deps.monitoring.createIncident(
    {
      projectId: project.id,
      projectSlug: project.slug,
      resourceId: input.resourceId ?? null,
      title: input.title,
      publicDescription: input.publicDescription,
      severity: input.severity,
    },
    { isAutomatic: false, createdBy: adminEmail },
  );
  return incident;
}

export async function updateMonitoringIncident(
  deps: MonitoringAdminDeps,
  incidentId: string,
  patch: IncidentPatch,
  adminEmail: string,
): Promise<MonitoringIncident> {
  const existing = await deps.monitoring.findIncident(incidentId);
  if (!existing) {
    throw new AppError(404, 'Incident not found', 'INCIDENT_NOT_FOUND');
  }
  const effectivePatch: IncidentPatch = { ...patch };
  if (patch.status === 'resolved' && !existing.resolvedAt) {
    effectivePatch.resolvedAt = new Date();
  }
  if (patch.status && patch.status !== 'resolved' && existing.resolvedAt) {
    effectivePatch.resolvedAt = null;
  }
  const updated = await deps.monitoring.updateIncident(incidentId, effectivePatch);
  if (!updated) {
    throw new AppError(404, 'Incident not found', 'INCIDENT_NOT_FOUND');
  }
  if (
    patch.status === 'resolved' &&
    existing.status !== 'resolved' &&
    !existing.resolvedAt
  ) {
    await deps.monitoring.addIncidentUpdate(incidentId, {
      id: randomUUID(),
      message: 'Incident marked as resolved',
      createdBy: adminEmail,
      createdAt: new Date(),
    });
  }
  return updated;
}

export async function addIncidentNote(
  deps: MonitoringAdminDeps,
  incidentId: string,
  message: string,
  adminEmail: string,
): Promise<MonitoringIncident> {
  const existing = await deps.monitoring.findIncident(incidentId);
  if (!existing) {
    throw new AppError(404, 'Incident not found', 'INCIDENT_NOT_FOUND');
  }
  const updated = await deps.monitoring.addIncidentUpdate(incidentId, {
    id: randomUUID(),
    message,
    createdBy: adminEmail,
    createdAt: new Date(),
  });
  return updated ?? existing;
}
