import type {
  PublicMonitoringAvailabilityDto,
  PublicMonitoringDayDto,
  PublicMonitoringIncidentDto,
  PublicMonitoringResourceDto,
  PublicProjectStatusDto,
  PublicStatusOverviewDto,
  PublicStatusProjectDto,
} from '../entities/public.dto.js';
import type { MonitoringHealthStatus } from '../entities/monitoring.entity.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import { AppError } from '../utils/app-error.js';
import {
  getResourceAvailability,
  type AvailabilityWindowKey,
  type WindowAvailability,
} from './monitoring-metrics.usecase.js';

export interface PublicMonitoringDeps {
  projects: ProjectRepository;
  monitoring: MonitoringRepository;
}

const STATUS_RANK: Record<MonitoringHealthStatus, number> = {
  down: 4,
  degraded: 3,
  unknown: 2,
  operational: 1,
  maintenance: 0,
};

/**
 * Worst-of rollup. `maintenance` is neutral: it only surfaces when every
 * non-unknown resource is in maintenance.
 */
export function overallHealthStatus(
  statuses: MonitoringHealthStatus[],
): MonitoringHealthStatus {
  if (statuses.length === 0) return 'unknown';
  const active = statuses.filter((status) => status !== 'maintenance');
  if (active.length === 0) {
    return statuses.every((status) => status === 'maintenance')
      ? 'maintenance'
      : 'unknown';
  }
  let worst: MonitoringHealthStatus = 'operational';
  for (const status of active) {
    if (STATUS_RANK[status] > STATUS_RANK[worst]) {
      worst = status;
    }
  }
  return worst;
}

function toAvailabilityDto(
  window: WindowAvailability,
): PublicMonitoringAvailabilityDto {
  return {
    uptimePercent: window.uptimePercent,
    measuredDays: window.measuredDays,
    totalDays: window.totalDays,
  };
}

function toIncidentDto(incident: {
  id: string;
  title: string;
  publicDescription: string;
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved';
  severity: 'minor' | 'major' | 'critical';
  startedAt: Date;
  resolvedAt: Date | null;
}): PublicMonitoringIncidentDto {
  return {
    id: incident.id,
    title: incident.title,
    publicDescription: incident.publicDescription,
    status: incident.status,
    severity: incident.severity,
    startedAt: incident.startedAt.toISOString(),
    resolvedAt: incident.resolvedAt ? incident.resolvedAt.toISOString() : null,
  };
}

/**
 * Public status overview: one entry per published project that has public
 * monitoring enabled. Projects without public monitoring are omitted.
 */
export async function getPublicStatusOverview(
  deps: PublicMonitoringDeps,
): Promise<PublicStatusOverviewDto> {
  const configs = await deps.monitoring.listEnabledConfigs();
  const publicConfigs = configs.filter((config) => config.visibility === 'public');
  if (publicConfigs.length === 0) {
    return { generatedAt: new Date().toISOString(), projects: [] };
  }

  const slugs = publicConfigs.map((config) => config.projectSlug);
  const projects = await deps.projects.findPublishedBySlugs(slugs);
  const projectBySlug = new Map(projects.map((project) => [project.slug, project]));

  const entries: PublicStatusProjectDto[] = [];
  for (const config of publicConfigs) {
    const project = projectBySlug.get(config.projectSlug);
    if (!project) continue;
    const resources = await deps.monitoring.listResourcesForProject(project.id);
    const visible = resources.filter(
      (resource) => resource.enabled && resource.visibility === 'public',
    );
    const statuses = visible.map((resource) => resource.status);
    const lastChecked = visible
      .map((resource) => resource.lastCheckedAt)
      .filter((date): date is Date => date !== null)
      .sort((a, b) => b.getTime() - a.getTime())[0];
    entries.push({
      slug: project.slug,
      title: project.title,
      overallStatus: overallHealthStatus(statuses),
      lastCheckedAt: lastChecked ? lastChecked.toISOString() : null,
    });
  }

  entries.sort((a, b) => a.title.localeCompare(b.title));
  return { generatedAt: new Date().toISOString(), projects: entries };
}

/**
 * Detailed public status for a single project. Only public resources and
 * safe incident fields are exposed — never URLs, hostnames, raw errors,
 * or internal identifiers.
 */
export async function getPublicProjectStatus(
  deps: PublicMonitoringDeps,
  slug: string,
): Promise<PublicProjectStatusDto> {
  const project = await deps.projects.findPublishedBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }

  const config = await deps.monitoring.getConfig(project.id);
  const monitored = Boolean(
    config?.enabled && config.visibility === 'public',
  );

  const allResources = monitored
    ? await deps.monitoring.listResourcesForProject(project.id)
    : [];
  const visibleResources = allResources.filter(
    (resource) => resource.enabled && resource.visibility === 'public',
  );
  const visibleIds = new Set(visibleResources.map((resource) => resource.id));

  const resourceDtos: PublicMonitoringResourceDto[] = [];
  const historySince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  for (const resource of visibleResources) {
    const availability = await getResourceAvailability(
      deps.monitoring,
      resource.id,
    );
    const windows: Record<AvailabilityWindowKey, PublicMonitoringAvailabilityDto> = {
      day: toAvailabilityDto(availability.day),
      week: toAvailabilityDto(availability.week),
      month: toAvailabilityDto(availability.month),
    };
    const aggregates = await deps.monitoring.listDailyAggregates(
      [resource.id],
      historySince,
    );
    const history: PublicMonitoringDayDto[] = aggregates.map((agg) => ({
      date: agg.date,
      uptimePercent:
        agg.measuredMs > 0
          ? Math.round((agg.upMs / agg.measuredMs) * 10000) / 100
          : null,
      avgResponseTimeMs:
        agg.responseSamples > 0
          ? Math.round(agg.responseTimeSumMs / agg.responseSamples)
          : null,
      maxResponseTimeMs: agg.responseSamples > 0 ? agg.responseTimeMaxMs : null,
      checks: agg.checks,
    }));
    resourceDtos.push({
      id: resource.id,
      name: resource.name,
      type: resource.type,
      group: resource.group,
      status: resource.status,
      lastCheckedAt: resource.lastCheckedAt
        ? resource.lastCheckedAt.toISOString()
        : null,
      lastResponseTimeMs: resource.lastResponseTimeMs,
      availability: windows,
      history,
    });
  }
  resourceDtos.sort(
    (a, b) =>
      (a.group ?? '').localeCompare(b.group ?? '') || a.name.localeCompare(b.name),
  );

  const incidents = monitored
    ? (await deps.monitoring.listIncidents({ projectId: project.id, limit: 20 }))
        .filter(
          (incident) =>
            incident.resourceId === null || visibleIds.has(incident.resourceId),
        )
        .map(toIncidentDto)
    : [];

  return {
    projectSlug: project.slug,
    projectTitle: project.title,
    overallStatus: overallHealthStatus(
      visibleResources.map((resource) => resource.status),
    ),
    monitored: monitored && visibleResources.length > 0,
    generatedAt: new Date().toISOString(),
    resources: resourceDtos,
    incidents,
  };
}
