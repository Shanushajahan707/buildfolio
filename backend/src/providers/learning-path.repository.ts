import { randomUUID } from 'node:crypto';
import type { Collection, Db, Document, Filter } from 'mongodb';
import type {
  LearningPathStatus,
  LearningPathPatch,
  LearningPathWrite,
} from '../entities/learning-path.entity.js';
import type {
  LearningPathRepository,
  PublicLearningPathListQuery,
} from '../repositories/learning-path.repository.js';
import { toLearningPath } from './learning-path.mapper.js';

function paths(db: Db): Collection<Document> {
  return db.collection('learning_paths');
}

function publicFilter(): Filter<Document> {
  return { status: 'published', visibility: 'public' };
}

function buildListFilter(
  query: PublicLearningPathListQuery,
): Filter<Document> {
  const filter: Filter<Document> = { ...publicFilter() };
  if (query.q) {
    const regex = new RegExp(
      query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i',
    );
    filter.$or = [
      { title: regex },
      { subtitle: regex },
      { description: regex },
      { tags: regex },
    ];
  }
  if (query.category) filter.category = query.category;
  if (query.difficulty) filter.difficulty = query.difficulty;
  return filter;
}

function sortSpec(query: PublicLearningPathListQuery): Document {
  switch (query.sort) {
    case 'latest':
      return { publishedAt: -1, order: 1 };
    case 'title':
      return { title: 1 };
    case 'featured':
    default:
      return { featured: -1, order: 1, publishedAt: -1 };
  }
}

export function createLearningPathRepository(db: Db): LearningPathRepository {
  return {
    async listAll() {
      const docs = await paths(db)
        .find({})
        .sort({ order: 1, createdAt: 1 })
        .toArray();
      return docs.map(toLearningPath);
    },

    async listPublic(query) {
      const filter = buildListFilter(query);
      const [docs, total] = await Promise.all([
        paths(db)
          .find(filter)
          .sort(sortSpec(query))
          .skip((query.page - 1) * query.limit)
          .limit(query.limit)
          .toArray(),
        paths(db).countDocuments(filter),
      ]);
      return {
        items: docs.map(toLearningPath),
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      };
    },

    async listAllPublic(limit = 200) {
      const docs = await paths(db)
        .find(publicFilter())
        .sort({ featured: -1, order: 1, publishedAt: -1 })
        .limit(Math.min(Math.max(limit, 1), 500))
        .toArray();
      return docs.map(toLearningPath);
    },

    async listPublicCategories() {
      const rows = await paths(db).distinct('category', publicFilter());
      return rows
        .filter((value): value is string => typeof value === 'string' && value.length > 0)
        .sort((a, b) => a.localeCompare(b));
    },

    async findById(id) {
      const doc = await paths(db).findOne({ id });
      return doc ? toLearningPath(doc) : null;
    },

    async findBySlug(slug) {
      const doc = await paths(db).findOne({ slug });
      return doc ? toLearningPath(doc) : null;
    },

    async findPublicBySlug(slug) {
      const doc = await paths(db).findOne({
        slug,
        status: 'published',
        visibility: { $in: ['public', 'unlisted'] },
      });
      return doc ? toLearningPath(doc) : null;
    },

    async create(write: LearningPathWrite) {
      const now = new Date();
      const doc = {
        id: randomUUID(),
        ...write,
        status: 'draft' as LearningPathStatus,
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      await paths(db).insertOne(doc);
      return toLearningPath(doc);
    },

    async update(id, patch: LearningPathPatch) {
      const result = await paths(db).findOneAndUpdate(
        { id },
        { $set: { ...patch, updatedAt: new Date() } },
        { returnDocument: 'after' },
      );
      return result ? toLearningPath(result) : null;
    },

    async setStatus(id, status, publishedAt) {
      const set: Document = { status, updatedAt: new Date() };
      if (publishedAt !== undefined) set.publishedAt = publishedAt;
      const result = await paths(db).findOneAndUpdate(
        { id },
        { $set: set },
        { returnDocument: 'after' },
      );
      return result ? toLearningPath(result) : null;
    },

    async delete(id) {
      const result = await paths(db).deleteOne({ id });
      return result.deletedCount > 0;
    },
  };
}
