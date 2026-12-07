import { adminRequest } from "./client";
import type {
  MonitoringCheckResult,
  MonitoringConfig,
  MonitoringConfigWrite,
  MonitoringIncident,
  MonitoringIncidentSeverity,
  MonitoringIncidentStatus,
  MonitoringNotification,
  MonitoringOverview,
  MonitoringProjectOverview,
  MonitoredResource,
  MonitoredResourceWrite,
} from "@/types/monitoring";

export function getMonitoringOverview(): Promise<{ overview: MonitoringOverview }> {
  return adminRequest("/monitoring/overview");
}

export function getProjectMonitoring(slug: string): Promise<MonitoringProjectOverview> {
  return adminRequest(`/projects/${encodeURIComponent(slug)}/monitoring`);
}

export function updateMonitoringConfig(
  slug: string,
  write: MonitoringConfigWrite,
): Promise<{ config: MonitoringConfig }> {
  return adminRequest(`/projects/${encodeURIComponent(slug)}/monitoring`, {
    method: "PUT",
    body: JSON.stringify(write),
  });
}

export function patchMonitoringConfig(
  slug: string,
  patch: Partial<MonitoringConfigWrite>,
): Promise<{ config: MonitoringConfig | null }> {
  return adminRequest(`/projects/${encodeURIComponent(slug)}/monitoring`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function createMonitoredResource(
  slug: string,
  write: MonitoredResourceWrite,
): Promise<{ resource: MonitoredResource }> {
  return adminRequest(`/projects/${encodeURIComponent(slug)}/monitoring/resources`, {
    method: "POST",
    body: JSON.stringify(write),
  });
}

export interface MonitoredResourcePatch {
  name?: string;
  description?: string;
  type?: MonitoredResource["type"];
  url?: string;
  enabled?: boolean;
  visibility?: MonitoredResource["visibility"];
  expectedStatusCodes?: number[];
  timeoutMs?: number;
  intervalOverrideMinutes?: number | null;
  group?: string | null;
  order?: number;
  maintenanceMode?: boolean;
  latencyThresholdMs?: number | null;
}

export function updateMonitoredResource(
  id: string,
  patch: MonitoredResourcePatch,
): Promise<{ resource: MonitoredResource }> {
  return adminRequest(`/monitoring/resources/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function deleteMonitoredResource(id: string): Promise<void> {
  await adminRequest<void>(`/monitoring/resources/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function triggerResourceCheck(id: string): Promise<{ resource: MonitoredResource }> {
  return adminRequest(`/monitoring/resources/${encodeURIComponent(id)}/check`, {
    method: "POST",
  });
}

export function getResourceChecks(
  id: string,
  hours = 24,
): Promise<{ items: MonitoringCheckResult[] }> {
  return adminRequest(
    `/monitoring/resources/${encodeURIComponent(id)}/checks?hours=${hours}`,
  );
}

export function listMonitoredResources(filter: {
  projectId?: string;
  status?: string;
  enabled?: boolean;
  visibility?: string;
  limit?: number;
} = {}): Promise<{ items: MonitoredResource[] }> {
  const params = new URLSearchParams();
  if (filter.projectId) params.set("projectId", filter.projectId);
  if (filter.status) params.set("status", filter.status);
  if (filter.enabled !== undefined) params.set("enabled", String(filter.enabled));
  if (filter.visibility) params.set("visibility", filter.visibility);
  if (filter.limit) params.set("limit", String(filter.limit));
  const query = params.toString();
  return adminRequest(`/monitoring/resources${query ? `?${query}` : ""}`);
}

export function listMonitoringIncidents(filter: {
  projectId?: string;
  status?: MonitoringIncidentStatus;
  resourceId?: string;
  limit?: number;
} = {}): Promise<{ items: MonitoringIncident[] }> {
  const params = new URLSearchParams();
  if (filter.projectId) params.set("projectId", filter.projectId);
  if (filter.status) params.set("status", filter.status);
  if (filter.resourceId) params.set("resourceId", filter.resourceId);
  if (filter.limit) params.set("limit", String(filter.limit));
  const query = params.toString();
  return adminRequest(`/monitoring/incidents${query ? `?${query}` : ""}`);
}

export function createMonitoringIncident(input: {
  projectSlug: string;
  resourceId?: string | null;
  title: string;
  publicDescription: string;
  severity: MonitoringIncidentSeverity;
}): Promise<{ incident: MonitoringIncident }> {
  return adminRequest("/monitoring/incidents", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateMonitoringIncident(
  id: string,
  patch: {
    title?: string;
    publicDescription?: string;
    status?: MonitoringIncidentStatus;
    severity?: MonitoringIncidentSeverity;
  },
): Promise<{ incident: MonitoringIncident }> {
  return adminRequest(`/monitoring/incidents/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function addIncidentUpdate(
  id: string,
  message: string,
): Promise<{ incident: MonitoringIncident }> {
  return adminRequest(
    `/monitoring/incidents/${encodeURIComponent(id)}/updates`,
    { method: "POST", body: JSON.stringify({ message }) },
  );
}

export function listRecentNotifications(limit = 20): Promise<{
  items: MonitoringNotification[];
}> {
  return adminRequest(`/monitoring/notifications?limit=${limit}`);
}
