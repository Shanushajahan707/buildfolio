import { randomUUID } from 'node:crypto';
import type { Collection, Db, Document, Filter } from 'mongodb';
import type {
  ProjectTourPatch,
  ProjectTourWrite,
  TourStatus,
} from '../entities/tour.entity.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import { toProjectTour } from './tour.mapper.js';

function tours(db: Db): Collection<Document> {
  return db.collection('project_tours');
}

function publicFilter(includeUnlisted: boolean): Filter<Document> {
  return {
    status: 'published',
    visibility: includeUnlisted ? { $in: ['public', 'unlisted'] } : 'public',
  };
}

export function createTourRepository(db: Db): TourRepository {
  return {
    async listForProject(projectId) {
      const docs = await tours(db)
        .find({ projectId })
        .sort({ order: 1, createdAt: 1 })
        .toArray();
      return docs.map(toProjectTour);
    },

    async listByProjectSlug(projectSlug) {
      const docs = await tours(db)
        .find({ projectSlug })
        .sort({ order: 1, createdAt: 1 })
        .toArray();
      return docs.map(toProjectTour);
    },

    async findById(tourId) {
      const doc = await tours(db).findOne({ id: tourId });
      return doc ? toProjectTour(doc) : null;
    },

    async findBySlug(projectId, slug) {
      const doc = await tours(db).findOne({ projectId, slug });
      return doc ? toProjectTour(doc) : null;
    },

    async create(projectId, projectSlug, write: ProjectTourWrite) {
      const now = new Date();
      const doc = {
        id: randomUUID(),
        projectId,
        projectSlug,
        ...write,
        status: 'draft' as TourStatus,
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      await tours(db).insertOne(doc);
      return toProjectTour(doc);
    },

    async update(tourId, patch: ProjectTourPatch) {
      const result = await tours(db).findOneAndUpdate(
        { id: tourId },
        { $set: { ...patch, updatedAt: new Date() } },
        { returnDocument: 'after' },
      );
      return result ? toProjectTour(result) : null;
    },

    async setStatus(tourId, status, publishedAt) {
      const set: Document = { status, updatedAt: new Date() };
      if (publishedAt !== undefined) set.publishedAt = publishedAt;
      const result = await tours(db).findOneAndUpdate(
        { id: tourId },
        { $set: set },
        { returnDocument: 'after' },
      );
      return result ? toProjectTour(result) : null;
    },

    async delete(tourId) {
      const result = await tours(db).deleteOne({ id: tourId });
      return result.deletedCount > 0;
    },

    async deleteByProject(projectId) {
      await tours(db).deleteMany({ projectId });
    },

    async listPublicForProject(projectId, options = {}) {
      const docs = await tours(db)
        .find({ projectId, ...publicFilter(options.includeUnlisted ?? false) })
        .sort({ featured: -1, order: 1, createdAt: 1 })
        .toArray();
      return docs.map(toProjectTour);
    },

    async listAllPublic(limit = 200) {
      const docs = await tours(db)
        .find(publicFilter(false))
        .sort({ featured: -1, order: 1, publishedAt: -1 })
        .limit(Math.min(Math.max(limit, 1), 500))
        .toArray();
      return docs.map(toProjectTour);
    },
  };
}
