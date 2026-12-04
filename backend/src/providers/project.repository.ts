import { ObjectId, type Db, type Document, type Filter } from 'mongodb';
import { AppError } from '../utils/app-error.js';
import type {
  AdminProjectListOptions,
  ProjectListQuery,
  ProjectListResult,
  ProjectRepository,
  ProjectCategoryCount,
  ProjectTechnologyCount,
  ProjectWrite,
} from '../repositories/project.repository.js';
import type {
  Project,
  ProjectCategory,
  ProjectPublicationState,
  ProjectVisibility,
  TechnologyCategory,
} from '../entities/project.entity.js';
import { toProject } from './project.mapper.js';

const PUBLIC_PROJECT_FILTER = { publication: 'published', visibility: 'public' } as const;

function collectPublicIds(value: unknown, into: Set<string>): void {
  if (Array.isArray(value)) {
    for (const entry of value) {
      collectPublicIds(entry, into);
    }
    return;
  }
  if (typeof value === 'object' && value !== null) {
    for (const [key, entry] of Object.entries(value)) {
      if (key === 'publicId' && typeof entry === 'string' && entry.length > 0) {
        into.add(entry);
      } else {
        collectPublicIds(entry, into);
      }
    }
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface CursorPayload {
  d: number;
  i: string;
}

function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

function decodeCursor(cursor: string): CursorPayload {
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, 'base64url').toString('utf8'),
    ) as Partial<CursorPayload>;
    if (
      typeof parsed.d !== 'number' ||
      typeof parsed.i !== 'string' ||
      !ObjectId.isValid(parsed.i)
    ) {
      throw new Error('invalid cursor payload');
    }
    return { d: parsed.d, i: parsed.i };
  } catch {
    throw new AppError(400, 'Invalid cursor', 'INVALID_CURSOR');
  }
}

export function createProjectRepository(db: Db): ProjectRepository {
  const projects = () => db.collection('projects');

  return {
    async listPublished(query: ProjectListQuery): Promise<ProjectListResult> {
      const filter: Filter<Document> = { ...PUBLIC_PROJECT_FILTER };

      if (query.category) {
        filter.category = query.category;
      }
      if (query.status) {
        filter.status = query.status;
      }
      if (query.featuredOnly) {
        filter.isFeatured = true;
      }
      if (query.technology) {
        filter['technologies.name'] = {
          $regex: escapeRegex(query.technology),
          $options: 'i',
        };
      }
      if (query.q) {
        const pattern = { $regex: escapeRegex(query.q), $options: 'i' };
        filter.$or = [{ title: pattern }, { tagline: pattern }, { shortDescription: pattern }];
      }
      if (query.cursor) {
        const cursor = decodeCursor(query.cursor);
        const cursorClauses: Filter<Document>[] = [
          { displayOrder: { $gt: cursor.d } },
          { displayOrder: cursor.d, _id: { $gt: new ObjectId(cursor.i) } },
        ];
        filter.$and = [
          ...(Array.isArray(filter.$and) ? filter.$and : []),
          { $or: cursorClauses },
        ];
      }

      const docs = await projects()
        .find(filter)
        .sort({ displayOrder: 1, _id: 1 })
        .limit(query.limit + 1)
        .toArray();

      const hasMore = docs.length > query.limit;
      const page = docs.slice(0, query.limit);
      const items = page.map(toProject);
      const last = items[items.length - 1];

      return {
        items,
        nextCursor:
          hasMore && last ? encodeCursor({ d: last.displayOrder, i: last.id }) : null,
      };
    },

    async findPublishedBySlug(slug: string) {
      const doc = await projects().findOne({
        ...PUBLIC_PROJECT_FILTER,
        slug,
      });
      return doc ? toProject(doc) : null;
    },

    async listFeaturedPublished(limit: number) {
      const docs = await projects()
        .find({ ...PUBLIC_PROJECT_FILTER, isFeatured: true })
        .sort({ displayOrder: 1, _id: 1 })
        .limit(limit)
        .toArray();
      return docs.map(toProject);
    },

    async listLatestPublished(limit: number) {
      const docs = await projects()
        .find(PUBLIC_PROJECT_FILTER)
        .sort({ publishedAt: -1, _id: -1 })
        .limit(limit)
        .toArray();
      return docs.map(toProject);
    },

    async listPublishedCategories(): Promise<ProjectCategoryCount[]> {
      const rows = await projects()
        .aggregate<{ _id: ProjectCategory; count: number }>([
          { $match: { ...PUBLIC_PROJECT_FILTER } },
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ])
        .toArray();
      return rows.map((row) => ({ category: row._id, count: row.count }));
    },

    async listPublishedTechnologies(): Promise<ProjectTechnologyCount[]> {
      const rows = await projects()
        .aggregate<{
          _id: { name: string; category: TechnologyCategory };
          count: number;
        }>([
          { $match: { ...PUBLIC_PROJECT_FILTER } },
          { $unwind: '$technologies' },
          {
            $group: {
              _id: {
                name: '$technologies.name',
                category: '$technologies.category',
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1, '_id.name': 1 } },
        ])
        .toArray();
      return rows.map((row) => ({
        name: row._id.name,
        category: row._id.category,
        count: row.count,
      }));
    },

    async listAll(options: AdminProjectListOptions = {}) {
      const filter: Filter<Document> = {};
      if (options.publication) {
        filter.publication = options.publication;
      }
      if (options.visibility) {
        filter.visibility = options.visibility;
      }
      if (options.q) {
        const pattern = { $regex: escapeRegex(options.q), $options: 'i' };
        filter.$or = [{ title: pattern }, { slug: pattern }, { tagline: pattern }];
      }
      const docs = await projects()
        .find(filter)
        .sort({ updatedAt: -1, _id: -1 })
        .limit(options.limit ?? 100)
        .toArray();
      return docs.map(toProject);
    },

    async listMediaReferences(publicId: string) {
      const docs = await projects()
        .find({
          $or: [
            { 'sections.images.publicId': publicId },
            { mediaRefs: publicId },
          ],
        })
        .project({ slug: 1, publication: 1, visibility: 1 })
        .toArray();
      return docs.map(toProject);
    },

    async countAll() {
      return projects().countDocuments({});
    },

    async findBySlug(slug: string) {
      const doc = await projects().findOne({ slug });
      return doc ? toProject(doc) : null;
    },

    async save(project: ProjectWrite): Promise<Project> {
      const now = new Date();
      const existing = await projects().findOne({ slug: project.slug });
      const id =
        existing?._id ??
        (project.id && ObjectId.isValid(project.id)
          ? new ObjectId(project.id)
          : new ObjectId());
      const { id: _ignoredId, ...fields } = project;
      const mediaRefs = new Set<string>();
      collectPublicIds(fields, mediaRefs);
      const doc = {
        _id: id,
        ...fields,
        mediaRefs: [...mediaRefs].sort(),
        createdAt: (existing?.createdAt as Date | undefined) ?? now,
        updatedAt: now,
      };
      await projects().replaceOne({ slug: project.slug }, doc, { upsert: true });
      return toProject(doc);
    },

    async setPublication(slug: string, publication: ProjectPublicationState) {
      const existing = await projects().findOne({ slug });
      if (!existing) {
        return null;
      }
      const publishedAt =
        publication === 'published'
          ? ((existing.publishedAt as Date | null | undefined) ?? new Date())
          : ((existing.publishedAt as Date | null | undefined) ?? null);
      await projects().updateOne(
        { slug },
        { $set: { publication, publishedAt, updatedAt: new Date() } },
      );
      const doc = await projects().findOne({ slug });
      return doc ? toProject(doc) : null;
    },

    async setVisibility(slug: string, visibility: ProjectVisibility) {
      const result = await projects().updateOne(
        { slug },
        { $set: { visibility, updatedAt: new Date() } },
      );
      if (result.matchedCount === 0) {
        return null;
      }
      const doc = await projects().findOne({ slug });
      return doc ? toProject(doc) : null;
    },

    async deleteBySlug(slug: string) {
      const result = await projects().deleteOne({ slug });
      return result.deletedCount > 0;
    },
  };
}
