import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import type { ProjectListQuery } from '../repositories/project.repository.js';
import {
  getPublicProjectBySlug,
  listFeaturedPublicProjects,
  listLatestPublicProjects,
  listPublicProjectCategories,
  listPublicProjectTechnologies,
  listPublicProjects,
} from '../usecases/public-projects.usecase.js';
import {
  parseOrThrow,
  publicLimitQuerySchema,
  publicProjectsQuerySchema,
  slugParamsSchema,
  type PublicProjectsQuery,
} from '../validators/index.js';

function toListQuery(query: PublicProjectsQuery): ProjectListQuery {
  const listQuery: ProjectListQuery = { limit: query.limit };
  if (query.cursor !== undefined) {
    listQuery.cursor = query.cursor;
  }
  if (query.category !== undefined) {
    listQuery.category = query.category;
  }
  if (query.status !== undefined) {
    listQuery.status = query.status;
  }
  if (query.technology !== undefined) {
    listQuery.technology = query.technology;
  }
  if (query.q !== undefined) {
    listQuery.q = query.q;
  }
  if (query.featured !== undefined) {
    listQuery.featuredOnly = query.featured;
  }
  return listQuery;
}

export function createPublicProjectsController(repos: PublicRepositories) {
  return {
    async list(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(publicProjectsQuerySchema, req.query);
      res.json(await listPublicProjects(repos, toListQuery(query)));
    },

    async featured(req: Request, res: Response): Promise<void> {
      const { limit } = parseOrThrow(publicLimitQuerySchema, req.query);
      res.json(await listFeaturedPublicProjects(repos, limit ?? 4));
    },

    async latest(req: Request, res: Response): Promise<void> {
      const { limit } = parseOrThrow(publicLimitQuerySchema, req.query);
      res.json(await listLatestPublicProjects(repos, limit ?? 6));
    },

    async categories(_req: Request, res: Response): Promise<void> {
      res.json({ items: await listPublicProjectCategories(repos) });
    },

    async technologies(_req: Request, res: Response): Promise<void> {
      res.json({ items: await listPublicProjectTechnologies(repos) });
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await getPublicProjectBySlug(repos, slug));
    },
  };
}
