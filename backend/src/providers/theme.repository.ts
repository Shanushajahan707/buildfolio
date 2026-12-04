import { ObjectId, type Db } from 'mongodb';
import type {
  ThemePatch,
  ThemeRepository,
  ThemeWrite,
} from '../repositories/theme.repository.js';
import type { ThemeTokens } from '../entities/theme.entity.js';
import { toTheme } from './theme.mapper.js';

export function createThemeRepository(db: Db): ThemeRepository {
  const themes = () => db.collection('themes');

  async function clearSingletonFlags(
    flag: 'isDefault' | 'isActive',
    exceptId: ObjectId,
  ): Promise<void> {
    await themes().updateMany(
      { [flag]: true, _id: { $ne: exceptId } },
      { $set: { [flag]: false } },
    );
  }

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

    async listAll() {
      const docs = await themes().find({}).sort({ name: 1 }).toArray();
      return docs.map(toTheme);
    },

    async findBySlug(slug: string) {
      const doc = await themes().findOne({ slug });
      return doc ? toTheme(doc) : null;
    },

    async insert(write: ThemeWrite) {
      const now = new Date();
      const doc = {
        slug: write.slug,
        name: write.name,
        description: write.description,
        status: write.status,
        isDefault: false,
        isActive: false,
        tokens: write.tokens satisfies ThemeTokens,
        version: 1,
        publishedAt: write.status === 'published' ? now : null,
        createdAt: now,
        updatedAt: now,
      };
      const result = await themes().insertOne(doc);
      const created = await themes().findOne({ _id: result.insertedId });
      if (!created) {
        throw new Error('Theme insert failed');
      }
      return toTheme(created);
    },

    async update(slug: string, patch: ThemePatch) {
      const existing = await themes().findOne({ slug });
      if (!existing) {
        return null;
      }
      const id = existing._id as ObjectId;

      if (patch.isDefault === true) {
        await clearSingletonFlags('isDefault', id);
      }
      if (patch.isActive === true) {
        await clearSingletonFlags('isActive', id);
      }

      const set: Record<string, unknown> = { updatedAt: new Date() };
      if (patch.name !== undefined) set.name = patch.name;
      if (patch.description !== undefined) set.description = patch.description;
      if (patch.tokens !== undefined) set.tokens = patch.tokens;
      if (patch.status !== undefined) set.status = patch.status;
      if (patch.isDefault !== undefined) set.isDefault = patch.isDefault;
      if (patch.isActive !== undefined) set.isActive = patch.isActive;
      if (patch.publishedAt !== undefined) set.publishedAt = patch.publishedAt;

      const hasContentUpdate =
        patch.name !== undefined ||
        patch.description !== undefined ||
        patch.tokens !== undefined;

      await themes().updateOne(
        { _id: id },
        hasContentUpdate
          ? { $set: set, $inc: { version: 1 } }
          : { $set: set },
      );
      const updated = await themes().findOne({ _id: id });
      return updated ? toTheme(updated) : null;
    },

    async deleteBySlug(slug: string) {
      const result = await themes().deleteOne({ slug });
      return result.deletedCount > 0;
    },
  };
}
