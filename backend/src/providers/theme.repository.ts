import type { Db } from 'mongodb';
import type { ThemeRepository } from '../repositories/theme.repository.js';
import { toTheme } from './theme.mapper.js';

export function createThemeRepository(db: Db): ThemeRepository {
  const themes = () => db.collection('themes');

  return {
    async findActivePublished() {
      const doc = await themes().findOne({ status: 'published', isActive: true });
      return doc ? toTheme(doc) : null;
    },

    async findDefaultPublished() {
      const doc = await themes().findOne({ status: 'published', isDefault: true });
      return doc ? toTheme(doc) : null;
    },

    async findPublishedBySlug(slug: string) {
      const doc = await themes().findOne({ status: 'published', slug });
      return doc ? toTheme(doc) : null;
    },

    async listPublished() {
      const docs = await themes().find({ status: 'published' }).sort({ name: 1 }).toArray();
      return docs.map(toTheme);
    },
  };
}
