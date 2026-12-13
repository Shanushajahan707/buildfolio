import type { Project } from '../entities/project.entity.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import {
  clearEcosystemCache,
  getEcosystemGraph,
  getEcosystemProject,
} from '../usecases/ecosystem.usecase.js';
import {
  ecosystemGraphQuerySchema,
  parseOrThrow,
} from '../validators/index.js';
import { AppError } from '../utils/app-error.js';
import { ECOSYSTEM_LIMITS } from '../entities/ecosystem.entity.js';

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

function makeRepo(projects: Project[]) {
  const calls = { count: 0 };
  const repo = {
    async listPublishedForScoring() {
      calls.count += 1;
      // Mirrors the real repository contract: published + public only.
      return projects.filter(
        (p) => p.publication === 'published' && p.visibility === 'public',
      );
    },
  } as unknown as ProjectRepository;
  return { repo, calls };
}

beforeEach(() => {
  clearEcosystemCache();
});

describe('ecosystemGraphQuerySchema', () => {
  it('accepts empty and fully populated filters', () => {
    expect(parseOrThrow(ecosystemGraphQuerySchema, {})).toEqual({});
    expect(
      parseOrThrow(ecosystemGraphQuerySchema, {
        category: 'personal',
        technology: 'TypeScript',
        approach: 'coded',
        complexity: 'moderate',
        relationship: 'shared-technology',
      }),
    ).toEqual({
      category: 'personal',
      technology: 'TypeScript',
      approach: 'coded',
      complexity: 'moderate',
      relationship: 'shared-technology',
    });
  });

  it('rejects invalid enum values', () => {
    expect(() =>
      parseOrThrow(ecosystemGraphQuerySchema, { category: 'nope' }),
    ).toThrow(AppError);
    expect(() =>
      parseOrThrow(ecosystemGraphQuerySchema, {
        relationship: 'knows-about',
      }),
    ).toThrow(AppError);
    expect(() =>
      parseOrThrow(ecosystemGraphQuerySchema, { approach: 'vibes' }),
    ).toThrow(AppError);
  });
});

describe('getEcosystemGraph', () => {
  it('creates a shared-technology edge with explanation and strength', async () => {
    const { repo } = makeRepo([
      buildProject({ slug: 'alpha', technologies: [{ name: 'React', category: 'frontend' }] }),
      buildProject({ slug: 'beta', technologies: [{ name: 'react', category: 'frontend' }] }),
      buildProject({
        slug: 'gamma',
        category: 'client',
        approach: 'hybrid',
        complexity: 'advanced',
        technologies: [{ name: 'Go', category: 'backend' }],
      }),
    ]);

    const graph = await getEcosystemGraph(repo, {});
    expect(graph.nodes).toHaveLength(3);
    expect(graph.relationships).toHaveLength(1);

    const edge = graph.relationships[0]!;
    expect(edge.sourceSlug).toBe('alpha');
    expect(edge.targetSlug).toBe('beta');
    expect(edge.types).toContain('shared-technology');
    expect(edge.type).toBe('shared-technology');
    expect(edge.sharedAttributes.technologies).toEqual(['React']);
    expect(edge.explanation).toContain('React');
    expect(edge.strength).toBeGreaterThanOrEqual(ECOSYSTEM_LIMITS.minScore);
    expect(edge.strength).toBeLessThanOrEqual(100);
  });

  it('emits a single edge per pair even when multiple signals match', async () => {
    const shared = {
      category: 'personal' as const,
      approach: 'coded' as const,
      complexity: 'moderate' as const,
      technologies: [{ name: 'Node.js', category: 'backend' as const }],
    };
    const { repo } = makeRepo([
      buildProject({ slug: 'alpha', ...shared }),
      buildProject({ slug: 'beta', ...shared }),
    ]);

    const graph = await getEcosystemGraph(repo, {});
    expect(graph.relationships).toHaveLength(1);
    const edge = graph.relationships[0]!;
    expect(edge.types).toEqual(
      expect.arrayContaining([
        'shared-technology',
        'same-category',
        'same-approach',
        'similar-complexity',
      ]),
    );
    expect(edge.types[0]).toBe('shared-technology');
    expect(edge.explanation).toContain('Personal');
    expect(edge.explanation).toContain('Coded');
  });

  it('matches architecture style only for enabled, non-private profiles', async () => {
    const arch = (visibility: 'public' | 'private') => ({
      enabled: true,
      visibility,
      style: 'microservices' as const,
      diagrams: [],
    });
    const { repo } = makeRepo([
      buildProject({
        slug: 'alpha',
        category: 'client',
        technologies: [{ name: 'Rust', category: 'backend' }],
        architecture: arch('public'),
      }),
      buildProject({
        slug: 'beta',
        category: 'client',
        technologies: [{ name: 'Zig', category: 'backend' }],
        architecture: arch('public'),
      }),
      buildProject({
        slug: 'gamma',
        category: 'client',
        technologies: [{ name: 'Ada', category: 'backend' }],
        architecture: arch('private'),
      }),
    ]);

    const graph = await getEcosystemGraph(repo, {});
    const alphaBeta = graph.relationships.find(
      (rel) =>
        (rel.sourceSlug === 'alpha' && rel.targetSlug === 'beta') ||
        (rel.sourceSlug === 'beta' && rel.targetSlug === 'alpha'),
    );
    expect(alphaBeta?.types).toContain('shared-architecture');
    expect(alphaBeta?.sharedAttributes.architectureStyle).toBe('microservices');

    const gammaEdges = graph.relationships.filter(
      (rel) => rel.sourceSlug === 'gamma' || rel.targetSlug === 'gamma',
    );
    for (const rel of gammaEdges) {
      expect(rel.types).not.toContain('shared-architecture');
    }
  });

  it('does not create an edge for complexity alone below the threshold', async () => {
    const { repo } = makeRepo([
      buildProject({
        slug: 'alpha',
        category: 'client',
        technologies: [{ name: 'C', category: 'backend' }],
        approach: 'vibe-coded',
        complexity: 'simple',
      }),
      buildProject({
        slug: 'beta',
        category: 'learning',
        technologies: [{ name: 'D', category: 'backend' }],
        approach: 'hybrid',
        complexity: 'simple',
      }),
    ]);

    const graph = await getEcosystemGraph(repo, {});
    expect(graph.relationships).toHaveLength(0);
    expect(graph.nodes).toHaveLength(2);
    expect(graph.nodes.every((node) => node.degree === 0)).toBe(true);
  });

  it('is deterministic across calls and independent of input order', async () => {
    const projects = [
      buildProject({ slug: 'alpha', technologies: [{ name: 'React', category: 'frontend' }] }),
      buildProject({ slug: 'beta', technologies: [{ name: 'React', category: 'frontend' }] }),
      buildProject({ slug: 'gamma', technologies: [{ name: 'Vue', category: 'frontend' }] }),
    ];
    const first = await getEcosystemGraph(makeRepo(projects).repo, {});
    clearEcosystemCache();
    const second = await getEcosystemGraph(
      makeRepo([...projects].reverse()).repo,
      {},
    );
    expect(second.relationships.map((r) => r.id)).toEqual(
      first.relationships.map((r) => r.id),
    );
    expect(second.nodes.map((n) => n.slug)).toEqual(
      first.nodes.map((n) => n.slug),
    );
  });

  it('applies category, technology, approach and complexity filters', async () => {
    const { repo } = makeRepo([
      buildProject({ slug: 'alpha', category: 'personal' }),
      buildProject({ slug: 'beta', category: 'client', approach: 'hybrid' }),
      buildProject({ slug: 'gamma', category: 'client', complexity: 'advanced' }),
    ]);

    const byCategory = await getEcosystemGraph(repo, { category: 'client' });
    expect(byCategory.nodes.map((n) => n.slug).sort()).toEqual([
      'beta',
      'gamma',
    ]);

    const byApproach = await getEcosystemGraph(repo, { approach: 'hybrid' });
    expect(byApproach.nodes.map((n) => n.slug)).toEqual(['beta']);

    const byComplexity = await getEcosystemGraph(repo, {
      complexity: 'advanced',
    });
    expect(byComplexity.nodes.map((n) => n.slug)).toEqual(['gamma']);

    const byTech = await getEcosystemGraph(repo, { technology: 'typescript' });
    expect(byTech.nodes).toHaveLength(3);
    const byMissingTech = await getEcosystemGraph(repo, {
      technology: 'Kubernetes',
    });
    expect(byMissingTech.nodes).toHaveLength(0);
  });

  it('filters edges and nodes by relationship type', async () => {
    const { repo } = makeRepo([
      buildProject({
        slug: 'alpha',
        technologies: [{ name: 'React', category: 'frontend' }],
      }),
      buildProject({
        slug: 'beta',
        technologies: [{ name: 'React', category: 'frontend' }],
      }),
      buildProject({
        slug: 'gamma',
        category: 'client',
        technologies: [{ name: 'Rust', category: 'backend' }],
      }),
    ]);

    const graph = await getEcosystemGraph(repo, {
      relationship: 'shared-technology',
    });
    expect(graph.relationships).toHaveLength(1);
    expect(graph.nodes.map((n) => n.slug).sort()).toEqual(['alpha', 'beta']);
    for (const rel of graph.relationships) {
      expect(rel.types).toContain('shared-technology');
    }
  });

  it('bounds nodes and edges and reports truncation', async () => {
    const projects = Array.from({ length: 60 }, (_, index) =>
      buildProject({
        slug: `proj-${String(index).padStart(3, '0')}`,
        technologies: [{ name: 'SharedLib', category: 'backend' }],
      }),
    );
    const { repo } = makeRepo(projects);

    const graph = await getEcosystemGraph(repo, {});
    expect(graph.meta.totalProjects).toBe(60);
    expect(graph.nodes.length).toBeLessThanOrEqual(ECOSYSTEM_LIMITS.maxNodes);
    expect(graph.relationships.length).toBeLessThanOrEqual(
      ECOSYSTEM_LIMITS.maxEdges,
    );
    expect(graph.meta.truncated).toBe(true);
    // Every rendered edge connects rendered nodes.
    const slugs = new Set(graph.nodes.map((n) => n.slug));
    for (const rel of graph.relationships) {
      expect(slugs.has(rel.sourceSlug)).toBe(true);
      expect(slugs.has(rel.targetSlug)).toBe(true);
    }
  });

  it('caches graph responses', async () => {
    const { repo, calls } = makeRepo([
      buildProject({ slug: 'alpha' }),
      buildProject({ slug: 'beta' }),
    ]);
    await getEcosystemGraph(repo, {});
    await getEcosystemGraph(repo, {});
    expect(calls.count).toBe(1);
    clearEcosystemCache();
    await getEcosystemGraph(repo, {});
    expect(calls.count).toBe(2);
  });
});

describe('getEcosystemProject', () => {
  it('returns the node with incident relationships and connected projects', async () => {
    const { repo } = makeRepo([
      buildProject({
        slug: 'alpha',
        technologies: [{ name: 'React', category: 'frontend' }],
      }),
      buildProject({
        slug: 'beta',
        technologies: [{ name: 'React', category: 'frontend' }],
      }),
      buildProject({
        slug: 'gamma',
        category: 'client',
        approach: 'hybrid',
        complexity: 'advanced',
      }),
    ]);

    const detail = await getEcosystemProject(repo, 'alpha');
    expect(detail.node.slug).toBe('alpha');
    expect(detail.relationships).toHaveLength(1);
    expect(detail.relationships[0]!.targetSlug).toBe('beta');
    expect(detail.connectedProjects.map((n) => n.slug)).toEqual(['beta']);
  });

  it('returns relationships sorted by strength descending', async () => {
    const { repo } = makeRepo([
      buildProject({
        slug: 'alpha',
        technologies: [{ name: 'React', category: 'frontend' }],
      }),
      buildProject({
        slug: 'beta',
        technologies: [{ name: 'React', category: 'frontend' }],
      }),
      buildProject({
        slug: 'gamma',
        category: 'personal',
        technologies: [{ name: 'Vue', category: 'frontend' }],
      }),
    ]);

    const detail = await getEcosystemProject(repo, 'alpha');
    expect(detail.relationships.length).toBeGreaterThanOrEqual(2);
    const strengths = detail.relationships.map((r) => r.strength);
    expect([...strengths].sort((a, b) => b - a)).toEqual(strengths);
  });

  it('throws 404 for unknown or non-public slugs', async () => {
    const { repo } = makeRepo([
      buildProject({ slug: 'alpha' }),
      buildProject({
        slug: 'hidden',
        visibility: 'private',
        publication: 'draft',
      }),
    ]);
    await expect(getEcosystemProject(repo, 'missing')).rejects.toMatchObject({
      statusCode: 404,
    });
    await expect(getEcosystemProject(repo, 'hidden')).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
