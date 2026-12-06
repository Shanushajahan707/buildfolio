import type { Request, Response } from 'express';
import type { AnalyticsRepository } from '../repositories/analytics.repository.js';
import type { PublicRepositories } from '../repositories/index.js';
import {
  getSeoInsights,
  getSeoInternalLinks,
  getSeoOverview,
  getSeoProjectDetail,
  listSeoProjects,
  updateProjectSeo,
  type SeoListQuery,
} from '../usecases/seo-admin.usecase.js';
import { auditAllProjects } from '../usecases/seo-audit.usecase.js';
import { parseOrThrow, projectSlugSchema, seoSchema } from '../validators/index.js';
import { z } from 'zod';

const seoListQuerySchema = z.object({
  q: z.string().trim().min(1).max(120).optional(),
  severity: z.enum(['critical', 'warning', 'suggestion', 'none']).optional(),
  sort: z.enum(['score-asc', 'score-desc', 'issues', 'title']).default('score-desc'),
  eligibleOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? true : value === 'true')),
});

export interface AdminSeoDeps {
  public: PublicRepositories;
  analytics?: AnalyticsRepository;
}

export function createAdminSeoController(deps: AdminSeoDeps) {
  return {
    async overview(_req: Request, res: Response): Promise<void> {
      res.json(await getSeoOverview(deps.public));
    },

    async list(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(seoListQuerySchema, req.query);
      const options: SeoListQuery = { sort: query.sort };
      if (query.q !== undefined) options.q = query.q;
      if (query.severity !== undefined) options.severity = query.severity;
      options.eligibleOnly = query.eligibleOnly;
      res.json({ items: await listSeoProjects(deps.public, options) });
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(z.object({ slug: projectSlugSchema }), req.params);
      res.json(await getSeoProjectDetail(deps.public, slug));
    },

    async update(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(z.object({ slug: projectSlugSchema }), req.params);
      const body = parseOrThrow(seoSchema, req.body);
      res.json(await updateProjectSeo(deps.public, slug, body));
    },

    async runAudit(_req: Request, res: Response): Promise<void> {
      const { audits } = await auditAllProjects(deps.public);
      res.json({
        generatedAt: new Date().toISOString(),
        audited: audits.size,
        eligible: [...audits.values()].filter((audit) => audit.eligible).length,
      });
    },

    async internalLinks(_req: Request, res: Response): Promise<void> {
      res.json(await getSeoInternalLinks(deps.public));
    },

    async insights(_req: Request, res: Response): Promise<void> {
      res.json(await getSeoInsights(deps.public, deps.analytics));
    },
  };
}
