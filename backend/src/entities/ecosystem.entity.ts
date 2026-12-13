import type { ArchitectureStyle } from './architecture.entity.js';
import type {
  ProjectApproach,
  ProjectCategory,
  ProjectComplexity,
  ProjectTechnology,
} from './project.entity.js';

/**
 * Phase 27 — project relationship graph & ecosystem explorer.
 *
 * Relationships are computed deterministically from existing public project
 * metadata. Nothing is stored: the graph is derived on read from published +
 * public projects only.
 */

export const ECOSYSTEM_RELATIONSHIP_TYPES = [
  'shared-technology',
  'same-category',
  'same-approach',
  'similar-complexity',
  'shared-architecture',
] as const;
export type EcosystemRelationshipType =
  (typeof ECOSYSTEM_RELATIONSHIP_TYPES)[number];

export const ECOSYSTEM_LIMITS = {
  /** Maximum project nodes returned in a single graph response. */
  maxNodes: 48,
  /** Maximum relationship edges returned in a single graph response. */
  maxEdges: 240,
  /** Minimum combined strength for a pair to produce an edge. */
  minScore: 20,
  /** Relationships returned for a single-project detail view. */
  relatedPerProject: 12,
  /** In-memory response cache TTL. */
  cacheTtlMs: 60_000,
  /** Maximum cached graph responses. */
  maxCacheEntries: 50,
} as const;

/** Scoring weights per relationship type (pre-clamp, summed per pair). */
export const ECOSYSTEM_TYPE_WEIGHTS: Record<EcosystemRelationshipType, number> = {
  'shared-technology': 30,
  'same-category': 25,
  'shared-architecture': 20,
  'same-approach': 20,
  'similar-complexity': 15,
};

/** Extra strength per shared technology, capped. */
export const ECOSYSTEM_SHARED_TECH_BONUS = 6;
export const ECOSYSTEM_SHARED_TECH_BONUS_CAP = 5;

export interface EcosystemSharedAttributes {
  technologies?: string[];
  category?: ProjectCategory;
  approach?: ProjectApproach;
  complexity?: ProjectComplexity;
  architectureStyle?: ArchitectureStyle;
}

export interface ProjectRelationship {
  /** Deterministic id: `${sourceSlug}::${targetSlug}` (slugs sorted). */
  id: string;
  sourceSlug: string;
  targetSlug: string;
  /** All matched relationship types, strongest first. */
  types: EcosystemRelationshipType[];
  /** Strongest matched type. */
  type: EcosystemRelationshipType;
  /** Combined deterministic score, clamped to 0–100. */
  strength: number;
  sharedAttributes: EcosystemSharedAttributes;
  explanation: string;
}

export interface EcosystemNode {
  slug: string;
  title: string;
  tagline: string;
  category: ProjectCategory;
  accentColor: string;
  isFeatured: boolean;
  technologies: ProjectTechnology[];
  approach: ProjectApproach | null;
  complexity: ProjectComplexity | null;
  architectureStyle: ArchitectureStyle | null;
  href: string;
  /** Number of relationships this node participates in. */
  degree: number;
}

export interface EcosystemFilters {
  category?: ProjectCategory | undefined;
  technology?: string | undefined;
  approach?: ProjectApproach | undefined;
  complexity?: ProjectComplexity | undefined;
  relationship?: EcosystemRelationshipType | undefined;
}
