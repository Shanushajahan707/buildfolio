import type { LearningPath } from '../entities/learning-path.entity.js';
import type { Project } from '../entities/project.entity.js';
import type { ProjectPlayground } from '../entities/playground.entity.js';
import type { ProjectTour } from '../entities/tour.entity.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import {
  clearComparisonResourceCaches,
  getProjectComparison,
  type ComparisonDeps,
} from '../usecases/comparison.usecase.js';
import { comparisonQuerySchema, parseOrThrow } from '../validators/index.js';
import { AppError } from '../utils/app-error.js';

const now = new Date('2026-12-01T00:00:00.000Z');

function buildProject(overrides: Partial<Project> = {}): Project {
  return {
    id: `id-${overrides.slug ?? 'project'}`,
    slug: 'project-a',
    title: 'Project A',
    tagline: 'Tagline.',
    shortDescription: 'Short.',
    fullDescription: 'Full.',
    category: 'personal',
    status: 'completed',
    visibility: 'public',
    publication: 'published',
    technologies: [{ name: 'TypeScript', category: 'backend' }],
    accentColor: '#2dd4bf',
    isFeatured: false,
    displayOrder: 1,
    approach: 'coded',
    complexity: 'moderate',
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
    themeSlug: null,
    links: [],
    sections: [],
    story: null,
    documentation: null,
    architecture: null,
    seo: null,
    internalNotes: null,
    ...overrides,
  } as Project;
}

function buildTour(overrides: Partial<ProjectTour> = {}): ProjectTour {
  return {
    id: `tour-${overrides.slug ?? 'tour'}`,
    projectId: 'pid',
    projectSlug: 'project-a',
    slug: 'tour-a',
    title: 'Tour A',
    difficulty: 'beginner',
    audience: 'developer',
    visibility: 'public',
    status: 'published',
    featured: false,
    order: 1,
    steps: [],
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
    ...overrides,
  } as ProjectTour;
}

function buildPlayground(
  overrides: Partial<ProjectPlayground> = {},
): ProjectPlayground {
  return {
    id: `pg-${overrides.slug ?? 'pg'}`,
    projectId: 'pid',
    projectSlug: 'project-a',
    slug: 'pg-a',
    title: 'Playground A',
    playgroundType: 'guided-demo',
    status: 'published',
    visibility: 'public',
    featured: false,
    order: 1,
    difficulty: 'beginner',
    audience: 'developer',
    modules: [],
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
    ...overrides,
  } as ProjectPlayground;
}

function buildPath(overrides: Partial<LearningPath> = {}): LearningPath {
  return {
    id: `path-${overrides.slug ?? 'path'}`,
    slug: 'path-a',
    title: 'Path A',
    subtitle: null,
    description: null,
    coverImage: null,
    category: null,
    difficulty: 'beginner',
    audience: 'developer',
    audienceLabel: null,
    estimatedDurationMinutes: 60,
    tags: [],
    featured: false,
    status: 'published',
    visibility: 'public',
    order: 1,
    prerequisites: [],
    objectives: [],
    outcomes: [],
    publishedAt: now,
    sections: [
      {
        id: 's1',
        title: 'Section',
        order: 1,
        items: [
          {
            id: 'i1',
            title: 'Item',
            type: 'project',
            order: 1,
            required: true,
            resource: { type: 'project', projectSlug: 'alpha' },
          },
        ],
      },
    ],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as LearningPath;
}

interface FakeData {
  projects?: Project[];
  tours?: ProjectTour[];
  playgrounds?: ProjectPlayground[];
  paths?: LearningPath[];
}

function makeDeps(data: FakeData): ComparisonDeps {
  const projects = data.projects ?? [];
  const projectsRepo = {
    async findPublishedBySlugs(slugs: string[]) {
      return projects.filter(
        (p) =>
          slugs.includes(p.slug) &&
          p.publication === 'published' &&
          p.visibility === 'public',
      );
    },
  } as unknown as ProjectRepository;

  const toursRepo = {
    async listAllPublic() {
      return (data.tours ?? []).filter(
        (t) => t.status === 'published' && t.visibility === 'public',
      );
    },
  } as unknown as TourRepository;

  const playgroundsRepo = {
    async listAllPublic() {
      return (data.playgrounds ?? []).filter(
        (p) => p.status === 'published' && p.visibility === 'public',
      );
    },
  } as unknown as PlaygroundRepository;

  const pathsRepo = {
    async listAllPublic() {
      return (data.paths ?? []).filter(
        (p) => p.status === 'published' && p.visibility === 'public',
      );
    },
  } as unknown as LearningPathRepository;

  return {
    projects: projectsRepo,
    tours: toursRepo,
    playgrounds: playgroundsRepo,
    learningPaths: pathsRepo,
  };
}

function field(
  result: Awaited<ReturnType<typeof getProjectComparison>>,
  key: string,
) {
  const found = result.fields.find((entry) => entry.key === key);
  if (!found) throw new Error(`missing field ${key}`);
  return found;
}

describe('comparisonQuerySchema', () => {
  it('accepts two to four comma-separated slugs', () => {
    expect(
      parseOrThrow(comparisonQuerySchema, { slugs: 'alpha,beta' }).slugs,
    ).toEqual(['alpha', 'beta']);
    expect(
      parseOrThrow(comparisonQuerySchema, {
        slugs: 'a,b,c,d',
      }).slugs,
    ).toHaveLength(4);
  });

  it('deduplicates repeated slugs', () => {
    expect(
      parseOrThrow(comparisonQuerySchema, { slugs: 'alpha,alpha,beta' }).slugs,
    ).toEqual(['alpha', 'beta']);
  });

  it('rejects fewer than two unique slugs', () => {
    expect(() =>
      parseOrThrow(comparisonQuerySchema, { slugs: 'alpha,alpha' }),
    ).toThrow(AppError);
    expect(() => parseOrThrow(comparisonQuerySchema, {})).toThrow(AppError);
  });

  it('rejects more than four slugs', () => {
    expect(() =>
      parseOrThrow(comparisonQuerySchema, { slugs: 'a,b,c,d,e' }),
    ).toThrow(AppError);
  });

  it('rejects malformed slugs', () => {
    expect(() =>
      parseOrThrow(comparisonQuerySchema, { slugs: 'alpha,Bad Slug!' }),
    ).toThrow(AppError);
  });
});

describe('getProjectComparison', () => {
  beforeEach(() => {
    clearComparisonResourceCaches();
  });

  it('returns ordered projects and comparison fields', async () => {
    const deps = makeDeps({
      projects: [
        buildProject({ slug: 'alpha', title: 'Alpha' }),
        buildProject({
          slug: 'beta',
          title: 'Beta',
          technologies: [{ name: 'React', category: 'frontend' }],
        }),
      ],
    });
    const result = await getProjectComparison(deps, ['beta', 'alpha']);
    expect(result.projects.map((p) => p.slug)).toEqual(['beta', 'alpha']);
    expect(result.missingSlugs).toEqual([]);
    expect(field(result, 'development-approach').values.beta?.value).toBe(
      'coded',
    );
    expect(field(result, 'development-approach').values.alpha?.value).toBe(
      'coded',
    );
  });

  it('reports missing and non-public slugs without failing', async () => {
    const deps = makeDeps({
      projects: [
        buildProject({ slug: 'alpha' }),
        buildProject({
          slug: 'draft',
          publication: 'draft',
        }),
        buildProject({
          slug: 'hidden',
          visibility: 'private',
        }),
      ],
    });
    const result = await getProjectComparison(deps, [
      'alpha',
      'draft',
      'hidden',
      'ghost',
    ]);
    expect(result.projects.map((p) => p.slug)).toEqual(['alpha']);
    expect(result.missingSlugs.sort()).toEqual(['draft', 'ghost', 'hidden']);
  });

  it('throws 404 when no requested project is public', async () => {
    const deps = makeDeps({ projects: [] });
    await expect(
      getProjectComparison(deps, ['nope-a', 'nope-b']),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('computes shared and unique technologies with normalization', async () => {
    const deps = makeDeps({
      projects: [
        buildProject({
          slug: 'alpha',
          technologies: [
            { name: 'TypeScript', category: 'backend' },
            { name: '  mongodb ', category: 'database' },
          ],
        }),
        buildProject({
          slug: 'beta',
          technologies: [
            { name: 'typescript', category: 'backend' },
            { name: 'MongoDB', category: 'database' },
            { name: 'React', category: 'frontend' },
          ],
        }),
        buildProject({
          slug: 'gamma',
          technologies: [{ name: 'Go', category: 'backend' }],
        }),
      ],
    });
    const result = await getProjectComparison(deps, ['alpha', 'beta', 'gamma']);
    // Shared = used by at least two of the compared projects.
    expect(result.sharedTechnologies).toEqual(['mongodb', 'TypeScript']);
    expect(result.uniqueTechnologies.alpha).toEqual([]);
    expect(result.uniqueTechnologies.beta).toEqual(['React']);
    expect(result.uniqueTechnologies.gamma).toEqual(['Go']);

    const two = await getProjectComparison(deps, ['alpha', 'beta']);
    expect(two.sharedTechnologies).toEqual(
      expect.arrayContaining(['TypeScript', 'mongodb']),
    );
    expect(two.uniqueTechnologies.alpha).toEqual([]);
    expect(two.uniqueTechnologies.beta).toEqual(['React']);
  });

  it('marks undocumented fields honestly', async () => {
    const deps = makeDeps({
      projects: [
        buildProject({ slug: 'alpha', approach: null, complexity: null }),
        buildProject({ slug: 'beta' }),
      ],
    });
    const result = await getProjectComparison(deps, ['alpha', 'beta']);
    const approach = field(result, 'development-approach');
    expect(approach.values.alpha).toEqual({
      value: null,
      status: 'not-documented',
    });
    expect(approach.values.beta?.status).toBe('available');

    const tours = field(result, 'guided-tours');
    expect(tours.values.alpha?.status).toBe('not-documented');
  });

  it('does not expose private architecture or documentation', async () => {
    const deps = makeDeps({
      projects: [
        buildProject({
          slug: 'alpha',
          architecture: {
            enabled: true,
            visibility: 'private',
            style: 'microservices',
            diagrams: [],
          },
          documentation: {
            enabled: true,
            visibility: 'private',
            groups: [
              {
                id: 'g',
                title: 'G',
                pages: [
                  {
                    id: 'p',
                    slug: 'intro',
                    title: 'Intro',
                    status: 'published',
                    visibility: 'public',
                    content: [],
                  },
                ],
              },
            ],
          },
        }),
        buildProject({ slug: 'beta' }),
      ],
    });
    const result = await getProjectComparison(deps, ['alpha', 'beta']);
    expect(field(result, 'architecture-style').values.alpha?.status).toBe(
      'unavailable',
    );
    expect(field(result, 'documentation').values.alpha?.status).toBe(
      'unavailable',
    );
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain('microservices');
    expect(serialized).not.toContain('Intro');
  });

  it('counts only public resources', async () => {
    const deps = makeDeps({
      projects: [buildProject({ slug: 'alpha' }), buildProject({ slug: 'beta' })],
      tours: [
        buildTour({ slug: 't1', projectSlug: 'alpha', title: 'Tour One' }),
        buildTour({
          slug: 't2',
          projectSlug: 'alpha',
          title: 'Draft Tour',
          status: 'draft',
        }),
        buildTour({
          slug: 't3',
          projectSlug: 'alpha',
          title: 'Private Tour',
          visibility: 'private',
        }),
      ],
      playgrounds: [
        buildPlayground({ slug: 'p1', projectSlug: 'alpha', title: 'PG One' }),
      ],
      paths: [
        buildPath({ slug: 'path-a', title: 'Path Alpha' }),
        buildPath({
          slug: 'path-b',
          title: 'Unrelated',
          sections: [
            {
              id: 's',
              title: 'S',
              order: 1,
              items: [
                {
                  id: 'i',
                  title: 'I',
                  type: 'project',
                  order: 1,
                  required: true,
                  resource: { type: 'project', projectSlug: 'someone-else' },
                },
              ],
            },
          ],
        }),
      ],
    });
    const result = await getProjectComparison(deps, ['alpha', 'beta']);
    expect(field(result, 'guided-tours').values.alpha?.value).toEqual([
      'Tour One',
    ]);
    expect(field(result, 'playgrounds').values.alpha?.value).toEqual([
      'PG One',
    ]);
    expect(field(result, 'learning-paths').values.alpha?.value).toEqual([
      'Path Alpha',
    ]);
    expect(field(result, 'guided-tours').values.beta?.status).toBe(
      'not-documented',
    );
  });
});
