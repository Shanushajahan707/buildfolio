import type { Theme } from '../entities/theme.entity.js';
import type { PublicRepositories } from '../repositories/index.js';
import type { ThemeWrite } from '../repositories/theme.repository.js';
import { AppError } from '../utils/app-error.js';
import { projectSlugSchema } from '../validators/index.js';

function assertSlug(slug: string): void {
  if (!projectSlugSchema.safeParse(slug).success) {
    throw new AppError(400, 'Invalid theme slug', 'VALIDATION_ERROR');
  }
}

async function requireTheme(repos: PublicRepositories, slug: string): Promise<Theme> {
  assertSlug(slug);
  const theme = await repos.themes.findBySlug(slug);
  if (!theme) {
    throw new AppError(404, 'Theme not found', 'THEME_NOT_FOUND');
  }
  return theme;
}

function requirePublished(theme: Theme): void {
  if (theme.status !== 'published') {
    throw new AppError(
      409,
      'Only published themes can be activated or set as default',
      'THEME_NOT_PUBLISHED',
    );
  }
}

export interface ThemeContentPatch {
  name?: string | undefined;
  description?: string | null | undefined;
  tokens?: ThemeWrite['tokens'] | undefined;
}

export async function listThemes(repos: PublicRepositories): Promise<Theme[]> {
  return repos.themes.listAll();
}

export async function getTheme(
  repos: PublicRepositories,
  slug: string,
): Promise<Theme> {
  return requireTheme(repos, slug);
}

export async function createTheme(
  repos: PublicRepositories,
  write: Omit<ThemeWrite, 'status'>,
): Promise<Theme> {
  assertSlug(write.slug);
  const existing = await repos.themes.findBySlug(write.slug);
  if (existing) {
    throw new AppError(409, 'A theme with this slug already exists', 'THEME_EXISTS');
  }
  return repos.themes.insert({ ...write, status: 'draft' });
}

export async function updateTheme(
  repos: PublicRepositories,
  slug: string,
  patch: ThemeContentPatch,
): Promise<Theme> {
  await requireTheme(repos, slug);
  const updated = await repos.themes.update(slug, patch);
  if (!updated) {
    throw new AppError(404, 'Theme not found', 'THEME_NOT_FOUND');
  }
  return updated;
}

export async function publishTheme(
  repos: PublicRepositories,
  slug: string,
): Promise<Theme> {
  const theme = await requireTheme(repos, slug);
  if (theme.status === 'published') {
    return theme;
  }
  const updated = await repos.themes.update(slug, {
    status: 'published',
    publishedAt: theme.publishedAt ?? new Date(),
  });
  if (!updated) {
    throw new AppError(404, 'Theme not found', 'THEME_NOT_FOUND');
  }
  return updated;
}

export async function unpublishTheme(
  repos: PublicRepositories,
  slug: string,
): Promise<Theme> {
  const theme = await requireTheme(repos, slug);
  if (theme.status !== 'published') {
    return theme;
  }
  const updated = await repos.themes.update(slug, {
    status: 'draft',
    isActive: false,
    isDefault: false,
  });
  if (!updated) {
    throw new AppError(404, 'Theme not found', 'THEME_NOT_FOUND');
  }
  return updated;
}

export async function archiveTheme(
  repos: PublicRepositories,
  slug: string,
): Promise<Theme> {
  const theme = await requireTheme(repos, slug);
  if (theme.status === 'archived') {
    return theme;
  }
  const updated = await repos.themes.update(slug, {
    status: 'archived',
    isActive: false,
    isDefault: false,
  });
  if (!updated) {
    throw new AppError(404, 'Theme not found', 'THEME_NOT_FOUND');
  }
  return updated;
}

export async function setDefaultTheme(
  repos: PublicRepositories,
  slug: string,
): Promise<Theme> {
  const theme = await requireTheme(repos, slug);
  requirePublished(theme);
  const updated = await repos.themes.update(slug, { isDefault: true });
  if (!updated) {
    throw new AppError(404, 'Theme not found', 'THEME_NOT_FOUND');
  }
  return updated;
}

export async function setActiveTheme(
  repos: PublicRepositories,
  slug: string,
): Promise<Theme> {
  const theme = await requireTheme(repos, slug);
  requirePublished(theme);
  const updated = await repos.themes.update(slug, { isActive: true });
  if (!updated) {
    throw new AppError(404, 'Theme not found', 'THEME_NOT_FOUND');
  }
  return updated;
}

export async function deleteTheme(
  repos: PublicRepositories,
  slug: string,
): Promise<void> {
  assertSlug(slug);
  const deleted = await repos.themes.deleteBySlug(slug);
  if (!deleted) {
    throw new AppError(404, 'Theme not found', 'THEME_NOT_FOUND');
  }
}

export async function duplicateTheme(
  repos: PublicRepositories,
  slug: string,
): Promise<Theme> {
  const source = await requireTheme(repos, slug);

  let candidate = `${slug}-copy`;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const exists = await repos.themes.findBySlug(candidate);
    if (!exists) {
      break;
    }
    candidate = `${slug}-copy-${attempt + 2}`;
  }

  return repos.themes.insert({
    slug: candidate,
    name: `${source.name} copy`,
    description: source.description,
    tokens: source.tokens,
    status: 'draft',
  });
}
