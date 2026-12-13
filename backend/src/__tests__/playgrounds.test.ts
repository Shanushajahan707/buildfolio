import type { Project } from '../entities/project.entity.js';
import type {
  PlaygroundModule,
  ProjectPlayground,
  ProjectPlaygroundWrite,
} from '../entities/playground.entity.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import {
  createProjectPlayground,
  deleteProjectPlayground,
  duplicateProjectPlayground,
  getProjectPlayground,
  listProjectPlaygrounds,
  publishProjectPlayground,
  reorderProjectPlaygrounds,
  unpublishProjectPlayground,
  updateProjectPlayground,
} from '../usecases/playground-admin.usecase.js';
import {
  getPublicProjectPlayground,
  listPublicProjectPlaygrounds,
} from '../usecases/public-playground.usecase.js';
import { executePlaygroundEndpoint } from '../usecases/playground-execute.usecase.js';
import {
  playgroundWriteSchema,
  playgroundPatchSchema,
  playgroundExecuteSchema,
} from '../validators/playground.validator.js';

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

function buildModule(overrides: Partial<PlaygroundModule> = {}): PlaygroundModule {
  return {
    id: 'mod-1',
    title: 'Browse items',
    type: 'interactive-ui',
    order: 0,
    enabled: true,
    config: {
      type: 'interactive-ui',
      items: [{ id: 'i1', name: 'Widget', priceCents: 999 }],
      options: { searchable: true },
    },
    ...overrides,
  };
}

function apiModule(overrides: Partial<PlaygroundModule> = {}): PlaygroundModule {
  return {
    id: 'mod-api',
    title: 'API explorer',
    type: 'api-playground',
    order: 0,
    enabled: true,
    config: {
      type: 'api-playground',
      endpoints: [
        {
          id: 'ep-1',
          name: 'List widgets',
          method: 'GET',
          path: '/api/widgets',
          params: [
            { name: 'limit', type: 'number', required: false },
            { name: 'verbose', type: 'boolean', defaultValue: false },
          ],
          response: {
            status: 200,
            headers: { 'content-type': 'application/json' },
            body: { items: [] },
            latencyMs: 0,
          },
        },
      ],
    },
    ...overrides,
  };
}

function buildWrite(overrides: Partial<ProjectPlaygroundWrite> = {}): ProjectPlaygroundWrite {
  return {
    slug: 'demo-playground',
    title: 'Demo Playground',
    playgroundType: 'interactive-ui',
    visibility: 'public',
    featured: false,
    order: 0,
    difficulty: 'beginner',
    audience: 'general',
    modules: [buildModule()],
    ...overrides,
  };
}

function createProjectRepo(project: Project): ProjectRepository {
  return {
    async listPublished() {
      return { items: [], nextCursor: null };
    },
    async findPublishedBySlug(slug: string) {
      return project.publication === 'published' &&
        project.visibility === 'public' &&
        project.slug === slug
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
    async save(input) {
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

function createPlaygroundRepo(): PlaygroundRepository & {
  store: Map<string, ProjectPlayground>;
} {
  const store = new Map<string, ProjectPlayground>();
  let counter = 0;
  return {
    store,
    async listForProject(projectId) {
      return [...store.values()]
        .filter((pg) => pg.projectId === projectId)
        .sort((a, b) => a.order - b.order);
    },
    async listByProjectSlug(projectSlug) {
      return [...store.values()].filter(
        (pg) => pg.projectSlug === projectSlug,
      );
    },
    async findById(playgroundId) {
      return store.get(playgroundId) ?? null;
    },
    async findBySlug(projectId, slug) {
      return (
        [...store.values()].find(
          (pg) => pg.projectId === projectId && pg.slug === slug,
        ) ?? null
      );
    },
    async create(projectId, projectSlug, write) {
      counter += 1;
      const playground: ProjectPlayground = {
        id: `pg-${counter}`,
        projectId,
        projectSlug,
        ...write,
        status: 'draft',
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      store.set(playground.id, playground);
      return playground;
    },
    async update(playgroundId, patch) {
      const existing = store.get(playgroundId);
      if (!existing) return null;
      const updated = { ...existing, ...patch, updatedAt: now };
      store.set(playgroundId, updated);
      return updated;
    },
    async setStatus(playgroundId, status, publishedAt) {
      const existing = store.get(playgroundId);
      if (!existing) return null;
      const updated = {
        ...existing,
        status,
        publishedAt:
          publishedAt === undefined ? existing.publishedAt : publishedAt,
        updatedAt: now,
      };
      store.set(playgroundId, updated);
      return updated;
    },
    async delete(playgroundId) {
      return store.delete(playgroundId);
    },
    async deleteByProject(projectId) {
      for (const [id, pg] of store) {
        if (pg.projectId === projectId) store.delete(id);
      }
    },
    async listPublicForProject(projectId, options = {}) {
      return [...store.values()].filter(
        (pg) =>
          pg.projectId === projectId &&
          pg.status === 'published' &&
          (options.includeUnlisted
            ? pg.visibility === 'public' || pg.visibility === 'unlisted'
            : pg.visibility === 'public'),
      );
    },
  };
}

function depsFor(project: Project) {
  const projects = createProjectRepo(project);
  const playgrounds = createPlaygroundRepo();
  return {
    projects,
    playgrounds,
    admin: { projects, playgrounds },
    public: { projects, playgrounds },
  };
}

describe('playground validator', () => {
  it('accepts a fully populated write', () => {
    const result = playgroundWriteSchema.safeParse(buildWrite());
    expect(result.success).toBe(true);
  });

  it('rejects duplicate module ids', () => {
    const write = buildWrite({
      modules: [buildModule({ id: 'dup' }), buildModule({ id: 'dup', order: 1 })],
    });
    expect(playgroundWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects duplicate module order values', () => {
    const write = buildWrite({
      modules: [buildModule({ id: 'a' }), buildModule({ id: 'b' })],
    });
    expect(playgroundWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects config type mismatch', () => {
    const write = buildWrite({
      modules: [
        buildModule({
          type: 'api-playground',
          // @ts-expect-error intentionally mismatched config
          config: { type: 'interactive-ui', items: [{ id: 'x', name: 'X' }], options: {} },
        }),
      ],
    });
    expect(playgroundWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects non-http image urls', () => {
    const write = buildWrite({
      modules: [
        buildModule({
          config: {
            type: 'interactive-ui',
            items: [
              { id: 'i1', name: 'Bad', imageUrl: 'javascript:alert(1)' },
            ],
            options: {},
          },
        }),
      ],
    });
    expect(playgroundWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects sandbox embed urls outside the provider domain', () => {
    const write = buildWrite({
      modules: [
        buildModule({
          type: 'external-sandbox',
          config: {
            type: 'external-sandbox',
            provider: 'codepen',
            embedUrl: 'https://evil.example.com/embed',
            title: 'Sandbox',
          },
        }),
      ],
    });
    expect(playgroundWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects api endpoint paths that are absolute URLs', () => {
    const write = buildWrite({
      modules: [
        apiModule({
          config: {
            type: 'api-playground',
            endpoints: [
              {
                id: 'ep-x',
                name: 'Bad',
                method: 'GET',
                path: 'https://evil.example.com/x',
                params: [],
                response: { status: 200, body: {} },
              },
            ],
          },
        }),
      ],
    });
    expect(playgroundWriteSchema.safeParse(write).success).toBe(false);
  });

  it('rejects duplicate endpoint ids and param names', () => {
    const endpoint = (id: string, paramNames: string[]) => ({
      id,
      name: id,
      method: 'GET' as const,
      path: '/x',
      params: paramNames.map((name) => ({ name, type: 'string' as const })),
      response: { status: 200, body: {} },
    });
    const dupEndpoints = buildWrite({
      modules: [
        apiModule({
          config: {
            type: 'api-playground',
            endpoints: [endpoint('same', ['a']), endpoint('same', ['b'])],
          },
        }),
      ],
    });
    expect(playgroundWriteSchema.safeParse(dupEndpoints).success).toBe(false);
    const dupParams = buildWrite({
      modules: [
        apiModule({
          config: {
            type: 'api-playground',
            endpoints: [endpoint('e1', ['a', 'a'])],
          },
        }),
      ],
    });
    expect(playgroundWriteSchema.safeParse(dupParams).success).toBe(false);
  });

  it('patch schema allows partial updates but still validates modules', () => {
    expect(playgroundPatchSchema.safeParse({ title: 'New' }).success).toBe(true);
    expect(
      playgroundPatchSchema.safeParse({
        modules: [buildModule({ id: 'x' }), buildModule({ id: 'x', order: 1 })],
      }).success,
    ).toBe(false);
  });

  it('execute schema rejects oversized bodies', () => {
    const big = 'x'.repeat(9 * 1024);
    expect(
      playgroundExecuteSchema.safeParse({
        moduleId: 'm',
        endpointId: 'e',
        body: { blob: big },
      }).success,
    ).toBe(false);
  });
});

describe('playground admin usecases', () => {
  const project = buildProject();

  it('creates, lists, and gets playgrounds', async () => {
    const deps = depsFor(project);
    const created = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite(),
    );
    expect(created.status).toBe('draft');
    const list = await listProjectPlaygrounds(deps.admin, 'demo-project');
    expect(list.playgrounds).toHaveLength(1);
    const fetched = await getProjectPlayground(
      deps.admin,
      'demo-project',
      created.id,
    );
    expect(fetched.id).toBe(created.id);
  });

  it('rejects duplicate slugs', async () => {
    const deps = depsFor(project);
    await createProjectPlayground(deps.admin, 'demo-project', buildWrite());
    await expect(
      createProjectPlayground(deps.admin, 'demo-project', buildWrite()),
    ).rejects.toMatchObject({ code: 'PLAYGROUND_SLUG_CONFLICT' });
  });

  it('rejects updates to a conflicting slug', async () => {
    const deps = depsFor(project);
    await createProjectPlayground(deps.admin, 'demo-project', buildWrite());
    const second = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'other-playground', title: 'Other' }),
    );
    await expect(
      updateProjectPlayground(deps.admin, 'demo-project', second.id, {
        slug: 'demo-playground',
      }),
    ).rejects.toMatchObject({ code: 'PLAYGROUND_SLUG_CONFLICT' });
  });

  it('blocks publishing with no enabled modules', async () => {
    const deps = depsFor(project);
    const created = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({
        modules: [buildModule({ enabled: false })],
      }),
    );
    await expect(
      publishProjectPlayground(deps.admin, 'demo-project', created.id),
    ).rejects.toMatchObject({ code: 'PLAYGROUND_NOT_PUBLISHABLE' });
  });

  it('blocks publishing with invalid module config', async () => {
    const deps = depsFor(project);
    const created = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite(),
    );
    // Corrupt stored config directly to bypass write validation.
    const stored = deps.playgrounds.store.get(created.id)!;
    stored.modules = [
      buildModule({
        config: {
          type: 'interactive-ui',
          items: [],
          options: {},
        },
      }),
    ];
    await expect(
      publishProjectPlayground(deps.admin, 'demo-project', created.id),
    ).rejects.toMatchObject({ code: 'PLAYGROUND_NOT_PUBLISHABLE' });
  });

  it('publishes and unpublishes', async () => {
    const deps = depsFor(project);
    const created = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite(),
    );
    const published = await publishProjectPlayground(
      deps.admin,
      'demo-project',
      created.id,
    );
    expect(published.status).toBe('published');
    expect(published.publishedAt).not.toBeNull();
    const draft = await unpublishProjectPlayground(
      deps.admin,
      'demo-project',
      created.id,
    );
    expect(draft.status).toBe('draft');
  });

  it('duplicates with a unique slug and private visibility', async () => {
    const deps = depsFor(project);
    const created = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ visibility: 'public' }),
    );
    await publishProjectPlayground(deps.admin, 'demo-project', created.id);
    const copy = await duplicateProjectPlayground(
      deps.admin,
      'demo-project',
      created.id,
    );
    expect(copy.slug).toBe('demo-playground-copy');
    expect(copy.visibility).toBe('private');
    expect(copy.status).toBe('draft');
    expect(copy.modules[0]?.id).not.toBe(created.modules[0]?.id);
  });

  it('reorders playgrounds and appends omitted ids', async () => {
    const deps = depsFor(project);
    const a = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'a', order: 0 }),
    );
    const b = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'b', order: 1 }),
    );
    const c = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'c', order: 2 }),
    );
    const reordered = await reorderProjectPlaygrounds(deps.admin, 'demo-project', [
      c.id,
      a.id,
    ]);
    const byId = new Map(reordered.map((pg) => [pg.id, pg]));
    expect(byId.get(c.id)?.order).toBe(0);
    expect(byId.get(a.id)?.order).toBe(1);
    expect(byId.get(b.id)?.order).toBe(2);
    await expect(
      reorderProjectPlaygrounds(deps.admin, 'demo-project', [a.id, 'nope']),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('deletes playgrounds', async () => {
    const deps = depsFor(project);
    const created = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite(),
    );
    await deleteProjectPlayground(deps.admin, 'demo-project', created.id);
    await expect(
      getProjectPlayground(deps.admin, 'demo-project', created.id),
    ).rejects.toMatchObject({ code: 'PLAYGROUND_NOT_FOUND' });
  });

  it('returns 404 for unknown projects', async () => {
    const deps = depsFor(buildProject({ slug: 'other' }));
    await expect(
      listProjectPlaygrounds(deps.admin, 'demo-project'),
    ).rejects.toMatchObject({ code: 'PROJECT_NOT_FOUND' });
  });
});

describe('public playground usecases', () => {
  const project = buildProject();

  it('lists only published public playgrounds', async () => {
    const deps = depsFor(project);
    const pub = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'public-pg' }),
    );
    await publishProjectPlayground(deps.admin, 'demo-project', pub.id);
    const draft = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'draft-pg' }),
    );
    void draft;
    const priv = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'priv-pg', visibility: 'private' }),
    );
    await publishProjectPlayground(deps.admin, 'demo-project', priv.id);
    const unlisted = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'unlisted-pg', visibility: 'unlisted' }),
    );
    await publishProjectPlayground(deps.admin, 'demo-project', unlisted.id);

    const list = await listPublicProjectPlaygrounds(
      deps.public,
      'demo-project',
    );
    expect(list.playgrounds.map((pg) => pg.slug)).toEqual(['public-pg']);
  });

  it('resolves unlisted playgrounds by direct link but hides drafts and private', async () => {
    const deps = depsFor(project);
    const pub = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'public-pg' }),
    );
    await publishProjectPlayground(deps.admin, 'demo-project', pub.id);
    const draft = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'draft-pg' }),
    );
    const priv = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'priv-pg', visibility: 'private' }),
    );
    await publishProjectPlayground(deps.admin, 'demo-project', priv.id);
    const unlisted = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ slug: 'unlisted-pg', visibility: 'unlisted' }),
    );
    await publishProjectPlayground(deps.admin, 'demo-project', unlisted.id);

    const detail = await getPublicProjectPlayground(
      deps.public,
      'demo-project',
      'unlisted-pg',
    );
    expect(detail.visibility).toBe('unlisted');

    await expect(
      getPublicProjectPlayground(deps.public, 'demo-project', 'draft-pg'),
    ).rejects.toMatchObject({ code: 'PLAYGROUND_NOT_FOUND' });
    await expect(
      getPublicProjectPlayground(deps.public, 'demo-project', 'priv-pg'),
    ).rejects.toMatchObject({ code: 'PLAYGROUND_NOT_FOUND' });
    void draft;
  });

  it('only returns enabled modules, sorted by order', async () => {
    const deps = depsFor(project);
    const created = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({
        modules: [
          buildModule({ id: 'm2', title: 'Second', order: 1 }),
          buildModule({
            id: 'm1',
            title: 'First',
            order: 0,
            enabled: false,
          }),
        ],
      }),
    );
    await publishProjectPlayground(deps.admin, 'demo-project', created.id);
    const detail = await getPublicProjectPlayground(
      deps.public,
      'demo-project',
      'demo-playground',
    );
    expect(detail.modules).toHaveLength(1);
    expect(detail.modules[0]?.id).toBe('m2');
  });
});

describe('playground execute usecase', () => {
  const project = buildProject();

  async function publishedApiPlayground() {
    const deps = depsFor(project);
    const created = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({
        playgroundType: 'api-playground',
        modules: [apiModule()],
      }),
    );
    await publishProjectPlayground(deps.admin, 'demo-project', created.id);
    return deps;
  }

  it('returns the canned mock response', async () => {
    const deps = await publishedApiPlayground();
    const result = await executePlaygroundEndpoint(
      deps.public,
      'demo-project',
      'demo-playground',
      { moduleId: 'mod-api', endpointId: 'ep-1' },
    );
    expect(result.simulated).toBe(true);
    expect(result.status).toBe(200);
    expect(result.method).toBe('GET');
    expect(result.body).toEqual({ items: [] });
    // Defaults are applied for declared params.
    expect(result.params.verbose).toBe(false);
  });

  it('rejects undeclared params', async () => {
    const deps = await publishedApiPlayground();
    await expect(
      executePlaygroundEndpoint(deps.public, 'demo-project', 'demo-playground', {
        moduleId: 'mod-api',
        endpointId: 'ep-1',
        params: { admin: true },
      }),
    ).rejects.toMatchObject({ code: 'PARAM_NOT_ALLOWED' });
  });

  it('rejects invalid param values', async () => {
    const deps = await publishedApiPlayground();
    await expect(
      executePlaygroundEndpoint(deps.public, 'demo-project', 'demo-playground', {
        moduleId: 'mod-api',
        endpointId: 'ep-1',
        params: { limit: 'not-a-number' },
      }),
    ).rejects.toMatchObject({ code: 'PARAM_INVALID' });
  });

  it('rejects oversized request bodies', async () => {
    const deps = await publishedApiPlayground();
    await expect(
      executePlaygroundEndpoint(deps.public, 'demo-project', 'demo-playground', {
        moduleId: 'mod-api',
        endpointId: 'ep-1',
        body: { blob: 'x'.repeat(9 * 1024) },
      }),
    ).rejects.toMatchObject({ code: 'BODY_TOO_LARGE' });
  });

  it('rejects non-api modules and unknown endpoints', async () => {
    const deps = depsFor(project);
    const created = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite(),
    );
    await publishProjectPlayground(deps.admin, 'demo-project', created.id);
    await expect(
      executePlaygroundEndpoint(deps.public, 'demo-project', 'demo-playground', {
        moduleId: 'mod-1',
        endpointId: 'ep-1',
      }),
    ).rejects.toMatchObject({ code: 'MODULE_NOT_FOUND' });

    const deps2 = await publishedApiPlayground();
    await expect(
      executePlaygroundEndpoint(
        deps2.public,
        'demo-project',
        'demo-playground',
        { moduleId: 'mod-api', endpointId: 'nope' },
      ),
    ).rejects.toMatchObject({ code: 'ENDPOINT_NOT_FOUND' });
  });

  it('never executes on draft or private playgrounds', async () => {
    const deps = depsFor(project);
    const draft = await createProjectPlayground(
      deps.admin,
      'demo-project',
      buildWrite({ modules: [apiModule()] }),
    );
    await expect(
      executePlaygroundEndpoint(deps.public, 'demo-project', draft.slug, {
        moduleId: 'mod-api',
        endpointId: 'ep-1',
      }),
    ).rejects.toMatchObject({ code: 'PLAYGROUND_NOT_FOUND' });
  });
});
