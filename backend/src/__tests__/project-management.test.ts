import type { PublicRepositories } from '../repositories/index.js';
import type {
  ProjectListQuery,
  ProjectRepository,
  ProjectWrite,
} from '../repositories/project.repository.js';
import type { Project } from '../entities/project.entity.js';
import {
  archiveProject,
  deleteProject,
  publishProject,
  setProjectVisibility,
  unpublishProject,
} from '../usecases/project-management.usecase.js';

const now = new Date('2026-12-02T00:00:00.000Z');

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
    seo: null,
    internalNotes: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function createRepos(projects: Project[]): PublicRepositories {
  const store = new Map(projects.map((project) => [project.slug, project]));

  const projectRepo: ProjectRepository = {
    async listPublished(_query: ProjectListQuery) {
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
        project.sections.some((section) =>
          section.images?.some((image) => image.publicId === publicId),
        ),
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
      const updated = {
        ...project,
        publication,
        publishedAt: publication === 'published' ? (project.publishedAt ?? now) : project.publishedAt,
        updatedAt: now,
      };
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
  };
}

describe('project management use cases', () => {
  it('publishes a complete project and stamps publishedAt', async () => {
    const repos = createRepos([buildProject()]);

    const project = await publishProject(repos, 'demo-project');

    expect(project.publication).toBe('published');
    expect(project.publishedAt).toEqual(now);
  });

  it('rejects publishing when required fields are missing', async () => {
    const repos = createRepos([buildProject({ tagline: '', technologies: [] })]);

    await expect(publishProject(repos, 'demo-project')).rejects.toMatchObject({
      statusCode: 422,
      code: 'PROJECT_NOT_PUBLISHABLE',
    });
  });

  it('returns 404 when managing an unknown project', async () => {
    const repos = createRepos([]);

    await expect(publishProject(repos, 'missing-project')).rejects.toMatchObject({
      statusCode: 404,
      code: 'PROJECT_NOT_FOUND',
    });
    await expect(unpublishProject(repos, 'missing-project')).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('unpublishes and archives projects', async () => {
    const repos = createRepos([buildProject({ publication: 'published' })]);

    const unpublished = await unpublishProject(repos, 'demo-project');
    expect(unpublished.publication).toBe('draft');

    const archived = await archiveProject(repos, 'demo-project');
    expect(archived.publication).toBe('archived');
  });

  it('updates visibility independently of publication state', async () => {
    const repos = createRepos([buildProject({ publication: 'published' })]);

    const project = await setProjectVisibility(repos, 'demo-project', 'unlisted');

    expect(project.visibility).toBe('unlisted');
    expect(project.publication).toBe('published');
  });

  it('deletes a project by slug', async () => {
    const repos = createRepos([buildProject()]);

    await deleteProject(repos, 'demo-project');

    await expect(publishProject(repos, 'demo-project')).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
