import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type {
  AdminProjectListOptions,
  ProjectWrite,
} from '../repositories/project.repository.js';
import {
  archiveProject,
  deleteProject,
  getProjectForAdmin,
  listAllProjectsForAdmin,
  publishProject,
  saveProject,
  setProjectVisibility,
  unpublishProject,
  updateProject,
} from '../usecases/project-management.usecase.js';
import { parseOrThrow, slugParamsSchema } from '../validators/index.js';
import {
  adminProjectsQuerySchema,
  projectPatchSchema,
  projectVisibilitySchema,
  projectWriteSchema,
} from '../validators/admin.validator.js';
import type { z } from 'zod';

function toProjectWrite(body: z.infer<typeof projectWriteSchema>): ProjectWrite {
  return {
    ...body,
    publishedAt: body.publishedAt ?? null,
    themeSlug: body.themeSlug ?? null,
    story: body.story ?? null,
    documentation: null,
    architecture: null,
    seo: body.seo ?? null,
    internalNotes: body.internalNotes ?? null,
  };
}

export function createAdminProjectsController(
  publicRepos: PublicRepositories,
  monitoring?: MonitoringRepository,
  tours?: TourRepository,
  playgrounds?: PlaygroundRepository,
) {
  return {
    async list(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(adminProjectsQuerySchema, req.query);
      const options: AdminProjectListOptions = { limit: query.limit };
      if (query.q !== undefined) options.q = query.q;
      if (query.publication !== undefined) options.publication = query.publication;
      if (query.visibility !== undefined) options.visibility = query.visibility;
      res.json({ items: await listAllProjectsForAdmin(publicRepos, options) });
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await getProjectForAdmin(publicRepos, slug));
    },

    async create(req: Request, res: Response): Promise<void> {
      const body = parseOrThrow(projectWriteSchema, req.body);
      res.status(201).json(await saveProject(publicRepos, toProjectWrite(body)));
    },

    async update(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const patch = parseOrThrow(projectPatchSchema, req.body);
      res.json(await updateProject(publicRepos, slug, patch));
    },

    async publish(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await publishProject(publicRepos, slug));
    },

    async unpublish(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await unpublishProject(publicRepos, slug));
    },

    async archive(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await archiveProject(publicRepos, slug));
    },

    async setVisibility(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const { visibility } = parseOrThrow(projectVisibilitySchema, req.body);
      res.json(await setProjectVisibility(publicRepos, slug, visibility));
    },

    async remove(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      await deleteProject(publicRepos, slug, monitoring, tours, playgrounds);
      res.status(204).end();
    },
  };
}
