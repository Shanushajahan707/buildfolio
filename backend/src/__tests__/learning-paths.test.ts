import type { Project } from '../entities/project.entity.js';
import type { ProjectDocumentation } from '../entities/documentation.entity.js';
import type { ProjectStory } from '../entities/story.entity.js';
import type { ArchitectureProfile } from '../entities/architecture.entity.js';
import type { ProjectTour } from '../entities/tour.entity.js';
import type { ProjectPlayground } from '../entities/playground.entity.js';
import type {
  LearningPath,
  LearningPathItem,
  LearningPathSection,
  LearningPathWrite,
  LearningResource,
} from '../entities/learning-path.entity.js';
import type {
  ProjectRepository,
  ProjectWrite,
} from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import { AppError } from '../utils/app-error.js';
import {
  createLearningPath,
  deleteLearningPath,
  duplicateLearningPath,
  getLearningPath,
  listLearningPaths,
  publishLearningPath,
  reorderLearningPaths,
  setLearningPathStatus,
  unpublishLearningPath,
} from '../usecases/learning-path-admin.usecase.js';
import {
  getPublicLearningPath,
  getPublicLearningPathItem,
  listPublicLearningPaths,
  submitLearningAssessment,
} from '../usecases/public-learning-path.usecase.js';
import { validateLearningResource } from '../usecases/learning-path-targets.usecase.js';
import {
  learningPathWriteSchema,
  learningPathPatchSchema,
  learningPathListQuerySchema,
} from '../validators/learning-path.validator.js';

const now = new Date('2026-12-07T00:00:00.000Z');

function buildProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'proj-1',
    slug: 'demo-project',
    title: 'Demo Project',
    tagline: 'A demo.',
    shortDescription: 'Short.',
    fullDescription: 'Full description.',
    category: 'personal',
    status: 'development',
    visibility: 'public',
    publication: 'published',
    technologies: [{ name: 'TypeScript', category: 'tool' }],
    accentColor: '#2dd4bf',
    isFeatured: false,
    displayOrder: 1,
    publishedAt: now,
    themeSlug: null,
    links: [],
    sections: [],
    story: null,
    documentation: null,
    architecture: null,
    seo: null,
    internalNotes: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

const story: ProjectStory = {
  blocks: [{ id: 'blk-1', type: 'text', text: 'Once upon a time.' }],
  journey: { problem: 'Builders needed a showcase.' },
};

const documentation: ProjectDocumentation = {
  enabled: true,
  visibility: 'public',
  groups: [
    {
      id: 'g1',
      title: 'Guide',
      pages: [
        {
          id: 'p1',
          slug: 'quickstart',
          title: 'Quickstart',
          description: 'Get started.',
          status: 'published',
          visibility: 'public',
          content: [
            { id: 'db1', type: 'paragraph', text: 'Install the CLI first.' },
          ],
        },
        {
          id: 'p2',
          slug: 'secret',
          title: 'Secret',
          status: 'published',
          visibility: 'private',
          content: [{ id: 'db3', type: 'paragraph', text: 'Hidden.' }],
        },
      ],
    },
  ],
  api: {
    enabled: true,
    globalHeaders: [],
    environments: [],
    endpoints: [],
  },
};

const architecture: ArchitectureProfile = {
  enabled: true,
  visibility: 'public',
  diagrams: [
    {
      id: 'd1',
      slug: 'system-context',
      title: 'System context',
      type: 'system-context',
      visibility: 'public',
      nodes: [
        {
          id: 'node-api',
          label: 'API',
          category: 'backend',
          technology: 'Node.js',
          position: { x: 0, y: 0 },
          visibility: 'public',
        },
      ],
      edges: [],
      flows: [],
    },
    {
      id: 'd2',
      slug: 'internal',
      title: 'Internal',
      type: 'system-context',
      visibility: 'private',
      nodes: [],
      edges: [],
      flows: [],
    },
  ],
};

function buildTour(overrides: Partial<ProjectTour> = {}): ProjectTour {
  return {
    id: 'tour-1',
    projectId: 'proj-1',
    projectSlug: 'demo-project',
    slug: 'guided-tour',
    title: 'Guided Tour',
    difficulty: 'beginner',
    audience: 'general',
    visibility: 'public',
    status: 'published',
    featured: false,
    order: 0,
    steps: [],
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
    ...overrides,
  };
}

function buildPlayground(
  overrides: Partial<ProjectPlayground> = {},
): ProjectPlayground {
  return {
    id: 'pg-1',
    projectId: 'proj-1',
    projectSlug: 'demo-project',
    slug: 'sandbox',
    title: 'Sandbox',
    playgroundType: 'api-explorer',
    status: 'published',
    visibility: 'public',
    featured: false,
    order: 0,
    difficulty: 'beginner',
    audience: 'general',
    modules: [],
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
    ...overrides,
  };
}

function buildItem(overrides: Partial<LearningPathItem> = {}): LearningPathItem {
  return {
    id: 'item-1',
    title: 'Read the docs',
    type: 'custom-content',
    order: 0,
    required: true,
    resource: {
      type: 'custom-content',
      content: [{ id: 'c1', type: 'text', text: 'Hello.' }],
    },
    ...overrides,
  };
}

function buildSection(
  overrides: Partial<LearningPathSection> = {},
): LearningPathSection {
  return {
    id: 'sec-1',
    title: 'Section one',
    order: 0,
    items: [buildItem()],
    ...overrides,
  };
}

function buildWrite(overrides: Partial<LearningPathWrite> = {}): LearningPathWrite {
  return {
    slug: 'fullstack-journey',
    title: 'Full-Stack Journey',
    difficulty: 'beginner',
    audience: 'developer',
    visibility: 'public',
    featured: false,
    order: 0,
    tags: [],
    prerequisites: [],
    objectives: [],
    outcomes: [],
    sections: [buildSection()],
    ...overrides,
  };
}

function createProjectRepo(
  projects: Project[],
): ProjectRepository {
  const findPublished = (slug: string) =>
    projects.find(
      (p) =>
        p.slug === slug &&
        p.publication === 'published' &&
        p.visibility === 'public',
    ) ?? null;
  return {
    async listPublished() {
      return { items: projects, nextCursor: null };
    },
    async findPublishedBySlug(slug: string) {
      return findPublished(slug);
    },
    async findBySlug(slug: string) {
      return projects.find((p) => p.slug === slug) ?? null;
    },
    async listFeaturedPublished() {
      return [];
    },
    async listLatestPublished() {
      return [];
    },
    async listPublishedCategories() {
      return [];
    },
    async listPublishedTechnologies() {
      return [];
    },
    async explore() {
      return { items: [], total: 0, page: 1, limit: 12, totalPages: 1, nextCursor: null };
    },
    async suggestPublished() {
      return [];
    },
    async listDiscoveryFacets() {
      return {
        technologies: [],
        categories: [],
        statuses: [],
        approaches: [],
        complexities: [],
        years: [],
      };
    },
    async getTechnologyOverview() {
      return null;
    },
    async listPublishedForScoring() {
      return projects;
    },
    async findPublishedBySlugs(slugs: string[]) {
      return projects.filter(
        (p) =>
          slugs.includes(p.slug) &&
          p.publication === 'published' &&
          p.visibility === 'public',
      );
    },
    async listAll() {
      return projects;
    },
    async listMediaReferences() {
      return [];
    },
    async countAll() {
      return projects.length;
    },
    async save(input: ProjectWrite) {
      return { ...projects[0], ...input, id: 'proj-new' } as Project;
    },
    async setPublication() {
      return null;
    },
    async setVisibility() {
      return null;
    },
    async deleteBySlug() {
      return true;
    },
  };
}

function createTourRepo(tours: ProjectTour[]): TourRepository {
  return {
    async listForProject() {
      return tours;
    },
    async listByProjectSlug() {
      return tours;
    },
    async findById(id) {
      return tours.find((t) => t.id === id) ?? null;
    },
    async findBySlug(projectId, slug) {
      return (
        tours.find((t) => t.projectId === projectId && t.slug === slug) ?? null
      );
    },
    async create() {
      throw new Error('not implemented');
    },
    async update() {
      return null;
    },
    async setStatus() {
      return null;
    },
    async delete() {
      return false;
    },
    async deleteByProject() {},
    async listPublicForProject(projectId, options = {}) {
      return tours.filter(
        (t) =>
          t.projectId === projectId &&
          t.status === 'published' &&
          (options.includeUnlisted
            ? t.visibility === 'public' || t.visibility === 'unlisted'
            : t.visibility === 'public'),
      );
    },
  };
}

function createPlaygroundRepo(
  playgrounds: ProjectPlayground[],
): PlaygroundRepository {
  return {
    async listForProject() {
      return playgrounds;
    },
    async listByProjectSlug() {
      return playgrounds;
    },
    async findById(id) {
      return playgrounds.find((p) => p.id === id) ?? null;
    },
    async findBySlug(projectId, slug) {
      return (
        playgrounds.find(
          (p) => p.projectId === projectId && p.slug === slug,
        ) ?? null
      );
    },
    async create() {
      throw new Error('not implemented');
    },
    async update() {
      return null;
    },
    async setStatus() {
      return null;
    },
    async delete() {
      return false;
    },
    async deleteByProject() {},
    async listPublicForProject(projectId, options = {}) {
      return playgrounds.filter(
        (p) =>
          p.projectId === projectId &&
          p.status === 'published' &&
          (options.includeUnlisted
            ? p.visibility === 'public' || p.visibility === 'unlisted'
            : p.visibility === 'public'),
      );
    },
  };
}

function createPathRepo(): LearningPathRepository & {
  store: Map<string, LearningPath>;
} {
  const store = new Map<string, LearningPath>();
  let counter = 0;
  const toPublic = (path: LearningPath) =>
    path.status === 'published' && path.visibility === 'public';
  return {
    store,
    async listAll() {
      return [...store.values()].sort((a, b) => a.order - b.order);
    },
    async listPublic(query) {
      let items = [...store.values()].filter(toPublic);
      if (query.q) {
        const q = query.q.toLowerCase();
        items = items.filter((p) =>
          [p.title, p.subtitle, p.description, ...p.tags]
            .filter(Boolean)
            .some((v) => v!.toLowerCase().includes(q)),
        );
      }
      if (query.category) {
        items = items.filter((p) => p.category === query.category);
      }
      if (query.difficulty) {
        items = items.filter((p) => p.difficulty === query.difficulty);
      }
      items.sort((a, b) => {
        if (query.sort === 'latest') {
          return (
            (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0)
          );
        }
        if (query.sort === 'title') return a.title.localeCompare(b.title);
        return b.featured === a.featured
          ? a.order - b.order
          : b.featured
            ? 1
            : -1;
      });
      const total = items.length;
      const pageItems = items.slice(
        (query.page - 1) * query.limit,
        query.page * query.limit,
      );
      return {
        items: pageItems,
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      };
    },
    async listPublicCategories() {
      return [
        ...new Set(
          [...store.values()]
            .filter(toPublic)
            .map((p) => p.category)
            .filter((c): c is string => Boolean(c)),
        ),
      ].sort();
    },
    async findById(id) {
      return store.get(id) ?? null;
    },
    async findBySlug(slug) {
      return [...store.values()].find((p) => p.slug === slug) ?? null;
    },
    async findPublicBySlug(slug) {
      return (
        [...store.values()].find(
          (p) =>
            p.slug === slug &&
            p.status === 'published' &&
            (p.visibility === 'public' || p.visibility === 'unlisted'),
        ) ?? null
      );
    },
    async create(write) {
      counter += 1;
      const path: LearningPath = {
        id: `path-${counter}`,
        ...write,
        status: 'draft',
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      store.set(path.id, path);
      return path;
    },
    async update(id, patch) {
      const existing = store.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...patch, updatedAt: now };
      store.set(id, updated);
      return updated;
    },
    async setStatus(id, status, publishedAt) {
      const existing = store.get(id);
      if (!existing) return null;
      const updated = {
        ...existing,
        status,
        publishedAt:
          publishedAt === undefined ? existing.publishedAt : publishedAt,
        updatedAt: now,
      };
      store.set(id, updated);
      return updated;
    },
    async delete(id) {
      return store.delete(id);
    },
  };
}

interface Harness {
  paths: ReturnType<typeof createPathRepo>;
  projects: ProjectRepository;
  tours: TourRepository;
  playgrounds: PlaygroundRepository;
  admin: {
    learningPaths: LearningPathRepository;
    projects: ProjectRepository;
    tours: TourRepository;
    playgrounds: PlaygroundRepository;
  };
  public: {
    learningPaths: LearningPathRepository;
    projects: ProjectRepository;
    tours: TourRepository;
    playgrounds: PlaygroundRepository;
  };
}

function harness(
  options: {
    projects?: Project[];
    tours?: ProjectTour[];
    playgrounds?: ProjectPlayground[];
  } = {},
): Harness {
  const paths = createPathRepo();
  const projects = createProjectRepo(
    options.projects ?? [
      buildProject({
        story,
        documentation,
        architecture,
      }),
    ],
  );
  const tours = createTourRepo(options.tours ?? [buildTour()]);
  const playgrounds = createPlaygroundRepo(
    options.playgrounds ?? [buildPlayground()],
  );
  return {
    paths,
    projects,
    tours,
    playgrounds,
    admin: { learningPaths: paths, projects, tours, playgrounds },
    public: { learningPaths: paths, projects, tours, playgrounds },
  };
}

async function expectAppError(
  promise: Promise<unknown>,
  code: string,
): Promise<AppError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(code);
    return error as AppError;
  }
  throw new Error(`Expected AppError ${code}`);
}

describe('learning path validator', () => {
  it('accepts a fully populated write', () => {
    expect(learningPathWriteSchema.safeParse(buildWrite()).success).toBe(true);
  });

  it('accepts patch with partial fields', () => {
    expect(
      learningPathPatchSchema.safeParse({ title: 'New title' }).success,
    ).toBe(true);
  });

  it('rejects item type that does not match resource type', () => {
    const write = buildWrite({
      sections: [
        buildSection({
          items: [
            buildItem({
              type: 'project',
              resource: { type: 'custom-content', content: [] },
            }),
          ],
        }),
      ],
    });
    expect(learningPathWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects duplicate item ids within a section', () => {
    const write = buildWrite({
      sections: [
        buildSection({
          items: [buildItem({ id: 'dup' }), buildItem({ id: 'dup', order: 1 })],
        }),
      ],
    });
    expect(learningPathWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects duplicate section ids', () => {
    const write = buildWrite({
      sections: [
        buildSection({ id: 'dup' }),
        buildSection({ id: 'dup', order: 1 }),
      ],
    });
    expect(learningPathWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects non-http external link urls', () => {
    const write = buildWrite({
      sections: [
        buildSection({
          items: [
            buildItem({
              type: 'external-link',
              resource: { type: 'external-link', url: 'javascript:alert(1)' },
            }),
          ],
        }),
      ],
    });
    expect(learningPathWriteSchema.safeParse(write).success).toBe(false);
  });

  it('requires correct options for choice questions', () => {
    const write = buildWrite({
      sections: [
        buildSection({
          items: [
            buildItem({
              type: 'knowledge-check',
              resource: {
                type: 'knowledge-check',
                questions: [
                  {
                    id: 'q1',
                    prompt: 'Pick one',
                    kind: 'single-choice',
                    options: [
                      { id: 'a', label: 'A' },
                      { id: 'b', label: 'B' },
                    ],
                    correctOptionIds: [],
                    acceptedAnswers: [],
                    points: 1,
                  },
                ],
              },
            }),
          ],
        }),
      ],
    });
    expect(learningPathWriteSchema.safeParse(write).success).toBe(false);
  });

  it('requires accepted answers for short-text questions', () => {
    const write = buildWrite({
      sections: [
        buildSection({
          items: [
            buildItem({
              type: 'knowledge-check',
              resource: {
                type: 'knowledge-check',
                questions: [
                  {
                    id: 'q1',
                    prompt: 'Type an answer',
                    kind: 'short-text',
                    options: [],
                    correctOptionIds: [],
                    acceptedAnswers: [],
                    points: 1,
                  },
                ],
              },
            }),
          ],
        }),
      ],
    });
    expect(learningPathWriteSchema.safeParse(write).success).toBe(false);
  });

  it('list query schema applies defaults', () => {
    const parsed = learningPathListQuerySchema.parse({});
    expect(parsed.sort).toBe('featured');
    expect(parsed.page).toBe(1);
    expect(parsed.limit).toBe(24);
  });
});

describe('learning path reference validation', () => {
  it('resolves project resources against live data', async () => {
    const { admin } = harness();
    const resources: LearningResource[] = [
      { type: 'project', projectSlug: 'demo-project' },
      {
        type: 'project-story',
        projectSlug: 'demo-project',
        section: 'journey',
      },
      {
        type: 'documentation',
        projectSlug: 'demo-project',
        pageSlug: 'quickstart',
      },
      {
        type: 'architecture',
        projectSlug: 'demo-project',
        diagramSlug: 'system-context',
      },
      {
        type: 'guided-tour',
        projectSlug: 'demo-project',
        tourSlug: 'guided-tour',
      },
      {
        type: 'playground',
        projectSlug: 'demo-project',
        playgroundSlug: 'sandbox',
      },
      { type: 'external-link', url: 'https://example.com' },
      { type: 'custom-content', content: [] },
      {
        type: 'practical-exercise',
        instructions: 'Do the thing',
        criteria: [],
      },
    ];
    const cache = new Map();
    for (const resource of resources) {
      expect(await validateLearningResource(admin, resource, cache)).toBeNull();
    }
  });

  it('flags missing projects and unpublished tours', async () => {
    const { admin } = harness({
      tours: [buildTour({ status: 'draft' })],
    });
    const cache = new Map();
    expect(
      await validateLearningResource(
        admin,
        { type: 'project', projectSlug: 'missing' },
        cache,
      ),
    ).toMatch(/not found/);
    expect(
      await validateLearningResource(
        admin,
        {
          type: 'guided-tour',
          projectSlug: 'demo-project',
          tourSlug: 'guided-tour',
        },
        cache,
      ),
    ).toMatch(/not found, is not published, or is private/);
    expect(
      await validateLearningResource(
        admin,
        {
          type: 'documentation',
          projectSlug: 'demo-project',
          pageSlug: 'secret',
        },
        cache,
      ),
    ).toMatch(/not found or is not public/);
    expect(
      await validateLearningResource(
        admin,
        {
          type: 'architecture',
          projectSlug: 'demo-project',
          diagramSlug: 'internal',
        },
        cache,
      ),
    ).toMatch(/not found or is private/);
  });

  it('collects issues across sections for admin detail', async () => {
    const { admin, paths } = harness();
    const path = await createLearningPath(
      admin,
      buildWrite({
        sections: [
          buildSection({
            items: [
              buildItem({
                id: 'bad-1',
                type: 'project',
                resource: { type: 'project', projectSlug: 'ghost' },
              }),
              buildItem({
                id: 'bad-2',
                order: 1,
                type: 'guided-tour',
                resource: {
                  type: 'guided-tour',
                  projectSlug: 'demo-project',
                  tourSlug: 'missing-tour',
                },
              }),
            ],
          }),
        ],
      }),
    );
    const detail = await getLearningPath(admin, path.id);
    expect(detail.issues).toHaveLength(2);
    expect(paths.store.size).toBe(1);
  });
});

describe('learning path admin usecases', () => {
  it('creates paths as drafts and lists them', async () => {
    const { admin } = harness();
    const created = await createLearningPath(admin, buildWrite());
    expect(created.status).toBe('draft');
    expect(created.publishedAt).toBeNull();
    const list = await listLearningPaths(admin);
    expect(list.learningPaths).toHaveLength(1);
  });

  it('rejects duplicate slugs', async () => {
    const { admin } = harness();
    await createLearningPath(admin, buildWrite());
    await expectAppError(
      createLearningPath(admin, buildWrite({ title: 'Other' })),
      'LEARNING_PATH_SLUG_CONFLICT',
    );
  });

  it('blocks publishing an empty path', async () => {
    const { admin } = harness();
    const path = await createLearningPath(
      admin,
      buildWrite({ sections: [] }),
    );
    await expectAppError(publishLearningPath(admin, path.id), 'LEARNING_PATH_NOT_PUBLISHABLE');
  });

  it('blocks publishing with unresolved references', async () => {
    const { admin } = harness();
    const path = await createLearningPath(
      admin,
      buildWrite({
        sections: [
          buildSection({
            items: [
              buildItem({
                type: 'project',
                resource: { type: 'project', projectSlug: 'ghost' },
              }),
            ],
          }),
        ],
      }),
    );
    const error = await expectAppError(
      publishLearningPath(admin, path.id),
      'LEARNING_PATH_NOT_PUBLISHABLE',
    );
    expect(error.details).toBeDefined();
  });

  it('publishes, unpublishes, and archives', async () => {
    const { admin } = harness();
    const path = await createLearningPath(admin, buildWrite());
    const published = await publishLearningPath(admin, path.id);
    expect(published.status).toBe('published');
    expect(published.publishedAt).not.toBeNull();
    const draft = await unpublishLearningPath(admin, path.id);
    expect(draft.status).toBe('draft');
    const archived = await setLearningPathStatus(admin, path.id, 'archived');
    expect(archived.status).toBe('archived');
  });

  it('duplicates with a unique slug and private visibility', async () => {
    const { admin } = harness();
    const path = await createLearningPath(admin, buildWrite());
    const copy = await duplicateLearningPath(admin, path.id);
    expect(copy.slug).toBe('fullstack-journey-copy');
    expect(copy.visibility).toBe('private');
    expect(copy.status).toBe('draft');
    const second = await duplicateLearningPath(admin, path.id);
    expect(second.slug).toBe('fullstack-journey-copy-2');
  });

  it('reorders paths and appends unlisted ids', async () => {
    const { admin, paths } = harness();
    const a = await createLearningPath(admin, buildWrite({ slug: 'a-path' }));
    const b = await createLearningPath(admin, buildWrite({ slug: 'b-path' }));
    const c = await createLearningPath(admin, buildWrite({ slug: 'c-path' }));
    const reordered = await reorderLearningPaths(admin, [c.id, a.id]);
    const byId = new Map(reordered.map((p) => [p.id, p.order]));
    expect(byId.get(c.id)).toBe(0);
    expect(byId.get(a.id)).toBe(1);
    expect(byId.get(b.id)).toBe(2);
    expect(paths.store.size).toBe(3);
  });

  it('rejects reorder with unknown ids', async () => {
    const { admin } = harness();
    await expectAppError(
      reorderLearningPaths(admin, ['missing-id']),
      'VALIDATION_ERROR',
    );
  });

  it('deletes paths', async () => {
    const { admin, paths } = harness();
    const path = await createLearningPath(admin, buildWrite());
    await deleteLearningPath(admin, path.id);
    expect(paths.store.size).toBe(0);
    await expectAppError(getLearningPath(admin, path.id), 'LEARNING_PATH_NOT_FOUND');
  });
});

describe('public learning path usecases', () => {
  it('lists only published public paths', async () => {
    const { admin, public: pub } = harness();
    const draft = await createLearningPath(admin, buildWrite());
    const privatePath = await createLearningPath(
      admin,
      buildWrite({ slug: 'secret-path', visibility: 'private' }),
    );
    const publicPath = await createLearningPath(
      admin,
      buildWrite({ slug: 'public-path' }),
    );
    await publishLearningPath(admin, publicPath.id);
    await publishLearningPath(admin, privatePath.id);
    const list = await listPublicLearningPaths(pub, {
      sort: 'featured',
      page: 1,
      limit: 24,
    });
    expect(list.items.map((p) => p.slug)).toEqual(['public-path']);
    expect(draft.status).toBe('draft');
  });

  it('returns detail with resolved resources and no answer keys', async () => {
    const { public: pub, admin } = harness();
    const path = await createLearningPath(
      admin,
      buildWrite({
        sections: [
          buildSection({
            items: [
              buildItem({
                id: 'kq-1',
                type: 'knowledge-check',
                resource: {
                  type: 'knowledge-check',
                  passScorePercent: 50,
                  questions: [
                    {
                      id: 'q1',
                      prompt: 'What is 2+2?',
                      kind: 'single-choice',
                      options: [
                        { id: 'a', label: '3' },
                        { id: 'b', label: '4' },
                      ],
                      correctOptionIds: ['b'],
                      acceptedAnswers: [],
                      explanation: 'Basic math.',
                      points: 2,
                    },
                  ],
                },
              }),
              buildItem({
                id: 'doc-1',
                order: 1,
                type: 'documentation',
                resource: {
                  type: 'documentation',
                  projectSlug: 'demo-project',
                  pageSlug: 'quickstart',
                },
              }),
              buildItem({
                id: 'tour-1',
                order: 2,
                type: 'guided-tour',
                resource: {
                  type: 'guided-tour',
                  projectSlug: 'demo-project',
                  tourSlug: 'guided-tour',
                },
              }),
              buildItem({
                id: 'pg-1',
                order: 3,
                type: 'playground',
                resource: {
                  type: 'playground',
                  projectSlug: 'demo-project',
                  playgroundSlug: 'sandbox',
                },
              }),
            ],
          }),
        ],
      }),
    );
    await publishLearningPath(admin, path.id);
    const detail = await getPublicLearningPath(pub, path.slug);
    expect(detail.slug).toBe('fullstack-journey');
    const items = detail.sections[0]!.items;
    const quiz = items.find((i) => i.id === 'kq-1')!;
    expect(quiz.resource.questions).toHaveLength(1);
    expect(quiz.resource.questions![0]).not.toHaveProperty(
      'correctOptionIds',
    );
    expect(quiz.resource.questions![0]).not.toHaveProperty('acceptedAnswers');
    const docs = items.find((i) => i.id === 'doc-1')!;
    expect(docs.resource.href).toBe(
      '/projects/demo-project/docs/quickstart',
    );
    expect(docs.available).toBe(true);
    const tour = items.find((i) => i.id === 'tour-1')!;
    expect(tour.resource.href).toBe(
      '/projects/demo-project/tours/guided-tour',
    );
    const playground = items.find((i) => i.id === 'pg-1')!;
    expect(playground.resource.href).toBe(
      '/projects/demo-project/playgrounds/sandbox',
    );
  });

  it('marks deleted resources unavailable instead of failing', async () => {
    const { public: pub, admin, paths } = harness();
    const path = await createLearningPath(
      admin,
      buildWrite({
        sections: [
          buildSection({
            items: [
              buildItem({
                id: 'gone-1',
                type: 'guided-tour',
                resource: {
                  type: 'guided-tour',
                  projectSlug: 'demo-project',
                  tourSlug: 'deleted-tour',
                },
              }),
            ],
          }),
        ],
      }),
    );
    // Force-publish past validation by mutating status directly.
    paths.store.get(path.id)!.status = 'published';
    paths.store.get(path.id)!.publishedAt = now;
    const detail = await getPublicLearningPath(pub, path.slug);
    const item = detail.sections[0]!.items[0]!;
    expect(item.available).toBe(false);
    expect(item.unavailableReason).toMatch(/unavailable/);
    expect(item.resource.href).toBeNull();
  });

  it('serves unlisted paths by slug but excludes them from listings', async () => {
    const { admin, public: pub, paths } = harness();
    const path = await createLearningPath(
      admin,
      buildWrite({ visibility: 'unlisted' }),
    );
    paths.store.get(path.id)!.status = 'published';
    paths.store.get(path.id)!.publishedAt = now;
    const list = await listPublicLearningPaths(pub, {
      sort: 'featured',
      page: 1,
      limit: 24,
    });
    expect(list.items).toHaveLength(0);
    const detail = await getPublicLearningPath(pub, path.slug);
    expect(detail.visibility).toBe('unlisted');
  });

  it('hides private and draft paths from public access', async () => {
    const { admin, public: pub } = harness();
    const privatePath = await createLearningPath(
      admin,
      buildWrite({ slug: 'private-path', visibility: 'private' }),
    );
    const draftPath = await createLearningPath(
      admin,
      buildWrite({ slug: 'draft-path' }),
    );
    await publishLearningPath(admin, privatePath.id);
    await expectAppError(
      getPublicLearningPath(pub, 'private-path'),
      'LEARNING_PATH_NOT_FOUND',
    );
    await expectAppError(
      getPublicLearningPath(pub, 'draft-path'),
      'LEARNING_PATH_NOT_FOUND',
    );
    void draftPath;
  });

  it('fetches a single item by id', async () => {
    const { public: pub, admin } = harness();
    const path = await createLearningPath(admin, buildWrite());
    await publishLearningPath(admin, path.id);
    const result = await getPublicLearningPathItem(pub, path.slug, 'item-1');
    expect(result.pathSlug).toBe(path.slug);
    expect(result.item.id).toBe('item-1');
    await expectAppError(
      getPublicLearningPathItem(pub, path.slug, 'missing'),
      'LEARNING_ITEM_NOT_FOUND',
    );
  });
});

describe('learning assessment submission', () => {
  async function quizHarness() {
    const h = harness();
    const path = await createLearningPath(
      h.admin,
      buildWrite({
        sections: [
          buildSection({
            items: [
              buildItem({
                id: 'quiz-1',
                type: 'knowledge-check',
                resource: {
                  type: 'knowledge-check',
                  passScorePercent: 60,
                  questions: [
                    {
                      id: 'q-single',
                      prompt: 'Pick the correct answer',
                      kind: 'single-choice',
                      options: [
                        { id: 'a', label: 'Wrong' },
                        { id: 'b', label: 'Right' },
                      ],
                      correctOptionIds: ['b'],
                      acceptedAnswers: [],
                      points: 2,
                    },
                    {
                      id: 'q-multi',
                      prompt: 'Pick all that apply',
                      kind: 'multiple-choice',
                      options: [
                        { id: 'x', label: 'X' },
                        { id: 'y', label: 'Y' },
                        { id: 'z', label: 'Z' },
                      ],
                      correctOptionIds: ['x', 'y'],
                      acceptedAnswers: [],
                      points: 3,
                    },
                    {
                      id: 'q-text',
                      prompt: 'Type the capital of France',
                      kind: 'short-text',
                      options: [],
                      correctOptionIds: [],
                      acceptedAnswers: ['paris', 'Paris'],
                      points: 1,
                    },
                  ],
                },
              }),
            ],
          }),
        ],
      }),
    );
    await publishLearningPath(h.admin, path.id);
    return { ...h, path };
  }

  it('scores a fully correct submission and passes', async () => {
    const { public: pub, path } = await quizHarness();
    const result = await submitLearningAssessment(pub, path.slug, 'quiz-1', [
      { questionId: 'q-single', selectedOptionIds: ['b'] },
      { questionId: 'q-multi', selectedOptionIds: ['x', 'y'] },
      { questionId: 'q-text', text: '  Paris  ' },
    ]);
    expect(result.score).toBe(6);
    expect(result.totalPoints).toBe(6);
    expect(result.percent).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.results).toHaveLength(3);
    expect(result.results[0]!.correctOptionIds).toEqual(['b']);
    expect(result.results[2]!.correctOptionIds).toBeNull();
  });

  it('fails below the pass threshold and reveals correct answers only after submit', async () => {
    const { public: pub, path } = await quizHarness();
    const result = await submitLearningAssessment(pub, path.slug, 'quiz-1', [
      { questionId: 'q-single', selectedOptionIds: ['a'] },
      { questionId: 'q-multi', selectedOptionIds: ['z'] },
      { questionId: 'q-text', text: 'London' },
    ]);
    expect(result.score).toBe(0);
    expect(result.percent).toBe(0);
    expect(result.passed).toBe(false);
    expect(result.results.every((r) => !r.correct)).toBe(true);
  });

  it('rejects submissions for non-assessment items', async () => {
    const { public: pub, path } = await quizHarness();
    await expectAppError(
      submitLearningAssessment(pub, path.slug, 'item-1', []),
      'LEARNING_ITEM_NOT_FOUND',
    );
    void path;
  });

  it('treats missing answers as incorrect', async () => {
    const { public: pub, path } = await quizHarness();
    const result = await submitLearningAssessment(pub, path.slug, 'quiz-1', [
      { questionId: 'q-single', selectedOptionIds: ['b'] },
    ]);
    expect(result.score).toBe(2);
    expect(result.percent).toBe(33);
    expect(result.passed).toBe(false);
  });
});
