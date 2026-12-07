import type { Request, Response } from 'express';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import {
  addIncidentNote,
  addMonitoredResource,
  createManualIncident,
  getMonitoringOverview,
  getProjectMonitoring,
  listMonitoredResources,
  listMonitoringIncidents,
  listMonitoringNotifications,
  listResourceChecks,
  patchMonitoringConfig,
  removeMonitoredResource,
  updateMonitoringConfig,
  updateMonitoringIncident,
  updateMonitoredResource,
  type MonitoringAdminDeps,
} from '../usecases/monitoring-admin.usecase.js';
import { runManualResourceCheck } from '../usecases/monitoring-engine.usecase.js';
import {
  monitoringChecksQuerySchema,
  monitoringConfigPatchSchema,
  monitoringConfigWriteSchema,
  monitoringIncidentCreateSchema,
  monitoringIncidentNoteSchema,
  monitoringIncidentPatchSchema,
  monitoringIncidentsQuerySchema,
  monitoringResourceIdParamsSchema,
  monitoringResourcesQuerySchema,
  monitoredResourcePatchSchema,
  monitoredResourceWriteSchema,
  parseOrThrow,
  slugParamsSchema,
} from '../validators/index.js';
import type {
  MonitoringConfigWrite,
  MonitoredResourceWrite,
} from '../entities/monitoring.entity.js';
import type { IncidentPatch } from '../repositories/monitoring.repository.js';

export function createAdminMonitoringController(
  projects: ProjectRepository,
  monitoring: MonitoringRepository,
) {
  const deps: MonitoringAdminDeps = { projects, monitoring };
  const engineDeps = { monitoring };

  function adminEmail(req: Request): string {
    return req.admin?.email ?? 'admin';
  }

  return {
    async overview(_req: Request, res: Response): Promise<void> {
      res.json({ overview: await getMonitoringOverview(deps) });
    },

    async listResources(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(monitoringResourcesQuerySchema, req.query);
      const items = await listMonitoredResources(deps, query);
      res.json({ items });
    },

    async projectMonitoring(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await getProjectMonitoring(deps, slug));
    },

    async updateConfig(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const write = parseOrThrow(
        monitoringConfigWriteSchema,
        req.body,
      ) as MonitoringConfigWrite;
      const config = await updateMonitoringConfig(deps, slug, write);
      res.json({ config });
    },

    async patchConfig(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const patch = parseOrThrow(monitoringConfigPatchSchema, req.body);
      const config = await patchMonitoringConfig(deps, slug, patch);
      res.json({ config });
    },

    async createResource(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const write = parseOrThrow(
        monitoredResourceWriteSchema,
        req.body,
      ) as MonitoredResourceWrite;
      const resource = await addMonitoredResource(deps, slug, write);
      res.status(201).json({ resource });
    },

    async updateResource(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(monitoringResourceIdParamsSchema, req.params);
      const patch = parseOrThrow(monitoredResourcePatchSchema, req.body);
      const resource = await updateMonitoredResource(deps, id, patch);
      res.json({ resource });
    },

    async deleteResource(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(monitoringResourceIdParamsSchema, req.params);
      await removeMonitoredResource(deps, id);
      res.status(204).end();
    },

    async triggerCheck(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(monitoringResourceIdParamsSchema, req.params);
      const resource = await runManualResourceCheck(engineDeps, id);
      res.json({ resource });
    },

    async listChecks(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(monitoringResourceIdParamsSchema, req.params);
      const { hours } = parseOrThrow(monitoringChecksQuerySchema, req.query);
      const items = await listResourceChecks(deps, id, hours);
      res.json({ items });
    },

    async listNotifications(req: Request, res: Response): Promise<void> {
      const limit = Math.min(
        Math.max(Number(req.query.limit) || 20, 1),
        100,
      );
      res.json({ items: await listMonitoringNotifications(deps, limit) });
    },

    async listIncidents(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(monitoringIncidentsQuerySchema, req.query);
      const items = await listMonitoringIncidents(deps, query);
      res.json({ items });
    },

    async createIncident(req: Request, res: Response): Promise<void> {
      const input = parseOrThrow(monitoringIncidentCreateSchema, req.body);
      const incident = await createManualIncident(deps, input, adminEmail(req));
      res.status(201).json({ incident });
    },

    async updateIncident(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(monitoringResourceIdParamsSchema, req.params);
      const patch = parseOrThrow(monitoringIncidentPatchSchema, req.body);
      const incident = await updateMonitoringIncident(
        deps,
        id,
        patch as IncidentPatch,
        adminEmail(req),
      );
      res.json({ incident });
    },

    async addIncidentUpdate(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(monitoringResourceIdParamsSchema, req.params);
      const { message } = parseOrThrow(monitoringIncidentNoteSchema, req.body);
      const incident = await addIncidentNote(deps, id, message, adminEmail(req));
      res.json({ incident });
    },
  };
}
