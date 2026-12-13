import type { PublicRepositories } from '../repositories/index.js';
import type { ProjectRepository, ProjectWrite } from '../repositories/project.repository.js';
import type { Project } from '../entities/project.entity.js';
import type { ProjectStory } from '../entities/story.entity.js';
import { toProject } from '../providers/project.mapper.js';
import { storySchema } from '../validators/admin.validator.js';
import { parseOrThrow } from '../validators/parse.js';
import { AppError } from '../utils/app-error.js';
import {
  getPublicProjectBySlug,
} from '../usecases/public-projects.usecase.js';
import { updateProject } from '../usecases/project-management.usecase.js';
import type { Document } from 'mongodb';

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

const validStory: ProjectStory = {
  sectionOrder: ['timeline', 'journey'],
  hiddenSections: ['metrics'],
  timeline: [
    {
      id: 'm1',
      title: 'Initial idea',
      description: 'Concept phase',
      date: '2026-01-15',
      category: 'idea',
      status: 'completed',
      technologies: [{ name: 'Figma', category: 'design' }],
      links: [{ label: 'Notes', url: 'https://example.com', kind: 'other' }],
    },
  ],
  architecture: {
    overview: 'A modular monolith.',
    diagrams: [
      {
        url: 'https://res.cloudinary.com/x/upload/pu/demo-project/diagram.png',
        alt: 'Architecture diagram',
        publicId: 'pu/demo-project/diagram',
      },
    ],
  },
  journey: {
    inspiration: 'Wanted a playground.',
    challenges: 'Scope creep.',
  },
  metrics: [{ id: 'met1', label: 'Lines of code', value: '~12k' }],
  versions: [
    {
      id: 'v1',
      version: '1.0.0',
      title: 'First release',
      releaseDate: '2026-06-01',
      features: ['Timeline', 'Blocks'],
      bugFixes: ['Fixed parsing'],
    },
  ],
  blocks: [
    { id: 'b1', type: 'text', title: 'Intro', text: 'Hello world' },
    { id: 'b2', type: 'heading', text: 'Details', level: 3 },
    {
      id: 'b3',
      type: 'code',
      code: 'const x = 1;',
      language: 'ts',
    },
    {
      id: 'b4',
      type: 'comparison',
      columns: [
        { title: 'Before', items: ['Callbacks'] },
        { title: 'After', items: ['Async/await'] },
      ],
    },
    {
      id: 'b5',
      type: 'timeline',
      items: [{ title: 'Kickoff', date: '2026-01-01' }],
    },
  ],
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
        JSON.stringify(project.story ?? {}).includes(publicId),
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
  };
}

describe('project story schema', () => {
  it('accepts a fully populated story', () => {
    const result = storySchema.safeParse(validStory);
    expect(result.success).toBe(true);
  });

  it('accepts an empty story object', () => {
    expect(storySchema.safeParse({}).success).toBe(true);
  });

  it('rejects an unknown block type', () => {
    const result = storySchema.safeParse({
      blocks: [{ id: 'b1', type: 'hologram', text: 'nope' }],
    });
    expect(result.success).toBe(false);
  });

  it('rejects a block missing required content', () => {
    const result = storySchema.safeParse({
      blocks: [{ id: 'b1', type: 'code' }],
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid milestone dates', () => {
    const result = storySchema.safeParse({
      timeline: [
        {
          id: 'm1',
          title: 'Bad date',
          date: 'not-a-date',
          category: 'idea',
          status: 'planned',
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('rejects unknown section keys in ordering', () => {
    const result = storySchema.safeParse({ sectionOrder: ['timeline', 'bogus'] });
    expect(result.success).toBe(false);
  });
});

describe('project story persistence and mapping', () => {
  it('round-trips a story through the Mongo document mapper', () => {
    const doc = {
      _id: '507f1f77bcf86cd799439011',
      slug: 'demo-project',
      title: 'Demo',
      tagline: 'Tag',
      shortDescription: 'Short',
      fullDescription: 'Full',
      category: 'personal',
      status: 'development',
      visibility: 'public',
      publication: 'published',
      technologies: [],
      accentColor: '#2dd4bf',
      isFeatured: false,
      displayOrder: 0,
      publishedAt: now,
      themeSlug: null,
      links: [],
      sections: [],
      story: {
        timeline: [
          {
            id: 'm1',
            title: 'Kickoff',
            date: '2026-01-01',
            category: 'idea',
            status: 'completed',
          },
        ],
        blocks: [
          { id: 'b1', type: 'callout', text: 'Note', tone: 'info' },
          { id: 'b2', type: 'gallery', images: [] },
        ],
      },
      internalNotes: null,
      createdAt: now,
      updatedAt: now,
    } as unknown as Document;

    const project = toProject(doc);
    expect(project.story?.timeline?.[0]?.title).toBe('Kickoff');
    // Empty galleries are dropped by the mapper.
    expect(project.story?.blocks).toHaveLength(1);
    expect(project.story?.blocks?.[0]?.type).toBe('callout');
  });

  it('returns null story for legacy documents without one', () => {
    const doc = {
      _id: '507f1f77bcf86cd799439011',
      slug: 'legacy',
      title: 'Legacy',
      createdAt: now,
      updatedAt: now,
    } as unknown as Document;

    const project = toProject(doc);
    expect(project.story).toBeNull();
  });

  it('saves and updates a story through the project use case', async () => {
    const repos = createRepos([buildProject()]);

    const saved = await updateProject(repos, 'demo-project', { story: validStory });
    expect(saved.story?.timeline).toHaveLength(1);
    expect(saved.story?.blocks).toHaveLength(5);

    const updated = await updateProject(repos, 'demo-project', {
      story: { ...validStory, hiddenSections: ['journey', 'timeline', 'architecture', 'blocks', 'metrics', 'versions'] },
    });
    expect(updated.story?.hiddenSections).toHaveLength(6);
  });

  it('clears the story when patched with null', async () => {
    const repos = createRepos([buildProject({ story: validStory })]);

    const updated = await updateProject(repos, 'demo-project', { story: null });
    expect(updated.story).toBeNull();
  });
});

describe('public story exposure', () => {
  it('includes the story on the public detail for published public projects', async () => {
    const repos = createRepos([
      buildProject({
        publication: 'published',
        visibility: 'public',
        story: validStory,
      }),
    ]);

    const detail = await getPublicProjectBySlug(repos, 'demo-project');
    expect(detail.story?.journey?.inspiration).toBe('Wanted a playground.');
    expect(detail.story?.versions?.[0]?.version).toBe('1.0.0');
  });

  it('returns story: null for projects without storytelling content', async () => {
    const repos = createRepos([
      buildProject({ publication: 'published', visibility: 'public' }),
    ]);

    const detail = await getPublicProjectBySlug(repos, 'demo-project');
    expect(detail.story).toBeNull();
  });

  it('does not expose stories for unpublished or non-public projects', async () => {
    const repos = createRepos([
      buildProject({ publication: 'draft', visibility: 'public', story: validStory }),
      buildProject({
        slug: 'other-project',
        publication: 'published',
        visibility: 'unlisted',
        story: validStory,
      }),
    ]);

    await expect(getPublicProjectBySlug(repos, 'demo-project')).rejects.toBeInstanceOf(
      AppError,
    );
    await expect(getPublicProjectBySlug(repos, 'other-project')).rejects.toBeInstanceOf(
      AppError,
    );
  });
});

describe('story request validation', () => {
  it('parseOrThrow surfaces validation issues for malformed stories', () => {
    expect(() =>
      parseOrThrow(storySchema, {
        blocks: [{ id: 'b1', type: 'image', image: { url: 'not-a-url', alt: '' } }],
      }),
    ).toThrow(AppError);
  });
});
