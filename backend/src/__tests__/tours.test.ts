import type { Project } from '../entities/project.entity.js';
import type { ProjectDocumentation } from '../entities/documentation.entity.js';
import type { ProjectStory } from '../entities/story.entity.js';
import type { ArchitectureProfile } from '../entities/architecture.entity.js';
import type {
  ProjectTour,
  ProjectTourWrite,
  TourStep,
} from '../entities/tour.entity.js';
import type { ProjectRepository, ProjectWrite } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import { AppError } from '../utils/app-error.js';
import {
  createProjectTour,
  deleteProjectTour,
  getProjectTour,
  listProjectTours,
  publishProjectTour,
  reorderProjectTours,
  setProjectTourStatus,
  unpublishProjectTour,
  updateProjectTour,
} from '../usecases/tour-admin.usecase.js';
import {
  getPublicProjectTour,
  listPublicProjectTours,
} from '../usecases/public-tour.usecase.js';
import {
  collectTourReferenceIssues,
  validateTourTarget,
} from '../usecases/tour-targets.usecase.js';
import { tourWriteSchema, tourPatchSchema } from '../validators/tour.validator.js';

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
  blocks: [
    { id: 'blk-1', type: 'text', text: 'Once upon a time.' },
    { id: 'blk-2', type: 'callout', text: 'Note this.', tone: 'info' },
  ],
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
            { id: 'db2', type: 'code', code: 'npm i -g demo', language: 'bash' },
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
    endpoints: [
      {
        id: 'ep-1',
        group: 'Widgets',
        name: 'List widgets',
        method: 'GET',
        path: '/widgets',
        authenticationRequired: false,
        deprecated: false,
        tags: [],
        parameters: [],
        responses: [{ status: 200 }],
        executable: true,
      },
    ],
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
      edges: [
        {
          id: 'e1',
          source: 'node-api',
          target: 'node-api',
          type: 'calls',
          direction: 'forward',
        },
      ],
      flows: [
        {
          id: 'flow-1',
          title: 'Request lifecycle',
          steps: [{ nodeId: 'node-api', explanation: 'Handles request.' }],
        },
      ],
    },
  ],
};

function buildStep(overrides: Partial<TourStep> = {}): TourStep {
  return {
    id: 'step-1',
    title: 'Step one',
    order: 0,
    content: [{ id: 'c1', type: 'text', text: 'Hello.' }],
    target: { type: 'project-overview' },
    completionMode: 'manual',
    optional: false,
    visibility: 'public',
    ...overrides,
  };
}

function buildTourWrite(overrides: Partial<ProjectTourWrite> = {}): ProjectTourWrite {
  return {
    slug: 'guided-tour',
    title: 'Guided Tour',
    difficulty: 'beginner',
    audience: 'general',
    visibility: 'public',
    featured: false,
    order: 0,
    steps: [buildStep()],
    ...overrides,
  };
}

function createProjectRepo(project: Project): ProjectRepository {
  return {
    async listPublished() {
      return { items: [], nextCursor: null };
    },
    async findPublishedBySlug(slug: string) {
      return project.publication === 'published' && project.visibility === 'public' && project.slug === slug
        ? project
        : null;
    },
    async findBySlug(slug: string) {
      return project.slug === slug ? project : null;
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
      return [];
    },
    async findPublishedBySlugs() {
      return [];
    },
    async listAll() {
      return [project];
    },
    async listMediaReferences() {
      return [];
    },
    async countAll() {
      return 1;
    },
    async save(input: ProjectWrite) {
      return { ...project, ...input, id: project.id } as Project;
    },
    async setPublication() {
      return project;
    },
    async setVisibility() {
      return project;
    },
    async deleteBySlug() {
      return true;
    },
  };
}

function createTourRepo(): TourRepository & { store: Map<string, ProjectTour> } {
  const store = new Map<string, ProjectTour>();
  let counter = 0;
  return {
    store,
    async listForProject(projectId) {
      return [...store.values()]
        .filter((tour) => tour.projectId === projectId)
        .sort((a, b) => a.order - b.order);
    },
    async listByProjectSlug(projectSlug) {
      return [...store.values()].filter((tour) => tour.projectSlug === projectSlug);
    },
    async findById(tourId) {
      return store.get(tourId) ?? null;
    },
    async findBySlug(projectId, slug) {
      return (
        [...store.values()].find(
          (tour) => tour.projectId === projectId && tour.slug === slug,
        ) ?? null
      );
    },
    async create(projectId, projectSlug, write) {
      counter += 1;
      const tour: ProjectTour = {
        id: `tour-${counter}`,
        projectId,
        projectSlug,
        ...write,
        status: 'draft',
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      store.set(tour.id, tour);
      return tour;
    },
    async update(tourId, patch) {
      const existing = store.get(tourId);
      if (!existing) return null;
      const updated = { ...existing, ...patch, updatedAt: now };
      store.set(tourId, updated);
      return updated;
    },
    async setStatus(tourId, status, publishedAt) {
      const existing = store.get(tourId);
      if (!existing) return null;
      const updated = {
        ...existing,
        status,
        publishedAt: publishedAt === undefined ? existing.publishedAt : publishedAt,
        updatedAt: now,
      };
      store.set(tourId, updated);
      return updated;
    },
    async delete(tourId) {
      return store.delete(tourId);
    },
    async deleteByProject(projectId) {
      for (const [id, tour] of store) {
        if (tour.projectId === projectId) store.delete(id);
      }
    },
    async listPublicForProject(projectId, options = {}) {
      return [...store.values()].filter(
        (tour) =>
          tour.projectId === projectId &&
          tour.status === 'published' &&
          (options.includeUnlisted
            ? tour.visibility === 'public' || tour.visibility === 'unlisted'
            : tour.visibility === 'public'),
      );
    },
  };
}

function depsFor(project: Project) {
  const projects = createProjectRepo(project);
  const tours = createTourRepo();
  return {
    projects,
    tours,
    admin: { projects, tours },
    public: { projects, tours },
  };
}

describe('tour validator', () => {
  it('accepts a fully populated tour write', () => {
    const result = tourWriteSchema.safeParse(buildTourWrite());
    expect(result.success).toBe(true);
  });

  it('rejects duplicate step ids', () => {
    const write = buildTourWrite({
      steps: [buildStep({ id: 'dup' }), buildStep({ id: 'dup', order: 1 })],
    });
    expect(tourWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects duplicate step order values', () => {
    const write = buildTourWrite({
      steps: [buildStep({ id: 'a' }), buildStep({ id: 'b' })],
    });
    expect(tourWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects non-http external links', () => {
    const write = buildTourWrite({
      steps: [
        buildStep({
          target: { type: 'external-link', url: 'javascript:alert(1)' },
        }),
      ],
    });
    expect(tourWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects unknown target types', () => {
    const write = buildTourWrite({
      steps: [
        buildStep({
          // @ts-expect-error intentionally invalid target
          target: { type: 'nonsense' },
        }),
      ],
    });
    expect(tourWriteSchema.safeParse(write).success).toBe(false);
  });

  it('patch schema allows partial updates but still validates steps', () => {
    expect(tourPatchSchema.safeParse({ title: 'New title' }).success).toBe(true);
    expect(
      tourPatchSchema.safeParse({
        steps: [buildStep({ id: 'x' }), buildStep({ id: 'x', order: 1 })],
      }).success,
    ).toBe(false);
  });
});

describe('tour target validation', () => {
  const project = buildProject({
    story,
    documentation,
    architecture,
  });

  it('validates each supported target type', () => {
    expect(validateTourTarget(project, { type: 'project-overview' })).toBeNull();
    expect(
      validateTourTarget(project, { type: 'story-section', section: 'journey' }),
    ).toBeNull();
    expect(
      validateTourTarget(project, { type: 'story-block', blockId: 'blk-1' }),
    ).toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'documentation-page',
        pageSlug: 'quickstart',
      }),
    ).toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'documentation-block',
        pageSlug: 'quickstart',
        blockId: 'db1',
      }),
    ).toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'architecture-diagram',
        diagramSlug: 'system-context',
      }),
    ).toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'architecture-node',
        diagramSlug: 'system-context',
        nodeId: 'node-api',
      }),
    ).toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'architecture-flow',
        diagramSlug: 'system-context',
        flowId: 'flow-1',
      }),
    ).toBeNull();
    expect(
      validateTourTarget(project, { type: 'api-endpoint', endpointId: 'ep-1' }),
    ).toBeNull();
    expect(validateTourTarget(project, { type: 'monitoring-status' })).toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'external-link',
        url: 'https://example.com',
      }),
    ).toBeNull();
    expect(validateTourTarget(project, { type: 'custom-content' })).toBeNull();
  });

  it('rejects dangling and private references', () => {
    expect(
      validateTourTarget(project, { type: 'story-block', blockId: 'missing' }),
    ).not.toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'documentation-page',
        pageSlug: 'secret',
      }),
    ).not.toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'documentation-block',
        pageSlug: 'quickstart',
        blockId: 'missing',
      }),
    ).not.toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'architecture-node',
        diagramSlug: 'system-context',
        nodeId: 'missing',
      }),
    ).not.toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'api-endpoint',
        endpointId: 'missing',
      }),
    ).not.toBeNull();
    expect(
      validateTourTarget(project, {
        type: 'story-section',
        section: 'metrics',
      }),
    ).not.toBeNull();
  });

  it('collects issues per step', () => {
    const issues = collectTourReferenceIssues(project, [
      buildStep({ id: 'ok', target: { type: 'project-overview' } }),
      buildStep({
        id: 'bad',
        title: 'Bad step',
        target: { type: 'api-endpoint', endpointId: 'nope' },
      }),
    ]);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ stepId: 'bad', stepTitle: 'Bad step' });
  });
});

describe('admin tour usecases', () => {
  const project = buildProject({ story, documentation, architecture });

  it('creates a draft tour and lists it', async () => {
    const { admin } = depsFor(project);
    const tour = await createProjectTour(admin, project.slug, buildTourWrite());
    expect(tour.status).toBe('draft');
    expect(tour.projectId).toBe(project.id);
    const { tours } = await listProjectTours(admin, project.slug);
    expect(tours).toHaveLength(1);
  });

  it('rejects duplicate tour slugs per project', async () => {
    const { admin } = depsFor(project);
    await createProjectTour(admin, project.slug, buildTourWrite());
    await expect(
      createProjectTour(admin, project.slug, buildTourWrite()),
    ).rejects.toMatchObject({ code: 'TOUR_SLUG_CONFLICT' });
  });

  it('updates a tour and reports reference issues', async () => {
    const { admin } = depsFor(project);
    const tour = await createProjectTour(
      admin,
      project.slug,
      buildTourWrite({
        steps: [
          buildStep({
            target: { type: 'api-endpoint', endpointId: 'missing' },
          }),
        ],
      }),
    );
    const detail = await getProjectTour(admin, project.slug, tour.id);
    expect(detail.issues).toHaveLength(1);
    const updated = await updateProjectTour(admin, project.slug, tour.id, {
      title: 'Renamed',
    });
    expect(updated.tour.title).toBe('Renamed');
  });

  it('blocks publishing with unresolved references but allows drafts', async () => {
    const { admin } = depsFor(project);
    const tour = await createProjectTour(
      admin,
      project.slug,
      buildTourWrite({
        steps: [
          buildStep({
            target: { type: 'story-block', blockId: 'missing' },
          }),
        ],
      }),
    );
    await expect(
      publishProjectTour(admin, project.slug, tour.id),
    ).rejects.toMatchObject({ code: 'TOUR_NOT_PUBLISHABLE' });
    // Fix the reference, then publish succeeds.
    await updateProjectTour(admin, project.slug, tour.id, {
      steps: [
        buildStep({
          target: { type: 'story-block', blockId: 'blk-1' },
        }),
      ],
    });
    const published = await publishProjectTour(admin, project.slug, tour.id);
    expect(published.status).toBe('published');
    expect(published.publishedAt).not.toBeNull();
  });

  it('requires at least one visible step to publish', async () => {
    const { admin } = depsFor(project);
    const tour = await createProjectTour(
      admin,
      project.slug,
      buildTourWrite({
        steps: [buildStep({ visibility: 'private' })],
      }),
    );
    await expect(
      publishProjectTour(admin, project.slug, tour.id),
    ).rejects.toMatchObject({ code: 'TOUR_NOT_PUBLISHABLE' });
  });

  it('supports unpublish and archive transitions', async () => {
    const { admin } = depsFor(project);
    const tour = await createProjectTour(admin, project.slug, buildTourWrite());
    await publishProjectTour(admin, project.slug, tour.id);
    const draft = await unpublishProjectTour(admin, project.slug, tour.id);
    expect(draft.status).toBe('draft');
    const archived = await setProjectTourStatus(
      admin,
      project.slug,
      tour.id,
      'archived',
    );
    expect(archived.status).toBe('archived');
  });

  it('reorders tours and deletes them', async () => {
    const { admin } = depsFor(project);
    const a = await createProjectTour(
      admin,
      project.slug,
      buildTourWrite({ slug: 'tour-a', order: 0 }),
    );
    const b = await createProjectTour(
      admin,
      project.slug,
      buildTourWrite({ slug: 'tour-b', order: 1 }),
    );
    const reordered = await reorderProjectTours(admin, project.slug, [b.id, a.id]);
    expect(reordered[0]!.id).toBe(b.id);
    expect(reordered[1]!.id).toBe(a.id);
    await deleteProjectTour(admin, project.slug, a.id);
    const { tours } = await listProjectTours(admin, project.slug);
    expect(tours).toHaveLength(1);
    expect(tours[0]!.id).toBe(b.id);
  });

  it('returns 404 for tours belonging to another project', async () => {
    const { admin } = depsFor(project);
    const tour = await createProjectTour(admin, project.slug, buildTourWrite());
    const other = buildProject({ id: 'proj-2', slug: 'other-project' });
    const otherDeps = { projects: createProjectRepo(other), tours: admin.tours };
    await expect(
      getProjectTour(otherDeps, other.slug, tour.id),
    ).rejects.toBeInstanceOf(AppError);
  });
});

describe('public tour usecases', () => {
  const project = buildProject({ story, documentation, architecture });

  async function publishedTour(
    overrides: Partial<ProjectTourWrite> = {},
  ): Promise<{ deps: ReturnType<typeof depsFor>; tour: ProjectTour }> {
    const deps = depsFor(project);
    const tour = await createProjectTour(deps.admin, project.slug, buildTourWrite(overrides));
    await publishProjectTour(deps.admin, project.slug, tour.id);
    const stored = deps.tours.store.get(tour.id)!;
    return { deps, tour: stored };
  }

  it('lists only published public tours', async () => {
    const deps = depsFor(project);
    await createProjectTour(deps.admin, project.slug, buildTourWrite({ slug: 'draft-one' }));
    const pub = await createProjectTour(
      deps.admin,
      project.slug,
      buildTourWrite({ slug: 'public-one' }),
    );
    await publishProjectTour(deps.admin, project.slug, pub.id);
    const unlisted = await createProjectTour(
      deps.admin,
      project.slug,
      buildTourWrite({ slug: 'unlisted-one', visibility: 'unlisted' }),
    );
    await publishProjectTour(deps.admin, project.slug, unlisted.id);
    const priv = await createProjectTour(
      deps.admin,
      project.slug,
      buildTourWrite({ slug: 'private-one', visibility: 'private' }),
    );
    await publishProjectTour(deps.admin, project.slug, priv.id);

    const list = await listPublicProjectTours(deps.public, project.slug);
    expect(list.tours.map((t) => t.slug)).toEqual(['public-one']);
    expect(list.tours[0]!.stepCount).toBe(1);
  });

  it('serves published public tour detail with previews', async () => {
    const { deps } = await publishedTour({
      steps: [
        buildStep({
          id: 's1',
          order: 0,
          target: { type: 'documentation-page', pageSlug: 'quickstart' },
        }),
        buildStep({
          id: 's2',
          order: 1,
          target: { type: 'api-endpoint', endpointId: 'ep-1' },
        }),
        buildStep({
          id: 's3',
          order: 2,
          target: { type: 'architecture-node', diagramSlug: 'system-context', nodeId: 'node-api' },
        }),
      ],
    });
    const detail = await getPublicProjectTour(deps.public, project.slug, 'guided-tour');
    expect(detail.steps).toHaveLength(3);
    expect(detail.steps[0]!.preview).toMatchObject({
      kind: 'documentation-page',
      pageSlug: 'quickstart',
      pageTitle: 'Quickstart',
    });
    expect(detail.steps[1]!.preview).toMatchObject({
      kind: 'api-endpoint',
      method: 'GET',
      path: '/widgets',
    });
    expect(detail.steps[2]!.preview).toMatchObject({
      kind: 'architecture-node',
      nodeId: 'node-api',
      technology: 'Node.js',
    });
    expect(detail.visibility).toBe('public');
  });

  it('marks deleted references unavailable instead of failing', async () => {
    const deps = depsFor(project);
    const tour = await createProjectTour(
      deps.admin,
      project.slug,
      buildTourWrite({
        steps: [
          buildStep({
            target: { type: 'documentation-page', pageSlug: 'quickstart' },
          }),
        ],
      }),
    );
    await publishProjectTour(deps.admin, project.slug, tour.id);
    // Simulate the referenced page being removed after publish.
    const broken = { ...project, documentation: null };
    const brokenDeps = {
      projects: createProjectRepo(broken),
      tours: deps.tours,
    };
    const detail = await getPublicProjectTour(
      brokenDeps,
      project.slug,
      'guided-tour',
    );
    expect(detail.steps[0]!.available).toBe(false);
    expect(detail.steps[0]!.unavailableReason).toBeTruthy();
    expect(detail.steps[0]!.preview).toBeNull();
  });

  it('hides private steps and serves unlisted tours by direct link', async () => {
    const deps = depsFor(project);
    const tour = await createProjectTour(
      deps.admin,
      project.slug,
      buildTourWrite({
        slug: 'unlisted-tour',
        visibility: 'unlisted',
        steps: [
          buildStep({ id: 'pub', order: 0 }),
          buildStep({ id: 'priv', order: 1, visibility: 'private' }),
        ],
      }),
    );
    await publishProjectTour(deps.admin, project.slug, tour.id);
    const detail = await getPublicProjectTour(
      deps.public,
      project.slug,
      'unlisted-tour',
    );
    expect(detail.visibility).toBe('unlisted');
    expect(detail.steps.map((s) => s.id)).toEqual(['pub']);
    // Unlisted tours do not appear in the public list.
    const list = await listPublicProjectTours(deps.public, project.slug);
    expect(list.tours).toHaveLength(0);
  });

  it('404s drafts, archived and unknown tours publicly', async () => {
    const deps = depsFor(project);
    const draft = await createProjectTour(deps.admin, project.slug, buildTourWrite());
    await expect(
      getPublicProjectTour(deps.public, project.slug, draft.slug),
    ).rejects.toMatchObject({ code: 'TOUR_NOT_FOUND' });
    await publishProjectTour(deps.admin, project.slug, draft.id);
    await setProjectTourStatus(deps.admin, project.slug, draft.id, 'archived');
    await expect(
      getPublicProjectTour(deps.public, project.slug, draft.slug),
    ).rejects.toMatchObject({ code: 'TOUR_NOT_FOUND' });
  });
});
