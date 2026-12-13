import type { PublicRepositories } from '../repositories/index.js';
import type { ProjectRepository, ProjectWrite } from '../repositories/project.repository.js';
import type { Project } from '../entities/project.entity.js';
import type { ProjectDocumentation } from '../entities/documentation.entity.js';
import { toProject } from '../providers/project.mapper.js';
import { documentationSchema } from '../validators/documentation.validator.js';
import { parseOrThrow } from '../validators/parse.js';
import { AppError } from '../utils/app-error.js';
import {
  getPublicDocsIndex,
  getPublicDocsPage,
  searchPublicDocs,
} from '../usecases/public-documentation.usecase.js';
import {
  getProjectDocumentation,
  updateProjectDocumentation,
} from '../usecases/documentation-admin.usecase.js';
import type { Document } from 'mongodb';

const now = new Date('2026-12-05T00:00:00.000Z');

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
    seo: null,
    internalNotes: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

const validDocumentation: ProjectDocumentation = {
  enabled: true,
  title: 'Demo API Docs',
  description: 'How the demo API works.',
  introduction: 'Welcome to the docs.',
  version: '1.2.0',
  lastUpdated: '2026-12-01',
  estimatedReadingTime: 8,
  visibility: 'public',
  groups: [
    {
      id: 'g1',
      title: 'Getting started',
      pages: [
        {
          id: 'p1',
          slug: 'quickstart',
          title: 'Quickstart',
          description: 'Get up and running.',
          status: 'published',
          visibility: 'public',
          content: [
            { id: 'b1', type: 'heading', text: 'Install', level: 2 },
            { id: 'b2', type: 'paragraph', text: 'Run the installer.' },
            { id: 'b3', type: 'code', code: 'npm i demo', language: 'bash' },
            {
              id: 'b4',
              type: 'endpoint-reference',
              endpointId: 'ep-list',
            },
          ],
        },
        {
          id: 'p2',
          slug: 'draft-page',
          title: 'Draft page',
          status: 'draft',
          visibility: 'public',
          content: [{ id: 'b5', type: 'paragraph', text: 'Secret draft.' }],
        },
        {
          id: 'p3',
          slug: 'private-page',
          title: 'Private page',
          status: 'published',
          visibility: 'private',
          content: [{ id: 'b6', type: 'paragraph', text: 'Hidden.' }],
        },
      ],
    },
    {
      id: 'g2',
      title: 'API reference',
      pages: [
        {
          id: 'p4',
          slug: 'endpoints',
          title: 'Endpoints',
          status: 'published',
          visibility: 'public',
          content: [
            { id: 'b7', type: 'paragraph', text: 'List all widgets.' },
          ],
        },
      ],
    },
  ],
  api: {
    enabled: true,
    title: 'Demo API',
    baseUrl: 'https://api.example.com',
    authentication: 'Bearer token required.',
    securityNotes: 'Do not share tokens.',
    globalHeaders: [{ name: 'Accept', value: 'application/json' }],
    environments: [
      {
        id: 'env-prod',
        name: 'Production',
        baseUrl: 'https://api.example.com',
        isDefault: true,
      },
    ],
    endpoints: [
      {
        id: 'ep-list',
        group: 'Widgets',
        name: 'List widgets',
        method: 'GET',
        path: '/widgets',
        authenticationRequired: false,
        deprecated: false,
        tags: ['widgets'],
        parameters: [
          {
            id: 'param-limit',
            name: 'limit',
            location: 'query',
            type: 'number',
            example: '20',
          },
        ],
        exampleResponse: { items: [] },
        responses: [{ status: 200, description: 'OK' }],
        executable: true,
      },
      {
        id: 'ep-delete',
        group: 'Widgets',
        name: 'Delete widget',
        method: 'DELETE',
        path: '/widgets/{id}',
        authenticationRequired: true,
        deprecated: false,
        tags: ['widgets'],
        parameters: [],
        responses: [{ status: 204 }],
        executable: false,
      },
    ],
  },
};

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
    async listMediaReferences(publicId: string) {
      return [...store.values()].filter((project) =>
        JSON.stringify(project.documentation ?? {}).includes(publicId),
      );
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

function publicProject(documentation: ProjectDocumentation | null = validDocumentation) {
  return buildProject({
    publication: 'published',
    visibility: 'public',
    publishedAt: now,
    documentation,
  });
}

describe('documentation schema', () => {
  it('accepts a fully populated documentation object', () => {
    expect(documentationSchema.safeParse(validDocumentation).success).toBe(true);
  });

  it('accepts disabled documentation with no groups', () => {
    expect(
      documentationSchema.safeParse({ enabled: false, visibility: 'public', groups: [] })
        .success,
    ).toBe(true);
  });

  it('rejects an unknown block type', () => {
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
              slug: 'page',
              title: 'P',
              status: 'published',
              visibility: 'public',
              content: [{ id: 'b1', type: 'script', text: 'x' }],
            },
          ],
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('rejects duplicate page slugs', () => {
    const page = {
      id: 'p1',
      slug: 'same',
      title: 'P',
      status: 'published' as const,
      visibility: 'public' as const,
      content: [],
    };
    const result = documentationSchema.safeParse({
      enabled: true,
      visibility: 'public',
      groups: [
        { id: 'g1', title: 'G1', pages: [page] },
        { id: 'g2', title: 'G2', pages: [{ ...page, id: 'p2' }] },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('rejects non-http API environment URLs', () => {
    const docs = structuredClone(validDocumentation);
    docs.api!.environments[0]!.baseUrl = 'javascript:alert(1)';
    expect(documentationSchema.safeParse(docs).success).toBe(false);

    docs.api!.environments[0]!.baseUrl = 'ftp://example.com';
    expect(documentationSchema.safeParse(docs).success).toBe(false);
  });

  it('rejects endpoint-reference blocks pointing at unknown endpoints', () => {
    const docs = structuredClone(validDocumentation);
    docs.groups[0]!.pages[0]!.content[3] = {
      id: 'b4',
      type: 'endpoint-reference',
      endpointId: 'missing',
    };
    expect(documentationSchema.safeParse(docs).success).toBe(false);
  });

  it('rejects unsupported HTTP methods', () => {
    const docs = structuredClone(validDocumentation);
    docs.api!.endpoints[0]!.method = 'TRACE' as never;
    expect(documentationSchema.safeParse(docs).success).toBe(false);
  });
});

describe('documentation persistence and mapping', () => {
  it('round-trips documentation through the Mongo document mapper', () => {
    const doc = {
      _id: '507f1f77bcf86cd799439011',
      slug: 'demo-project',
      title: 'Demo',
      createdAt: now,
      updatedAt: now,
      documentation: {
        enabled: true,
        visibility: 'public',
        groups: [
          {
            id: 'g1',
            title: 'Guide',
            pages: [
              {
                id: 'p1',
                slug: 'intro',
                title: 'Intro',
                status: 'published',
                visibility: 'public',
                content: [
                  { id: 'b1', type: 'divider' },
                  { id: 'b2', type: 'table', table: { headers: ['A'], rows: [['1']] } },
                  { id: 'b3', type: 'list', ordered: true, items: ['one'] },
                ],
              },
            ],
          },
        ],
        api: {
          enabled: true,
          endpoints: [
            {
              id: 'ep1',
              group: 'G',
              name: 'Get',
              method: 'GET',
              path: '/x',
              authenticationRequired: false,
              deprecated: false,
              tags: [],
              parameters: [],
              responses: [],
              executable: false,
              apiSecret: 'should-be-dropped',
            },
          ],
        },
      },
    } as unknown as Document;

    const project = toProject(doc);
    const docs = project.documentation;
    expect(docs?.groups[0]?.pages[0]?.content).toHaveLength(3);
    const endpoint = docs?.api?.endpoints[0] as unknown as Record<string, unknown>;
    expect(endpoint.apiSecret).toBeUndefined();
  });

  it('returns null documentation for legacy documents', () => {
    const doc = {
      _id: '507f1f77bcf86cd799439011',
      slug: 'legacy',
      createdAt: now,
      updatedAt: now,
    } as unknown as Document;
    expect(toProject(doc).documentation).toBeNull();
  });
});

describe('public documentation access', () => {
  it('returns the docs index with only public pages for eligible projects', async () => {
    const repos = createRepos([publicProject()]);
    const index = await getPublicDocsIndex(repos, 'demo-project');
    expect(index.title).toBe('Demo API Docs');
    const slugs = index.groups.flatMap((group) =>
      group.pages.map((page) => page.slug),
    );
    expect(slugs).toEqual(['quickstart', 'endpoints']);
    expect(slugs).not.toContain('draft-page');
    expect(slugs).not.toContain('private-page');
    expect(index.api?.endpoints).toHaveLength(2);
  });

  it('returns a page with content, neighbours, and api config', async () => {
    const repos = createRepos([publicProject()]);
    const page = await getPublicDocsPage(repos, 'demo-project', 'quickstart');
    expect(page.title).toBe('Quickstart');
    expect(page.content).toHaveLength(4);
    expect(page.next?.slug).toBe('endpoints');
    expect(page.previous).toBeNull();
    expect(page.api?.environments[0]?.name).toBe('Production');
  });

  it('404s for draft, private, unlisted, and undocumented projects', async () => {
    const repos = createRepos([
      buildProject({
        publication: 'draft',
        visibility: 'public',
        documentation: validDocumentation,
      }),
      buildProject({
        slug: 'unlisted-project',
        publication: 'published',
        visibility: 'unlisted',
        documentation: validDocumentation,
      }),
      buildProject({
        slug: 'no-docs',
        publication: 'published',
        visibility: 'public',
      }),
      buildProject({
        slug: 'disabled-docs',
        publication: 'published',
        visibility: 'public',
        documentation: { ...validDocumentation, enabled: false },
      }),
      buildProject({
        slug: 'private-docs',
        publication: 'published',
        visibility: 'public',
        documentation: { ...validDocumentation, visibility: 'private' },
      }),
    ]);

    for (const slug of [
      'demo-project',
      'unlisted-project',
      'no-docs',
      'disabled-docs',
      'private-docs',
    ]) {
      await expect(getPublicDocsIndex(repos, slug)).rejects.toBeInstanceOf(AppError);
    }
  });

  it('404s for draft and private pages even on public projects', async () => {
    const repos = createRepos([publicProject()]);
    await expect(
      getPublicDocsPage(repos, 'demo-project', 'draft-page'),
    ).rejects.toBeInstanceOf(AppError);
    await expect(
      getPublicDocsPage(repos, 'demo-project', 'private-page'),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('never returns draft or private pages in search results', async () => {
    const repos = createRepos([publicProject()]);
    const secret = await searchPublicDocs(repos, 'demo-project', 'secret draft');
    expect(secret.items).toHaveLength(0);
    const hidden = await searchPublicDocs(repos, 'demo-project', 'hidden');
    expect(hidden.items).toHaveLength(0);

    const widgets = await searchPublicDocs(repos, 'demo-project', 'widgets');
    expect(widgets.items.map((item) => item.pageSlug)).toEqual(['endpoints']);
  });
});

describe('admin documentation management', () => {
  it('reads and updates documentation for any project state', async () => {
    const repos = createRepos([
      buildProject({ publication: 'draft', visibility: 'private' }),
    ]);

    expect(await getProjectDocumentation(repos, 'demo-project')).toBeNull();

    const saved = await updateProjectDocumentation(
      repos,
      'demo-project',
      validDocumentation,
    );
    expect(saved.groups).toHaveLength(2);

    const reloaded = await getProjectDocumentation(repos, 'demo-project');
    expect(reloaded?.api?.endpoints).toHaveLength(2);
  });

  it('404s when updating documentation for a missing project', async () => {
    const repos = createRepos([]);
    await expect(
      updateProjectDocumentation(repos, 'missing', validDocumentation),
    ).rejects.toBeInstanceOf(AppError);
  });
});

describe('documentation request validation', () => {
  it('parseOrThrow surfaces issues for malformed documentation', () => {
    expect(() =>
      parseOrThrow(documentationSchema, {
        enabled: true,
        visibility: 'public',
        groups: [
          {
            id: 'g1',
            title: 'G',
            pages: [
              {
                id: 'p1',
                slug: 'Bad Slug!',
                title: 'P',
                status: 'published',
                visibility: 'public',
                content: [],
              },
            ],
          },
        ],
      }),
    ).toThrow(AppError);
  });
});
