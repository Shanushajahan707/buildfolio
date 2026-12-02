import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import { getActivePublicTheme, getPublicThemeBySlug } from '../usecases/public-themes.usecase.js';
import { parseOrThrow, slugParamsSchema } from '../validators/index.js';

export function createPublicThemesController(repos: PublicRepositories) {
  return {
    async active(_req: Request, res: Response): Promise<void> {
      res.json(await getActivePublicTheme(repos));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await getPublicThemeBySlug(repos, slug));
    },
  };
}
