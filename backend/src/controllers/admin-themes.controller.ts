import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import {
  archiveTheme,
  createTheme,
  deleteTheme,
  duplicateTheme,
  getTheme,
  listThemes,
  publishTheme,
  setActiveTheme,
  setDefaultTheme,
  unpublishTheme,
  updateTheme,
} from '../usecases/admin-themes.usecase.js';
import { parseOrThrow } from '../validators/index.js';
import {
  themePatchSchema,
  themeSlugParamsSchema,
  themeWriteSchema,
} from '../validators/index.js';

export function createAdminThemesController(publicRepos: PublicRepositories) {
  return {
    async list(_req: Request, res: Response): Promise<void> {
      res.json({ items: await listThemes(publicRepos) });
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(themeSlugParamsSchema, req.params);
      res.json(await getTheme(publicRepos, slug));
    },

    async create(req: Request, res: Response): Promise<void> {
      const body = parseOrThrow(themeWriteSchema, req.body);
      res
        .status(201)
        .json(await createTheme(publicRepos, { ...body, description: body.description ?? null }));
    },

    async update(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(themeSlugParamsSchema, req.params);
      const patch = parseOrThrow(themePatchSchema, req.body);
      res.json(await updateTheme(publicRepos, slug, patch));
    },

    async remove(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(themeSlugParamsSchema, req.params);
      await deleteTheme(publicRepos, slug);
      res.status(204).end();
    },

    async publish(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(themeSlugParamsSchema, req.params);
      res.json(await publishTheme(publicRepos, slug));
    },

    async unpublish(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(themeSlugParamsSchema, req.params);
      res.json(await unpublishTheme(publicRepos, slug));
    },

    async archive(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(themeSlugParamsSchema, req.params);
      res.json(await archiveTheme(publicRepos, slug));
    },

    async setDefault(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(themeSlugParamsSchema, req.params);
      res.json(await setDefaultTheme(publicRepos, slug));
    },

    async setActive(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(themeSlugParamsSchema, req.params);
      res.json(await setActiveTheme(publicRepos, slug));
    },

    async duplicate(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(themeSlugParamsSchema, req.params);
      res.status(201).json(await duplicateTheme(publicRepos, slug));
    },
  };
}
