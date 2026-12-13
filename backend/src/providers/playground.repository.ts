import { randomUUID } from 'node:crypto';
import type { Collection, Db, Document, Filter } from 'mongodb';
import type {
  PlaygroundStatus,
  ProjectPlaygroundPatch,
  ProjectPlaygroundWrite,
} from '../entities/playground.entity.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import { toProjectPlayground } from './playground.mapper.js';

function playgrounds(db: Db): Collection<Document> {
  return db.collection('project_playgrounds');
}

function publicFilter(includeUnlisted: boolean): Filter<Document> {
  return {
    status: 'published',
    visibility: includeUnlisted ? { $in: ['public', 'unlisted'] } : 'public',
  };
}

export function createPlaygroundRepository(db: Db): PlaygroundRepository {
  return {
    async listForProject(projectId) {
      const docs = await playgrounds(db)
        .find({ projectId })
        .sort({ order: 1, createdAt: 1 })
        .toArray();
      return docs.map(toProjectPlayground);
    },

    async listByProjectSlug(projectSlug) {
      const docs = await playgrounds(db)
        .find({ projectSlug })
        .sort({ order: 1, createdAt: 1 })
        .toArray();
      return docs.map(toProjectPlayground);
    },

    async findById(playgroundId) {
      const doc = await playgrounds(db).findOne({ id: playgroundId });
      return doc ? toProjectPlayground(doc) : null;
    },

    async findBySlug(projectId, slug) {
      const doc = await playgrounds(db).findOne({ projectId, slug });
      return doc ? toProjectPlayground(doc) : null;
    },

    async create(projectId, projectSlug, write: ProjectPlaygroundWrite) {
      const now = new Date();
      const doc = {
        id: randomUUID(),
        projectId,
        projectSlug,
        ...write,
        status: 'draft' as PlaygroundStatus,
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      await playgrounds(db).insertOne(doc);
      return toProjectPlayground(doc);
    },

    async update(playgroundId, patch: ProjectPlaygroundPatch) {
      const result = await playgrounds(db).findOneAndUpdate(
        { id: playgroundId },
        { $set: { ...patch, updatedAt: new Date() } },
        { returnDocument: 'after' },
      );
      return result ? toProjectPlayground(result) : null;
    },

    async setStatus(playgroundId, status, publishedAt) {
      const set: Document = { status, updatedAt: new Date() };
      if (publishedAt !== undefined) set.publishedAt = publishedAt;
      const result = await playgrounds(db).findOneAndUpdate(
        { id: playgroundId },
        { $set: set },
        { returnDocument: 'after' },
      );
      return result ? toProjectPlayground(result) : null;
    },

    async delete(playgroundId) {
      const result = await playgrounds(db).deleteOne({ id: playgroundId });
      return result.deletedCount > 0;
    },

    async deleteByProject(projectId) {
      await playgrounds(db).deleteMany({ projectId });
    },

    async listPublicForProject(projectId, options = {}) {
      const docs = await playgrounds(db)
        .find({ projectId, ...publicFilter(options.includeUnlisted ?? false) })
        .sort({ featured: -1, order: 1, createdAt: 1 })
        .toArray();
      return docs.map(toProjectPlayground);
    },

    async listAllPublic(limit = 200) {
      const docs = await playgrounds(db)
        .find(publicFilter(false))
        .sort({ featured: -1, order: 1, publishedAt: -1 })
        .limit(Math.min(Math.max(limit, 1), 500))
        .toArray();
      return docs.map(toProjectPlayground);
    },
  };
}
