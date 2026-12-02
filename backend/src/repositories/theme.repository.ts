import type { Theme } from '../entities/theme.entity.js';

export interface ThemeRepository {
  findActivePublished(): Promise<Theme | null>;
  findDefaultPublished(): Promise<Theme | null>;
  findPublishedBySlug(slug: string): Promise<Theme | null>;
  listPublished(): Promise<Theme[]>;
}
