import type { PublicRepositories } from '../repositories/index.js';
import type { ProjectRepository, ProjectWrite } from '../repositories/project.repository.js';
import type { Project } from '../entities/project.entity.js';
import type { ArchitectureProfile } from '../entities/architecture.entity.js';
import type { ProjectDocumentation } from '../entities/documentation.entity.js';
import { architectureSchema } from '../validators/architecture.validator.js';
import { documentationSchema } from '../validators/documentation.validator.js';
import { AppError } from '../utils/app-error.js';
import {
  getProjectArchitecture,
  updateProjectArchitecture,
} from '../usecases/architecture-admin.usecase.js';
import {
  getPublicArchitectureDiagram,
  getPublicArchitectureIndex,
} from '../usecases/public-architecture.usecase.js';
import { getPublicProjectBySlug } from '../usecases/public-projects.usecase.js';

const now = new Date('2026-12-07T00:00:00.000Z');

function buildProject(overrides: Partial<Project> = {}): Project {
  return {
    id: '507f1f77bcf86cd799439011',
    slug: 'demo-project',
    title: 'Demo Project',
    tagline: 'A demo.',
    shortDescription: 'Short.',
    fullDescription: 'Full description.',
    category: 'personal',
    status: 'development',
    visibility: 'private',
    publication: 'draft',
    technologies: [{ name: 'TypeScript', category: 'tool' }],
    accentColor: '#2dd4bf',
    isFeatured: false,
    displayOrder: 1,
    publishedAt: null,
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

const validDocs: ProjectDocumentation = {
  enabled: true,
  visibility: 'public',
  groups: [
    {
      id: 'g1',
      title: 'Guides',
      pages: [
        {
          id: 'p1',
          slug: 'quickstart',
          title: 'Quickstart',
          status: 'published',
          visibility: 'public',
          content: [],
        },
        {
          id: 'p2',
          slug: 'internal-notes',
          title: 'Internal notes',
          status: 'published',
          visibility: 'private',
          content: [],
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
        id: 'ep-list',
        group: 'Widgets',
        name: 'List widgets',
        method: 'GET',
        path: '/widgets',
        authenticationRequired: false,
        deprecated: false,
        tags: [],
        parameters: [],
        responses: [],
        executable: true,
      },
    ],
  },
};

function validArchitecture(): ArchitectureProfile {
  return {
    enabled: true,
    title: 'System architecture',
    summary: 'How the pieces fit together.',
    style: 'client-server',
    complexity: 'moderate',
    lastUpdated: '2026-12-01',
    visibility: 'public',
    diagrams: [
      {
        id: 'd1',
        slug: 'system-context',
        title: 'System context',
        type: 'system-context',
        order: 1,
        visibility: 'public',
        nodes: [
          {
            id: 'user',
            label: 'User',
            category: 'user',
            position: { x: 0, y: 0 },
            visibility: 'public',
          },
          {
            id: 'web',
            label: 'Web app',
            category: 'frontend',
            technology: 'Next.js',
            icon: 'globe',
            position: { x: 200, y: 0 },
            docPageSlug: 'quickstart',
            apiEndpointId: 'ep-list',
            visibility: 'public',
          },
          {
            id: 'hidden-node',
            label: 'Internal worker',
            category: 'service',
            position: { x: 400, y: 0 },
            visibility: 'private',
          },
        ],
        edges: [
          {
            id: 'e1',
            source: 'user',
            target: 'web',
            type: 'communicates-with',
            direction: 'forward',
          },
          {
            id: 'e2',
            source: 'web',
            target: 'hidden-node',
            type: 'calls',
            direction: 'forward',
          },
        ],
        legend: [{ id: 'l1', label: 'Frontend', color: '#2dd4bf' }],
        annotations: [{ id: 'a1', text: 'Entry point', nodeId: 'web' }],
        flows: [
          {
            id: 'f1',
            title: 'Page load',
            steps: [
              { nodeId: 'user', explanation: 'Visitor opens the site.' },
              { nodeId: 'web', edgeId: 'e1', explanation: 'Web app renders.' },
            ],
          },
        ],
      },
      {
        id: 'd2',
        slug: 'internal-map',
        title: 'Internal map',
        type: 'component',
        visibility: 'private',
        nodes: [],
        edges: [],
      },
      {
        id: 'd3',
        slug: 'schema',
        title: 'Database schema',
        type: 'database-relationship',
        order: 2,
        visibility: 'public',
        nodes: [
          {
            id: 'users',
            label: 'users',
            category: 'database',
            position: { x: 0, y: 0 },
            fields: [
              { name: 'id', type: 'uuid', primaryKey: true },
              { name: 'email', type: 'text', required: true },
            ],
            visibility: 'public',
          },
          {
            id: 'posts',
            label: 'posts',
            category: 'database',
            position: { x: 300, y: 0 },
            fields: [{ name: 'id', type: 'uuid', primaryKey: true }],
            visibility: 'public',
          },
        ],
        edges: [
          {
            id: 'rel1',
            source: 'users',
            target: 'posts',
            type: 'custom',
            direction: 'forward',
            cardinality: 'one-to-many',
          },
        ],
      },
    ],
  };
}

function createRepos(projects: Project[]): PublicRepositories {
  const store = new Map(projects.map((project) => [project.slug, project]));

  const projectRepo: ProjectRepository = {
    async listPublished() {
      return { items: [], nextCursor: null };
    },
    async findPublishedBySlug(slug: string) {
      const project = store.get(slug);
      return project?.publication === 'published' && project.visibility === 'public'
        ? project
        : null;
    },
    async findBySlug(slug: string) {
      return store.get(slug) ?? null;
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
      return [...store.values()];
    },
    async listMediaReferences() {
      return [];
    },
    async countAll() {
      return store.size;
    },
    async save(input: ProjectWrite) {
      const project: Project = {
        ...input,
        id: input.id ?? 'new-id',
        createdAt: now,
        updatedAt: now,
      };
      store.set(project.slug, project);
      return project;
    },
    async setPublication(slug: string, publication: Project['publication']) {
      const project = store.get(slug);
      if (!project) return null;
      const updated = { ...project, publication, updatedAt: now };
      store.set(slug, updated);
      return updated;
    },
    async setVisibility(slug: string, visibility: Project['visibility']) {
      const project = store.get(slug);
      if (!project) return null;
      const updated = { ...project, visibility, updatedAt: now };
      store.set(slug, updated);
      return updated;
    },
    async deleteBySlug(slug: string) {
      return store.delete(slug);
    },
  };

  return {
    projects: projectRepo,
    themes: {
      async findActivePublished() {
        return null;
      },
      async findDefaultPublished() {
        return null;
      },
      async findPublishedBySlug() {
        return null;
      },
      async listPublished() {
        return [];
      },
      async listAll() {
        return [];
      },
      async findBySlug() {
        return null;
      },
      async insert() {
        throw new Error('not implemented in test fake');
      },
      async update() {
        return null;
      },
      async deleteBySlug() {
        return false;
      },
    },
    questions: {
      async listPublishedTemplates() {
        return [];
      },
      async listAnswersForProject() {
        return [];
      },
      async listTemplatesByKeys() {
        return [];
      },
      async listAllTemplates() {
        return [];
      },
      async findTemplateByKey() {
        return null;
      },
      async saveTemplate() {
        throw new Error('not implemented in test fake');
      },
      async updateTemplate() {
        return null;
      },
      async deleteTemplateByKey() {
        return false;
      },
      async upsertAnswer() {
        throw new Error('not implemented in test fake');
      },
      async deleteAnswer() {
        return false;
      },
    },
    community: {} as PublicRepositories['community'],
  };
}

function adminProject(
  documentation: ProjectDocumentation | null = validDocs,
  architecture: ArchitectureProfile | null = null,
) {
  return buildProject({ documentation, architecture });
}

function publicProject(
  architecture: ArchitectureProfile | null = validArchitecture(),
) {
  return buildProject({
    publication: 'published',
    visibility: 'public',
    publishedAt: now,
    documentation: validDocs,
    architecture,
  });
}

describe('architecture schema', () => {
  it('accepts a fully populated architecture profile', () => {
    expect(architectureSchema.safeParse(validArchitecture()).success).toBe(true);
  });

  it('accepts disabled architecture with no diagrams', () => {
    expect(
      architectureSchema.safeParse({
        enabled: false,
        visibility: 'public',
        diagrams: [],
      }).success,
    ).toBe(true);
  });

  it('rejects duplicate node ids within a diagram', () => {
    const profile = validArchitecture();
    const diagram = profile.diagrams[0]!;
    diagram.nodes.push({ ...diagram.nodes[0]! });
    expect(architectureSchema.safeParse(profile).success).toBe(false);
  });

  it('rejects edges referencing unknown nodes', () => {
    const profile = validArchitecture();
    profile.diagrams[0]!.edges.push({
      id: 'bad',
      source: 'user',
      target: 'ghost',
      type: 'calls',
      direction: 'forward',
    });
    expect(architectureSchema.safeParse(profile).success).toBe(false);
  });

  it('rejects duplicate diagram slugs', () => {
    const profile = validArchitecture();
    profile.diagrams.push({ ...profile.diagrams[0]!, id: 'd9' });
    expect(architectureSchema.safeParse(profile).success).toBe(false);
  });

  it('rejects flow steps referencing unknown nodes or edges', () => {
    const profile = validArchitecture();
    profile.diagrams[0]!.flows![0]!.steps.push({
      nodeId: 'ghost',
      edgeId: 'ghost-edge',
      explanation: 'Nowhere.',
    });
    expect(architectureSchema.safeParse(profile).success).toBe(false);
  });

  it('rejects annotations referencing unknown nodes', () => {
    const profile = validArchitecture();
    profile.diagrams[0]!.annotations!.push({
      id: 'a2',
      text: 'Orphan',
      nodeId: 'ghost',
    });
    expect(architectureSchema.safeParse(profile).success).toBe(false);
  });

  it('requires cardinality on database-relationship edges', () => {
    const profile = validArchitecture();
    const edge = profile.diagrams[2]!.edges[0]!;
    delete edge.cardinality;
    expect(architectureSchema.safeParse(profile).success).toBe(false);
  });

  it('rejects duplicate field names on database nodes', () => {
    const profile = validArchitecture();
    profile.diagrams[2]!.nodes[0]!.fields!.push({
      name: 'id',
      type: 'uuid',
    });
    expect(architectureSchema.safeParse(profile).success).toBe(false);
  });

  it('rejects invalid icon identifiers', () => {
    const profile = validArchitecture();
    profile.diagrams[0]!.nodes[1]!.icon = 'Globe Icon!';
    expect(architectureSchema.safeParse(profile).success).toBe(false);
  });

  it('accepts architecture-diagram documentation blocks', () => {
    const result = documentationSchema.safeParse({
      enabled: true,
      visibility: 'public',
      groups: [
        {
          id: 'g1',
          title: 'G',
          pages: [
            {
              id: 'p1',
              slug: 'arch',
              title: 'P',
              status: 'published',
              visibility: 'public',
              content: [
                { id: 'b1', type: 'architecture-diagram', diagramSlug: 'system-context' },
              ],
            },
          ],
        },
      ],
    });
    expect(result.success).toBe(true);
  });
});

describe('architecture admin usecase', () => {
  it('returns null architecture for projects without the module', async () => {
    const repos = createRepos([adminProject()]);
    await expect(getProjectArchitecture(repos, 'demo-project')).resolves.toBeNull();
  });

  it('persists a valid architecture profile', async () => {
    const repos = createRepos([adminProject()]);
    const saved = await updateProjectArchitecture(
      repos,
      'demo-project',
      validArchitecture(),
    );
    expect(saved.diagrams).toHaveLength(3);
    const stored = await getProjectArchitecture(repos, 'demo-project');
    expect(stored?.diagrams[0]?.slug).toBe('system-context');
  });

  it('rejects node references to missing documentation pages', async () => {
    const repos = createRepos([adminProject()]);
    const profile = validArchitecture();
    profile.diagrams[0]!.nodes[1]!.docPageSlug = 'missing-page';
    await expect(
      updateProjectArchitecture(repos, 'demo-project', profile),
    ).rejects.toMatchObject({ statusCode: 422 });
  });

  it('rejects node references to missing API endpoints', async () => {
    const repos = createRepos([adminProject()]);
    const profile = validArchitecture();
    profile.diagrams[0]!.nodes[1]!.apiEndpointId = 'ep-missing';
    await expect(
      updateProjectArchitecture(repos, 'demo-project', profile),
    ).rejects.toMatchObject({ statusCode: 422 });
  });

  it('rejects removing a diagram still referenced by documentation', async () => {
    const docs: ProjectDocumentation = {
      ...validDocs,
      groups: [
        {
          id: 'g1',
          title: 'G',
          pages: [
            {
              id: 'p1',
              slug: 'arch',
              title: 'P',
              status: 'published',
              visibility: 'public',
              content: [
                {
                  id: 'b1',
                  type: 'architecture-diagram',
                  diagramSlug: 'system-context',
                },
              ],
            },
          ],
        },
      ],
    };
    const profile = validArchitecture();
    profile.diagrams = profile.diagrams.filter((d) => d.slug !== 'system-context');
    const repos = createRepos([adminProject(docs)]);
    await expect(
      updateProjectArchitecture(repos, 'demo-project', profile),
    ).rejects.toMatchObject({
      statusCode: 422,
      code: 'DOCUMENTATION_DIAGRAM_REFERENCE_ERROR',
    });
  });
});

describe('public architecture usecase', () => {
  it('404s when the project has no architecture', async () => {
    const repos = createRepos([publicProject(null)]);
    await expect(getPublicArchitectureIndex(repos, 'demo-project')).rejects.toBeInstanceOf(
      AppError,
    );
  });

  it('404s for unpublished or non-public projects', async () => {
    const draft = buildProject({
      documentation: validDocs,
      architecture: validArchitecture(),
    });
    const repos = createRepos([draft]);
    await expect(getPublicArchitectureIndex(repos, 'demo-project')).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('lists only non-private diagrams in the index', async () => {
    const repos = createRepos([publicProject()]);
    const index = await getPublicArchitectureIndex(repos, 'demo-project');
    expect(index.projectSlug).toBe('demo-project');
    expect(index.overview.title).toBe('System architecture');
    expect(index.diagrams.map((d) => d.slug)).toEqual(['system-context', 'schema']);
    expect(index.diagrams[0]?.nodeCount).toBe(2);
  });

  it('returns a full public diagram with hidden nodes and edges filtered', async () => {
    const repos = createRepos([publicProject()]);
    const page = await getPublicArchitectureDiagram(
      repos,
      'demo-project',
      'system-context',
    );
    expect(page.diagram.nodes.map((n) => n.id)).toEqual(['user', 'web']);
    expect(page.diagram.edges.map((e) => e.id)).toEqual(['e1']);
    expect(page.diagram.flows?.[0]?.steps).toHaveLength(2);
    expect(page.previous).toBeNull();
    expect(page.next?.slug).toBe('schema');
  });

  it('404s for private or missing diagrams', async () => {
    const repos = createRepos([publicProject()]);
    await expect(
      getPublicArchitectureDiagram(repos, 'demo-project', 'internal-map'),
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      getPublicArchitectureDiagram(repos, 'demo-project', 'nope'),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('strips documentation and API links that are not publicly visible', async () => {
    const docs: ProjectDocumentation = {
      ...validDocs,
      groups: [
        {
          id: 'g1',
          title: 'G',
          pages: [
            {
              id: 'p1',
              slug: 'quickstart',
              title: 'Q',
              status: 'published',
              visibility: 'public',
              content: [],
            },
            {
              id: 'p2',
              slug: 'internal-notes',
              title: 'I',
              status: 'published',
              visibility: 'private',
              content: [],
            },
          ],
        },
      ],
    };
    const profile = validArchitecture();
    const node = profile.diagrams[0]!.nodes[1]!;
    node.docPageSlug = 'internal-notes';
    const repos = createRepos([
      buildProject({
        publication: 'published',
        visibility: 'public',
        publishedAt: now,
        documentation: docs,
        architecture: profile,
      }),
    ]);
    const page = await getPublicArchitectureDiagram(
      repos,
      'demo-project',
      'system-context',
    );
    const web = page.diagram.nodes.find((n) => n.id === 'web');
    expect(web?.docPageSlug).toBeNull();
    expect(web?.apiEndpointId).toBe('ep-list');
  });

  it('strips API endpoint links when the API explorer is disabled', async () => {
    const docs: ProjectDocumentation = {
      ...validDocs,
      api: { ...validDocs.api!, enabled: false },
    };
    const repos = createRepos([
      buildProject({
        publication: 'published',
        visibility: 'public',
        publishedAt: now,
        documentation: docs,
        architecture: validArchitecture(),
      }),
    ]);
    const page = await getPublicArchitectureDiagram(
      repos,
      'demo-project',
      'system-context',
    );
    const web = page.diagram.nodes.find((n) => n.id === 'web');
    expect(web?.apiEndpointId).toBeNull();
    expect(web?.docPageSlug).toBe('quickstart');
  });

  it('includes an architecture summary on the public project detail', async () => {
    const repos = createRepos([publicProject()]);
    const detail = await getPublicProjectBySlug(repos, 'demo-project');
    expect(detail.architecture).toEqual({ title: 'System architecture' });
  });
});
