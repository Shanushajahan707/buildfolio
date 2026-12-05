import { ObjectId, type Db, type Document, type Filter } from 'mongodb';
import { AppError } from '../utils/app-error.js';
import type {
  AdminProjectListOptions,
  DiscoveryFacets,
  ExploreProjectQuery,
  ExploreProjectResult,
  ProjectListQuery,
  ProjectListResult,
  ProjectRepository,
  ProjectCategoryCount,
  ProjectTechnologyCount,
  StatusCount,
  TechnologyOverview,
  YearCount,
  ProjectWrite,
} from '../repositories/project.repository.js';
import type {
  Project,
  ProjectApproach,
  ProjectCategory,
  ProjectComplexity,
  ProjectPublicationState,
  ProjectStatus,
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

function exactRegex(value: string): Filter<Document> {
  return { $regex: `^${escapeRegex(value)}$`, $options: 'i' };
}

const EXPLORE_SEARCH_FIELDS = [
  'title',
  'tagline',
  'shortDescription',
  'fullDescription',
  'technologies.name',
  'category',
  'story.journey.inspiration',
  'story.journey.problem',
  'story.journey.technologyChoice',
  'story.journey.approach',
  'story.journey.challenges',
  'story.journey.solutions',
  'story.journey.learnings',
  'story.journey.improvements',
  'story.architecture.overview',
  'story.architecture.frontend',
  'story.architecture.backend',
  'story.architecture.database',
  'story.architecture.authentication',
  'story.architecture.apiCommunication',
  'story.architecture.integrations',
  'story.architecture.deployment',
  'story.timeline.title',
  'story.metrics.label',
  'story.metrics.value',
  'story.versions.title',
  'story.versions.version',
  'story.blocks.text',
  'story.blocks.title',
  'story.blocks.heading.text',
] as const;

function buildExploreFilter(query: ExploreProjectQuery): Filter<Document> {
  const filter: Filter<Document> = { ...PUBLIC_PROJECT_FILTER };

  if (query.q) {
    const pattern = { $regex: escapeRegex(query.q), $options: 'i' };
    filter.$or = EXPLORE_SEARCH_FIELDS.map((field) => ({ [field]: pattern }));
  }
  if (query.technologies && query.technologies.length > 0) {
    const clauses = query.technologies.map((name) => ({
      'technologies.name': exactRegex(name),
    }));
    if (query.technologyMatch === 'all') {
      filter.$and = [...(Array.isArray(filter.$and) ? filter.$and : []), ...clauses];
    } else {
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        { $or: clauses },
      ];
    }
  }
  if (query.categories && query.categories.length > 0) {
    filter.category = { $in: query.categories };
  }
  if (query.statuses && query.statuses.length > 0) {
    filter.status = { $in: query.statuses };
  }
  if (query.featuredOnly) {
    filter.isFeatured = true;
  }
  if (query.approach) {
    filter.approach = query.approach;
  }
  if (query.complexity) {
    filter.complexity = query.complexity;
  }
  if (query.year) {
    filter.$expr = {
      $eq: [{ $year: { $ifNull: ['$publishedAt', '$createdAt'] } }, query.year],
    };
  }
  return filter;
}

function exploreSort(query: ExploreProjectQuery): {
  sort: Record<string, 1 | -1>;
  collation?: { locale: string; strength: number };
} {
  switch (query.sort) {
    case 'oldest':
      return { sort: { publishedAt: 1, createdAt: 1, _id: 1 } };
    case 'updated':
      return { sort: { updatedAt: -1, _id: -1 } };
    case 'title-asc':
      return {
        sort: { title: 1, _id: 1 },
        collation: { locale: 'en', strength: 2 },
      };
    case 'title-desc':
      return {
        sort: { title: -1, _id: -1 },
        collation: { locale: 'en', strength: 2 },
      };
    case 'featured':
      return { sort: { isFeatured: -1, displayOrder: 1, _id: 1 } };
    case 'latest':
    default:
      return { sort: { publishedAt: -1, createdAt: -1, _id: -1 } };
  }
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

  async function aggregateCategories(): Promise<ProjectCategoryCount[]> {
    const rows = await projects()
      .aggregate<{ _id: ProjectCategory; count: number }>([
        { $match: { ...PUBLIC_PROJECT_FILTER } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ])
      .toArray();
    return rows.map((row) => ({ category: row._id, count: row.count }));
  }

  async function aggregateTechnologies(): Promise<ProjectTechnologyCount[]> {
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
  }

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
      return aggregateCategories();
    },

    async listPublishedTechnologies(): Promise<ProjectTechnologyCount[]> {
      return aggregateTechnologies();
    },

    async explore(query: ExploreProjectQuery): Promise<ExploreProjectResult> {
      const filter = buildExploreFilter(query);
      const { sort, collation } = exploreSort(query);
      const skip = (query.page - 1) * query.limit;

      const cursor = projects().find(filter).sort(sort);
      if (collation) {
        cursor.collation(collation);
      }
      const [total, docs] = await Promise.all([
        projects().countDocuments(filter),
        cursor.skip(skip).limit(query.limit).toArray(),
      ]);

      return {
        items: docs.map(toProject),
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      };
    },

    async listDiscoveryFacets(): Promise<DiscoveryFacets> {
      const [
        technologies,
        categories,
        statusRows,
        approachRows,
        complexityRows,
        yearRows,
      ] = await Promise.all([
        aggregateTechnologies(),
        aggregateCategories(),
        projects()
          .aggregate<{ _id: ProjectStatus; count: number }>([
            { $match: { ...PUBLIC_PROJECT_FILTER } },
            { $group: { _id: '$status', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
          ])
          .toArray()
          .then((rows): StatusCount[] =>
            rows.map((row) => ({ status: row._id, count: row.count })),
          ),
        projects()
          .aggregate<{ _id: ProjectApproach | null; count: number }>([
            {
              $match: {
                ...PUBLIC_PROJECT_FILTER,
                approach: { $exists: true, $nin: [null, ''] },
              },
            },
            { $group: { _id: '$approach', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
          ])
          .toArray()
          .then((rows) =>
            rows
              .filter((row): row is { _id: ProjectApproach; count: number } =>
                Boolean(row._id),
              )
              .map((row) => ({ approach: row._id, count: row.count })),
          ),
        projects()
          .aggregate<{ _id: ProjectComplexity | null; count: number }>([
            {
              $match: {
                ...PUBLIC_PROJECT_FILTER,
                complexity: { $exists: true, $nin: [null, ''] },
              },
            },
            { $group: { _id: '$complexity', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
          ])
          .toArray()
          .then((rows) =>
            rows
              .filter((row): row is { _id: ProjectComplexity; count: number } =>
                Boolean(row._id),
              )
              .map((row) => ({ complexity: row._id, count: row.count })),
          ),
        projects()
          .aggregate<{ _id: number | null; count: number }>([
            { $match: { ...PUBLIC_PROJECT_FILTER } },
            {
              $group: {
                _id: { $year: { $ifNull: ['$publishedAt', '$createdAt'] } },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: -1 } },
          ])
          .toArray()
          .then((rows): YearCount[] =>
            rows
              .filter(
                (row): row is { _id: number; count: number } =>
                  typeof row._id === 'number',
              )
              .map((row) => ({ year: row._id, count: row.count })),
          ),
      ]);

      return { technologies, categories, statuses: statusRows, approaches: approachRows, complexities: complexityRows, years: yearRows };
    },

    async getTechnologyOverview(
      name: string,
      limit: number,
      page: number,
    ): Promise<TechnologyOverview | null> {
      const match: Filter<Document> = {
        ...PUBLIC_PROJECT_FILTER,
        'technologies.name': exactRegex(name),
      };
      const skip = (page - 1) * limit;

      const [count, docs, categoryRows, techRows] = await Promise.all([
        projects().countDocuments(match),
        projects()
          .find(match)
          .sort({ isFeatured: -1, displayOrder: 1, _id: 1 })
          .skip(skip)
          .limit(limit)
          .toArray(),
        projects()
          .aggregate<{ _id: ProjectCategory; count: number }>([
            { $match: match },
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
          ])
          .toArray(),
        projects()
          .aggregate<{
            _id: { name: string; category: TechnologyCategory };
            count: number;
          }>([
            { $match: match },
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
          ])
          .toArray(),
      ]);

      if (count === 0) {
        return null;
      }

      const needle = name.trim().toLowerCase();
      const seen = new Set<string>();
      const relatedTechnologies = techRows
        .map((row) => ({
          name: row._id.name,
          category: row._id.category,
          count: row.count,
        }))
        .filter((row) => {
          const key = row.name.toLowerCase();
          if (key === needle || seen.has(key)) {
            return false;
          }
          seen.add(key);
          return true;
        })
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
        .slice(0, 8);

      return {
        name,
        count,
        categories: categoryRows.map((row) => ({
          category: row._id,
          count: row.count,
        })),
        relatedTechnologies,
        projects: docs.map(toProject),
        totalPages: Math.max(1, Math.ceil(count / limit)),
      };
    },

    async listPublishedForScoring(): Promise<Project[]> {
      const docs = await projects()
        .find(PUBLIC_PROJECT_FILTER)
        .project({
          slug: 1,
          title: 1,
          tagline: 1,
          shortDescription: 1,
          category: 1,
          status: 1,
          technologies: 1,
          isFeatured: 1,
          displayOrder: 1,
          publishedAt: 1,
          createdAt: 1,
          updatedAt: 1,
          approach: 1,
          complexity: 1,
        })
        .toArray();
      return docs.map(toProject);
    },

    async findPublishedBySlugs(slugs: string[]): Promise<Project[]> {
      if (slugs.length === 0) {
        return [];
      }
      const docs = await projects()
        .find({ ...PUBLIC_PROJECT_FILTER, slug: { $in: slugs } })
        .sort({ displayOrder: 1, _id: 1 })
        .toArray();
      return docs.map(toProject);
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
