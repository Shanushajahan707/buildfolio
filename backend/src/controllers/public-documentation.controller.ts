import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import {
  getPublicDocsIndex,
  getPublicDocsPage,
  searchPublicDocs,
} from '../usecases/public-documentation.usecase.js';
import {
  docPageParamsSchema,
  docsSearchQuerySchema,
  parseOrThrow,
  slugParamsSchema,
} from '../validators/index.js';

export function createPublicDocumentationController(repos: PublicRepositories) {
  return {
    async index(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await getPublicDocsIndex(repos, slug));
    },

    async page(req: Request, res: Response): Promise<void> {
      const { slug, pageSlug } = parseOrThrow(docPageParamsSchema, req.params);
      res.json(await getPublicDocsPage(repos, slug, pageSlug));
    },

    async search(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const { q } = parseOrThrow(docsSearchQuerySchema, req.query);
      res.json(await searchPublicDocs(repos, slug, q));
    },
  };
}
