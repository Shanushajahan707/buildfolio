import type { Request, Response } from 'express';
import type { DiscoveryRepository } from '../repositories/discovery.repository.js';
import {
  deleteDiscoveryOverride,
  getDiscoveryConfig,
  listDiscoveryOverrides,
  saveDiscoveryConfig,
  upsertDiscoveryOverride,
} from '../usecases/discovery-admin.usecase.js';
import {
  discoveryConfigSchema,
  discoveryOverrideParamsSchema,
  discoveryOverrideSchema,
  parseOrThrow,
} from '../validators/index.js';

export function createAdminDiscoveryController(discovery: DiscoveryRepository) {
  const deps = { discovery };

  return {
    async listOverrides(_req: Request, res: Response): Promise<void> {
      res.json(await listDiscoveryOverrides(deps));
    },

    async upsertOverride(req: Request, res: Response): Promise<void> {
      const { resourceType, slug } = parseOrThrow(
        discoveryOverrideParamsSchema,
        req.params,
      );
      const body = parseOrThrow(discoveryOverrideSchema, req.body ?? {});
      res.json(await upsertDiscoveryOverride(deps, resourceType, slug, body));
    },

    async deleteOverride(req: Request, res: Response): Promise<void> {
      const { resourceType, slug } = parseOrThrow(
        discoveryOverrideParamsSchema,
        req.params,
      );
      await deleteDiscoveryOverride(deps, resourceType, slug);
      res.status(204).end();
    },

    async getConfig(_req: Request, res: Response): Promise<void> {
      res.json(await getDiscoveryConfig(deps));
    },

    async saveConfig(req: Request, res: Response): Promise<void> {
      const body = parseOrThrow(discoveryConfigSchema, req.body ?? {});
      res.json(await saveDiscoveryConfig(deps, body));
    },
  };
}
