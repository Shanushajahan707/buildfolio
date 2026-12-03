import type { Theme, ThemeStatus, ThemeTokens } from '../entities/theme.entity.js';

export interface ThemeWrite {
  slug: string;
  name: string;
  description: string | null;
  tokens: ThemeTokens;
  status: ThemeStatus;
}

export interface ThemePatch {
  name?: string | undefined;
  description?: string | null | undefined;
  tokens?: ThemeTokens | undefined;
  status?: ThemeStatus | undefined;
  isDefault?: boolean | undefined;
  isActive?: boolean | undefined;
  publishedAt?: Date | null | undefined;
}

export interface ThemeRepository {
  findActivePublished(): Promise<Theme | null>;
  findDefaultPublished(): Promise<Theme | null>;
  findPublishedBySlug(slug: string): Promise<Theme | null>;
  listPublished(): Promise<Theme[]>;
  listAll(): Promise<Theme[]>;
  findBySlug(slug: string): Promise<Theme | null>;
  insert(write: ThemeWrite): Promise<Theme>;
  update(slug: string, patch: ThemePatch): Promise<Theme | null>;
  deleteBySlug(slug: string): Promise<boolean>;
}
