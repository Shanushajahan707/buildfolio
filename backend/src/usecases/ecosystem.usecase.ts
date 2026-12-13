import type { Project } from '../entities/project.entity.js';
import type { ArchitectureStyle } from '../entities/architecture.entity.js';
import {
  ECOSYSTEM_LIMITS,
  ECOSYSTEM_SHARED_TECH_BONUS,
  ECOSYSTEM_SHARED_TECH_BONUS_CAP,
  ECOSYSTEM_TYPE_WEIGHTS,
  type EcosystemFilters,
  type EcosystemNode,
  type EcosystemRelationshipType,
  type EcosystemSharedAttributes,
  type ProjectRelationship,
} from '../entities/ecosystem.entity.js';
import type {
  EcosystemGraphDto,
  EcosystemNodeDto,
  EcosystemProjectDto,
  EcosystemRelationshipDto,
} from '../entities/public.dto.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import { AppError } from '../utils/app-error.js';

/**
 * Phase 27 — deterministic project relationship engine.
 *
 * Every edge is derived exclusively from structured public metadata already
 * stored on the project (technologies, category, approach, complexity,
 * public architecture style). Scores are pure functions of that metadata —
 * no AI, no stored relationships, no randomness.
 */

// ----- small in-memory cache (public GET data, short TTL) -----

interface CacheEntry {
  expiresAt: number;
  value: unknown;
}

const graphCache = new Map<string, CacheEntry>();

export function clearEcosystemCache(): void {
  graphCache.clear();
}

async function cached<T>(key: string, produce: () => Promise<T>): Promise<T> {
  const hit = graphCache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.value as T;
  }
  const value = await produce();
  if (graphCache.size >= ECOSYSTEM_LIMITS.maxCacheEntries) {
    const oldest = graphCache.keys().next().value;
    if (oldest !== undefined) graphCache.delete(oldest);
  }
  graphCache.set(key, {
    expiresAt: Date.now() + ECOSYSTEM_LIMITS.cacheTtlMs,
    value,
  });
  return value;
}

// ----- helpers -----

function normalizeTechName(name: string): string {
  return name.trim().toLowerCase();
}

function humanize(value: string): string {
  return value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function publicArchitectureStyle(project: Project): ArchitectureStyle | null {
  const profile = project.architecture;
  if (!profile?.enabled || profile.visibility === 'private') {
    return null;
  }
  return profile.style ?? null;
}

/** Deterministic node ordering: featured first, then newest, then slug. */
function compareNodes(a: Project, b: Project): number {
  if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
  const aDate = a.publishedAt?.getTime() ?? a.createdAt.getTime();
  const bDate = b.publishedAt?.getTime() ?? b.createdAt.getTime();
  if (bDate !== aDate) return bDate - aDate;
  return a.slug.localeCompare(b.slug);
}

function projectMatchesFilters(project: Project, filters: EcosystemFilters): boolean {
  if (filters.category && project.category !== filters.category) return false;
  if (filters.approach && project.approach !== filters.approach) return false;
  if (filters.complexity && project.complexity !== filters.complexity) {
    return false;
  }
  if (filters.technology) {
    const wanted = normalizeTechName(filters.technology);
    const has = project.technologies.some(
      (tech) => normalizeTechName(tech.name) === wanted,
    );
    if (!has) return false;
  }
  return true;
}

interface PairComputation {
  types: EcosystemRelationshipType[];
  strength: number;
  shared: EcosystemSharedAttributes;
  explanation: string;
}

const TYPE_ORDER: EcosystemRelationshipType[] = [
  'shared-technology',
  'same-category',
  'shared-architecture',
  'same-approach',
  'similar-complexity',
];

function computePair(a: Project, b: Project): PairComputation | null {
  const types: EcosystemRelationshipType[] = [];
  const shared: EcosystemSharedAttributes = {};
  const explanationParts: string[] = [];
  let score = 0;

  // ----- shared technology (case-insensitive, deduped per project) -----
  const aTech = new Map<string, string>();
  for (const tech of a.technologies) {
    const key = normalizeTechName(tech.name);
    if (key && !aTech.has(key)) aTech.set(key, tech.name.trim());
  }
  const sharedTech: string[] = [];
  const seenShared = new Set<string>();
  for (const tech of b.technologies) {
    const key = normalizeTechName(tech.name);
    const displayA = aTech.get(key);
    if (key && displayA && !seenShared.has(key)) {
      seenShared.add(key);
      sharedTech.push(displayA);
    }
  }
  if (sharedTech.length > 0) {
    types.push('shared-technology');
    const bonus = Math.min(
      sharedTech.length,
      ECOSYSTEM_SHARED_TECH_BONUS_CAP,
    );
    score +=
      ECOSYSTEM_TYPE_WEIGHTS['shared-technology'] +
      bonus * ECOSYSTEM_SHARED_TECH_BONUS;
    shared.technologies = [...sharedTech].sort((x, y) => x.localeCompare(y));
    const shown = sharedTech.slice(0, 3);
    const rest = sharedTech.length - shown.length;
    explanationParts.push(
      `Both projects use ${shown.join(', ')}${rest > 0 ? ` and ${rest} more` : ''}`,
    );
  }

  // ----- same category -----
  if (a.category === b.category) {
    types.push('same-category');
    score += ECOSYSTEM_TYPE_WEIGHTS['same-category'];
    shared.category = a.category;
    explanationParts.push(`Both are ${humanize(a.category)} projects`);
  }

  // ----- same development approach -----
  if (a.approach && b.approach && a.approach === b.approach) {
    types.push('same-approach');
    score += ECOSYSTEM_TYPE_WEIGHTS['same-approach'];
    shared.approach = a.approach;
    explanationParts.push(
      `Both were built with a ${humanize(a.approach)} approach`,
    );
  }

  // ----- similar complexity (only when both documented and equal) -----
  if (a.complexity && b.complexity && a.complexity === b.complexity) {
    types.push('similar-complexity');
    score += ECOSYSTEM_TYPE_WEIGHTS['similar-complexity'];
    shared.complexity = a.complexity;
    explanationParts.push(`Both have ${a.complexity} complexity`);
  }

  // ----- shared public architecture style -----
  const aStyle = publicArchitectureStyle(a);
  const bStyle = publicArchitectureStyle(b);
  if (aStyle && bStyle && aStyle === bStyle) {
    types.push('shared-architecture');
    score += ECOSYSTEM_TYPE_WEIGHTS['shared-architecture'];
    shared.architectureStyle = aStyle;
    explanationParts.push(`Both use a ${humanize(aStyle)} architecture`);
  }

  if (types.length === 0) return null;

  types.sort(
    (x, y) =>
      ECOSYSTEM_TYPE_WEIGHTS[y] - ECOSYSTEM_TYPE_WEIGHTS[x] ||
      TYPE_ORDER.indexOf(x) - TYPE_ORDER.indexOf(y),
  );

  return {
    types,
    strength: Math.min(100, score),
    shared,
    explanation: explanationParts.join('; '),
  };
}

function relationshipId(aSlug: string, bSlug: string): string {
  return aSlug <= bSlug ? `${aSlug}::${bSlug}` : `${bSlug}::${aSlug}`;
}

interface ComputedGraph {
  nodes: EcosystemNode[];
  relationships: ProjectRelationship[];
  totalProjects: number;
}

function computeGraph(
  projects: Project[],
  filters: EcosystemFilters,
): ComputedGraph {
  const filtered = projects
    .filter((project) => projectMatchesFilters(project, filters))
    .sort(compareNodes);

  const relationships: ProjectRelationship[] = [];
  for (let i = 0; i < filtered.length; i += 1) {
    const a = filtered[i]!;
    for (let j = i + 1; j < filtered.length; j += 1) {
      const b = filtered[j]!;
      const pair = computePair(a, b);
      if (!pair || pair.strength < ECOSYSTEM_LIMITS.minScore) continue;
      relationships.push({
        id: relationshipId(a.slug, b.slug),
        sourceSlug: a.slug,
        targetSlug: b.slug,
        types: pair.types,
        type: pair.types[0]!,
        strength: pair.strength,
        sharedAttributes: pair.shared,
        explanation: pair.explanation,
      });
    }
  }

  // Relationship-type filter narrows edges, then nodes to their endpoints.
  let activeRelationships = relationships;
  if (filters.relationship) {
    activeRelationships = relationships.filter((rel) =>
      rel.types.includes(filters.relationship!),
    );
  }

  const degreeBySlug = new Map<string, number>();
  for (const rel of activeRelationships) {
    degreeBySlug.set(rel.sourceSlug, (degreeBySlug.get(rel.sourceSlug) ?? 0) + 1);
    degreeBySlug.set(rel.targetSlug, (degreeBySlug.get(rel.targetSlug) ?? 0) + 1);
  }

  const relationshipFiltered = filters.relationship !== undefined;
  const nodes: EcosystemNode[] = filtered
    .filter(
      (project) =>
        !relationshipFiltered || (degreeBySlug.get(project.slug) ?? 0) > 0,
    )
    .map((project) => ({
      slug: project.slug,
      title: project.title,
      tagline: project.tagline,
      category: project.category,
      accentColor: project.accentColor,
      isFeatured: project.isFeatured,
      technologies: project.technologies,
      approach: project.approach ?? null,
      complexity: project.complexity ?? null,
      architectureStyle: publicArchitectureStyle(project),
      href: `/projects/${project.slug}`,
      degree: degreeBySlug.get(project.slug) ?? 0,
    }));

  activeRelationships.sort(
    (a, b) => b.strength - a.strength || a.id.localeCompare(b.id),
  );

  return {
    nodes,
    relationships: activeRelationships,
    totalProjects: filtered.length,
  };
}

function toNodeDto(node: EcosystemNode): EcosystemNodeDto {
  return { ...node };
}

function toRelationshipDto(rel: ProjectRelationship): EcosystemRelationshipDto {
  return {
    id: rel.id,
    sourceSlug: rel.sourceSlug,
    targetSlug: rel.targetSlug,
    types: [...rel.types],
    type: rel.type,
    strength: rel.strength,
    sharedAttributes: { ...rel.sharedAttributes },
    explanation: rel.explanation,
  };
}

async function loadScoredProjects(
  projects: ProjectRepository,
): Promise<Project[]> {
  return projects.listPublishedForScoring();
}

export async function getEcosystemGraph(
  projects: ProjectRepository,
  filters: EcosystemFilters,
): Promise<EcosystemGraphDto> {
  const key = `graph:${JSON.stringify(filters)}`;
  return cached(key, async () => {
    const all = await loadScoredProjects(projects);
    const graph = computeGraph(all, filters);

    const truncated =
      graph.nodes.length > ECOSYSTEM_LIMITS.maxNodes ||
      graph.relationships.length > ECOSYSTEM_LIMITS.maxEdges;
    const nodes = graph.nodes.slice(0, ECOSYSTEM_LIMITS.maxNodes);
    const nodeSlugs = new Set(nodes.map((node) => node.slug));
    const relationships = graph.relationships
      .filter(
        (rel) =>
          nodeSlugs.has(rel.sourceSlug) && nodeSlugs.has(rel.targetSlug),
      )
      .slice(0, ECOSYSTEM_LIMITS.maxEdges)
      .map(toRelationshipDto);

    // Recompute degrees against the bounded edge set so the UI reflects what
    // is actually rendered.
    const degreeBySlug = new Map<string, number>();
    for (const rel of relationships) {
      degreeBySlug.set(rel.sourceSlug, (degreeBySlug.get(rel.sourceSlug) ?? 0) + 1);
      degreeBySlug.set(rel.targetSlug, (degreeBySlug.get(rel.targetSlug) ?? 0) + 1);
    }

    return {
      nodes: nodes.map((node) => ({
        ...toNodeDto(node),
        degree: degreeBySlug.get(node.slug) ?? 0,
      })),
      relationships,
      meta: {
        totalProjects: graph.totalProjects,
        nodeCount: nodes.length,
        relationshipCount: relationships.length,
        truncated,
        maxNodes: ECOSYSTEM_LIMITS.maxNodes,
        maxRelationships: ECOSYSTEM_LIMITS.maxEdges,
      },
    };
  });
}

export async function getEcosystemProject(
  projects: ProjectRepository,
  slug: string,
): Promise<EcosystemProjectDto> {
  return cached(`project:${slug}`, async () => {
    const all = await loadScoredProjects(projects);
    const graph = computeGraph(all, {});
    const node = graph.nodes.find((entry) => entry.slug === slug);
    if (!node) {
      throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
    }

    const incident = graph.relationships
      .filter(
        (rel) => rel.sourceSlug === slug || rel.targetSlug === slug,
      )
      .sort(
        (a, b) =>
          b.strength - a.strength ||
          a.id.localeCompare(b.id),
      )
      .slice(0, ECOSYSTEM_LIMITS.relatedPerProject)
      .map(toRelationshipDto);

    const neighborSlugs = new Set<string>();
    for (const rel of incident) {
      neighborSlugs.add(
        rel.sourceSlug === slug ? rel.targetSlug : rel.sourceSlug,
      );
    }
    const connectedProjects = graph.nodes
      .filter((entry) => neighborSlugs.has(entry.slug))
      .map(toNodeDto);

    return {
      node: toNodeDto(node),
      relationships: incident,
      connectedProjects,
    };
  });
}
