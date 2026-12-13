import type {
  ProjectApproach,
  ProjectCategory,
  ProjectComplexity,
  ProjectTechnology,
} from "./project";

export const ECOSYSTEM_RELATIONSHIP_TYPES = [
  "shared-technology",
  "same-category",
  "same-approach",
  "similar-complexity",
  "shared-architecture",
] as const;
export type EcosystemRelationshipType =
  (typeof ECOSYSTEM_RELATIONSHIP_TYPES)[number];

export const ECOSYSTEM_RELATIONSHIP_LABELS: Record<
  EcosystemRelationshipType,
  string
> = {
  "shared-technology": "Shared technology",
  "same-category": "Same category",
  "same-approach": "Same approach",
  "similar-complexity": "Similar complexity",
  "shared-architecture": "Shared architecture",
};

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
  architectureStyle: string | null;
  href: string;
  degree: number;
}

export interface EcosystemSharedAttributes {
  technologies?: string[];
  category?: ProjectCategory;
  approach?: ProjectApproach;
  complexity?: ProjectComplexity;
  architectureStyle?: string;
}

export interface EcosystemRelationship {
  id: string;
  sourceSlug: string;
  targetSlug: string;
  types: EcosystemRelationshipType[];
  type: EcosystemRelationshipType;
  strength: number;
  sharedAttributes: EcosystemSharedAttributes;
  explanation: string;
}

export interface EcosystemGraphMeta {
  totalProjects: number;
  nodeCount: number;
  relationshipCount: number;
  truncated: boolean;
  maxNodes: number;
  maxRelationships: number;
}

export interface EcosystemGraph {
  nodes: EcosystemNode[];
  relationships: EcosystemRelationship[];
  meta: EcosystemGraphMeta;
}

export interface EcosystemProjectDetail {
  node: EcosystemNode;
  relationships: EcosystemRelationship[];
  connectedProjects: EcosystemNode[];
}

export interface EcosystemFilters {
  category?: ProjectCategory;
  technology?: string;
  approach?: ProjectApproach;
  complexity?: ProjectComplexity;
  relationship?: EcosystemRelationshipType;
}
