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
  suggestPublicProjects,
} from '../usecases/public-projects.usecase.js';
import {
  compareProjects,
  exploreProjects,
  getDiscoveryFacets,
  getRelatedProjects,
  getTechnologyDetail,
} from '../usecases/discovery.usecase.js';
import {
  parseOrThrow,
  compareQuerySchema,
  exploreQuerySchema,
  projectSuggestQuerySchema,
  publicLimitQuerySchema,
  publicProjectsQuerySchema,
  relatedQuerySchema,
  slugParamsSchema,
  technologyParamsSchema,
  technologyQuerySchema,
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

    async suggest(req: Request, res: Response): Promise<void> {
      const { q, limit } = parseOrThrow(projectSuggestQuerySchema, req.query);
      res.json(await suggestPublicProjects(repos, q, limit));
    },

    async categories(_req: Request, res: Response): Promise<void> {
      res.json({ items: await listPublicProjectCategories(repos) });
    },

    async technologies(_req: Request, res: Response): Promise<void> {
      res.json({ items: await listPublicProjectTechnologies(repos) });
    },

    async explore(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(exploreQuerySchema, req.query);
      res.json(await exploreProjects(repos, query));
    },

    async filters(_req: Request, res: Response): Promise<void> {
      res.json(await getDiscoveryFacets(repos));
    },

    async technology(req: Request, res: Response): Promise<void> {
      const { name } = parseOrThrow(technologyParamsSchema, req.params);
      const { page, limit } = parseOrThrow(technologyQuerySchema, req.query);
      res.json(await getTechnologyDetail(repos, name, page, limit));
    },

    async related(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const { limit } = parseOrThrow(relatedQuerySchema, req.query);
      res.json(await getRelatedProjects(repos, slug, limit));
    },

    async compare(req: Request, res: Response): Promise<void> {
      const { slugs } = parseOrThrow(compareQuerySchema, req.query);
      res.json({ items: await compareProjects(repos, slugs) });
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await getPublicProjectBySlug(repos, slug));
    },
  };
}
