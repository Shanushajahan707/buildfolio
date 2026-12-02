import type { PublicThemeDto } from '../entities/public.dto.js';
import type { PublicRepositories } from '../repositories/index.js';
import { AppError } from '../utils/app-error.js';
import { toPublicTheme } from './mappers.js';

const FALLBACK_THEME: PublicThemeDto = {
  slug: 'default',
  name: 'Charcoal Teal Mint',
  description: 'Safe default Project Universe theme.',
  tokens: {
    colors: {
      background: '#0b0f0e',
      surface: '#101613',
      raised: '#151d1a',
      primary: '#2dd4bf',
      accent: '#a7f3d0',
      foreground: '#f3efe6',
      muted: '#9fb3ac',
      border: '#2a3a35',
    },
  },
  version: 1,
  publishedAt: null,
};

export async function getActivePublicTheme(
  repos: PublicRepositories,
): Promise<PublicThemeDto> {
  const theme =
    (await repos.themes.findActivePublished()) ??
    (await repos.themes.findDefaultPublished());
  return theme ? toPublicTheme(theme) : FALLBACK_THEME;
}

export async function getPublicThemeBySlug(
  repos: PublicRepositories,
  slug: string,
): Promise<PublicThemeDto> {
  const theme = await repos.themes.findPublishedBySlug(slug);
  if (!theme) {
    throw new AppError(404, 'Theme not found', 'THEME_NOT_FOUND');
  }
  return toPublicTheme(theme);
}
