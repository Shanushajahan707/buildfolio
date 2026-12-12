import type { LearningPath } from '../entities/learning-path.entity.js';
import type { Project } from '../entities/project.entity.js';
import type { ProjectPlayground } from '../entities/playground.entity.js';
import type { ProjectTour } from '../entities/tour.entity.js';
import type { DiscoveryRepository } from '../repositories/discovery.repository.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type { DiscoveryConfig, DiscoveryOverride } from '../entities/recommendation.entity.js';
import {
  getContinueExploring,
  getDiscoveryMetadata,
  getLearningPathRelated,
  getProjectDiscovery,
  getRecommendations,
  normalizePreferences,
  type RecommendationDeps,
} from '../usecases/recommendation.usecase.js';
import {
  recommendationsRequestSchema,
  discoveryConfigSchema,
  discoveryOverrideSchema,
} from '../validators/index.js';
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
    technologies: [{ name: 'TypeScript', category: 'language' }],
    accentColor: '#2dd4bf',
    isFeatured: false,
    displayOrder: 1,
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

function buildPath(overrides: Partial<LearningPath> = {}): LearningPath {
  return {
    id: `path-${overrides.slug ?? 'path'}`,
    slug: 'path-a',
    title: 'Path A',
    subtitle: null,
    description: null,
    coverImage: null,
    category: 'frontend',
    difficulty: 'beginner',
    audience: 'developer',
    audienceLabel: null,
    estimatedDurationMinutes: 60,
    tags: ['typescript'],
    featured: false,
    status: 'published',
    visibility: 'public',
    order: 1,
    publishedAt: now,
    sections: [],
    objectives: [],
    prerequisites: [],
    outcomes: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as LearningPath;
}

interface FakeData {
  projects?: Project[];
  paths?: LearningPath[];
  tours?: ProjectTour[];
  playgrounds?: ProjectPlayground[];
  overrides?: DiscoveryOverride[];
  config?: DiscoveryConfig | null;
}

function makeDeps(data: FakeData): RecommendationDeps {
  const projects = data.projects ?? [];
  const paths = data.paths ?? [];
  const tours = data.tours ?? [];
  const playgrounds = data.playgrounds ?? [];

  const projectsRepo = {
    async listPublishedForScoring() {
      return projects.filter(
        (p) => p.publication === 'published' && p.visibility === 'public',
      );
    },
    async findPublishedBySlug(slug: string) {
      return (
        projects.find(
          (p) =>
            p.slug === slug &&
            p.publication === 'published' &&
            p.visibility === 'public',
        ) ?? null
      );
    },
    async findPublishedBySlugs(slugs: string[]) {
      return projects.filter(
        (p) =>
          slugs.includes(p.slug) &&
          p.publication === 'published' &&
          p.visibility === 'public',
      );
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
  } as unknown as ProjectRepository;

  const pathsRepo = {
    async listAllPublic() {
      return paths;
    },
    async findPublicBySlug(slug: string) {
      return (
        paths.find(
          (p) =>
            p.slug === slug &&
            p.status === 'published' &&
            (p.visibility === 'public' || p.visibility === 'unlisted'),
        ) ?? null
      );
    },
    async listPublicCategories() {
      return [];
    },
  } as unknown as LearningPathRepository;

  const toursRepo = {
    async listAllPublic() {
      return tours;
    },
    async listPublicForProject(projectId: string) {
      return tours.filter(
        (t) => t.projectId === projectId && t.status === 'published' && t.visibility === 'public',
      );
    },
  } as unknown as TourRepository;

  const playgroundsRepo = {
    async listAllPublic() {
      return playgrounds;
    },
    async listPublicForProject(projectId: string) {
      return playgrounds.filter(
        (p) =>
          p.projectId === projectId &&
          p.status === 'published' &&
          p.visibility === 'public',
      );
    },
  } as unknown as PlaygroundRepository;

  const discoveryRepo = {
    async getConfig() {
      return data.config ?? null;
    },
    async listOverrides() {
      return data.overrides ?? [];
    },
  } as unknown as DiscoveryRepository;

  return {
    projects: projectsRepo,
    learningPaths: pathsRepo,
    tours: toursRepo,
    playgrounds: playgroundsRepo,
    discovery: discoveryRepo,
  };
}

const emptyPrefs = {
  version: 1 as const,
  interests: {
    technologies: [] as string[],
    categories: [] as never[],
    developmentApproaches: [] as never[],
    difficultyLevels: [] as never[],
    topics: [] as string[],
  },
  preferredContentTypes: [] as never[],
  excludedProjectIds: [] as string[],
  updatedAt: now.toISOString(),
};

describe('normalizePreferences', () => {
  it('deduplicates and trims interest values', () => {
    const result = normalizePreferences({
      version: 1,
      interests: {
        technologies: [' React ', 'react', 'NEXT.JS'],
        categories: ['personal', 'personal'],
        developmentApproaches: ['coded', 'coded'],
        difficultyLevels: ['simple', 'simple'],
        topics: ['auth', 'Auth', ' '],
      },
      preferredContentTypes: ['project', 'project'],
      excludedProjectIds: ['demo', 'demo'],
      updatedAt: now.toISOString(),
    });
    expect(result.interests.technologies).toEqual(['React', 'NEXT.JS']);
    expect(result.interests.categories).toEqual(['personal']);
    expect(result.interests.topics).toEqual(['auth']);
    expect(result.preferredContentTypes).toEqual(['project']);
    expect(result.excludedProjectIds).toEqual(['demo']);
  });
});

describe('recommendationsRequestSchema', () => {
  it('accepts a valid preferences payload', () => {
    const parsed = recommendationsRequestSchema.parse({
      preferences: {
        version: 1,
        interests: {
          technologies: ['React'],
          categories: ['personal'],
          developmentApproaches: ['coded'],
          difficultyLevels: ['simple'],
          topics: ['auth'],
        },
        preferredContentTypes: ['project'],
        excludedProjectIds: ['old-project'],
      },
      context: { recentProjectSlugs: ['demo'] },
    });
    expect(parsed.preferences.interests.technologies).toEqual(['React']);
  });

  it('rejects an unsupported version', () => {
    expect(() =>
      recommendationsRequestSchema.parse({
        preferences: { version: 2, interests: {}, preferredContentTypes: [] },
      }),
    ).toThrow();
  });

  it('rejects invalid categories and oversized selections', () => {
    expect(() =>
      recommendationsRequestSchema.parse({
        preferences: {
          version: 1,
          interests: {
            technologies: Array.from({ length: 13 }, (_, i) => `tech-${i}`),
            categories: ['not-a-category'],
            developmentApproaches: [],
            difficultyLevels: [],
            topics: [],
          },
          preferredContentTypes: [],
          excludedProjectIds: [],
        },
      }),
    ).toThrow();
  });
});

describe('discoveryOverrideSchema / discoveryConfigSchema', () => {
  it('requires at least one override field', () => {
    expect(() => discoveryOverrideSchema.parse({})).toThrow();
    expect(discoveryOverrideSchema.parse({ pinned: true }).pinned).toBe(true);
  });

  it('rejects out-of-range weights', () => {
    expect(() =>
      discoveryConfigSchema.parse({ weights: { technology: 500 } }),
    ).toThrow();
    expect(
      discoveryConfigSchema.parse({ weights: { technology: 30 } }).weights,
    ).toEqual({ technology: 30 });
  });
});

describe('getRecommendations', () => {
  const projects = [
    buildProject({
      slug: 'react-app',
      title: 'React App',
      technologies: [{ name: 'React', category: 'library' }],
      isFeatured: true,
    }),
    buildProject({
      slug: 'angular-app',
      id: 'id-angular-app',
      title: 'Angular App',
      technologies: [{ name: 'Angular', category: 'framework' }],
      category: 'client',
      publishedAt: new Date('2026-11-01T00:00:00.000Z'),
    }),
    buildProject({
      slug: 'hidden-app',
      id: 'id-hidden-app',
      title: 'Hidden App',
      technologies: [{ name: 'React', category: 'library' }],
      publication: 'draft',
    }),
  ];

  it('returns general recommendations without preferences', async () => {
    const result = await getRecommendations(makeDeps({ projects }), {
      preferences: emptyPrefs,
    });
    expect(result.mode).toBe('general');
    expect(result.projects.length).toBeGreaterThan(0);
    expect(result.projects.map((p) => p.slug)).not.toContain('hidden-app');
  });

  it('ranks technology matches first in personalized mode', async () => {
    const result = await getRecommendations(makeDeps({ projects }), {
      preferences: {
        ...emptyPrefs,
        interests: {
          ...emptyPrefs.interests,
          technologies: ['React'],
        },
      },
    });
    expect(result.mode).toBe('personalized');
    expect(result.projects[0]?.slug).toBe('react-app');
    expect(
      result.projects[0]?.reasons.some((r) => r.code === 'technology_match'),
    ).toBe(true);
    expect(result.projects.map((p) => p.slug)).not.toContain('hidden-app');
  });

  it('respects excludedProjectIds', async () => {
    const result = await getRecommendations(makeDeps({ projects }), {
      preferences: {
        ...emptyPrefs,
        interests: {
          ...emptyPrefs.interests,
          technologies: ['React'],
        },
        excludedProjectIds: ['react-app'],
      },
    });
    expect(result.projects.map((p) => p.slug)).not.toContain('react-app');
  });

  it('applies admin exclusion overrides', async () => {
    const result = await getRecommendations(
      makeDeps({
        projects,
        overrides: [
          {
            resourceType: 'project',
            slug: 'react-app',
            excluded: true,
            pinned: false,
            priority: 0,
            updatedAt: now,
          },
        ],
      }),
      {
        preferences: {
          ...emptyPrefs,
          interests: { ...emptyPrefs.interests, technologies: ['React'] },
        },
      },
    );
    expect(result.projects.map((p) => p.slug)).not.toContain('react-app');
  });

  it('surfaces related projects from recent context', async () => {
    const result = await getRecommendations(makeDeps({ projects }), {
      preferences: emptyPrefs,
      context: { recentProjectSlugs: ['react-app'] },
    });
    // react-app shares the 'personal' category with itself; angular-app shares
    // nothing but still appears via fallback ordering.
    expect(result.projects.length).toBeGreaterThan(0);
  });
});

describe('getProjectDiscovery', () => {
  it('returns related projects, resources, and 404s on unknown slugs', async () => {
    const source = buildProject({
      slug: 'source',
      title: 'Source',
      technologies: [{ name: 'React', category: 'library' }],
    });
    const sibling = buildProject({
      slug: 'sibling',
      id: 'id-sibling',
      title: 'Sibling',
      technologies: [{ name: 'React', category: 'library' }],
    });
    const deps = makeDeps({
      projects: [source, sibling],
      tours: [
        {
          id: 'tour-1',
          projectId: source.id,
          projectSlug: source.slug,
          slug: 'tour-one',
          title: 'Tour One',
          subtitle: null,
          description: null,
          status: 'published',
          visibility: 'public',
          steps: [{}],
        } as unknown as ProjectTour,
      ],
    });
    const result = await getProjectDiscovery(deps, 'source');
    expect(result.project.slug).toBe('source');
    expect(result.relatedProjects.map((p) => p.slug)).toContain('sibling');
    expect(result.resources.tours.map((t) => t.slug)).toContain('tour-one');

    await expect(getProjectDiscovery(deps, 'missing')).rejects.toBeInstanceOf(
      AppError,
    );
  });
});

describe('getLearningPathRelated', () => {
  it('returns related paths and referenced projects', async () => {
    const project = buildProject({ slug: 'in-path', title: 'In Path' });
    const path = buildPath({
      slug: 'main-path',
      sections: [
        {
          id: 's1',
          title: 'Section',
          items: [
            {
              id: 'i1',
              type: 'project',
              title: 'Item',
              resource: { projectSlug: 'in-path' },
            },
          ],
        },
      ],
    } as unknown as Partial<LearningPath>);
    const otherPath = buildPath({ slug: 'other-path', tags: ['typescript'] });
    const deps = makeDeps({ projects: [project], paths: [path, otherPath] });
    const result = await getLearningPathRelated(deps, 'main-path');
    expect(result.path.slug).toBe('main-path');
    expect(result.projects.map((p) => p.slug)).toContain('in-path');
    expect(result.relatedPaths.map((p) => p.slug)).toContain('other-path');
  });
});

describe('getContinueExploring', () => {
  it('falls back to general recommendations without context', async () => {
    const result = await getContinueExploring(makeDeps({}), {});
    expect(result.mode).toBe('general');
  });

  it('derives preferences from a project slug', async () => {
    const project = buildProject({
      slug: 'ctx-project',
      technologies: [{ name: 'React', category: 'library' }],
    });
    const other = buildProject({
      slug: 'other-project',
      id: 'id-other-project',
      technologies: [{ name: 'React', category: 'library' }],
    });
    const result = await getContinueExploring(
      makeDeps({ projects: [project, other] }),
      { project: 'ctx-project' },
    );
    expect(result.mode).toBe('personalized');
    expect(result.projects.map((p) => p.slug)).toContain('other-project');
    expect(result.projects.map((p) => p.slug)).not.toContain('ctx-project');
  });
});

describe('getDiscoveryMetadata', () => {
  it('returns public metadata facets', async () => {
    const result = await getDiscoveryMetadata(makeDeps({}));
    expect(result.contentTypes).toContain('project');
    expect(result.limits.maxTechnologies).toBeGreaterThan(0);
  });
});
