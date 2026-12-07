import type { ProjectComplexity, ProjectGalleryItem } from './project.entity.js';
import type { DocVisibility } from './documentation.entity.js';

export const ARCHITECTURE_STYLES = [
  'three-tier',
  'clean-architecture',
  'microservices',
  'event-driven',
  'client-server',
  'real-time',
  'data-pipeline',
  'serverless',
  'monolith',
  'custom',
] as const;
export type ArchitectureStyle = (typeof ARCHITECTURE_STYLES)[number];

export const ARCHITECTURE_DIAGRAM_TYPES = [
  'system-context',
  'container',
  'component',
  'sequence',
  'data-flow',
  'deployment',
  'database-relationship',
  'custom',
] as const;
export type ArchitectureDiagramType = (typeof ARCHITECTURE_DIAGRAM_TYPES)[number];

export const ARCHITECTURE_NODE_CATEGORIES = [
  'external',
  'user',
  'client',
  'frontend',
  'backend',
  'service',
  'database',
  'queue',
  'cache',
  'storage',
  'infrastructure',
  'security',
  'custom',
] as const;
export type ArchitectureNodeCategory =
  (typeof ARCHITECTURE_NODE_CATEGORIES)[number];

export const ARCHITECTURE_RELATIONSHIP_TYPES = [
  'communicates-with',
  'depends-on',
  'reads-from',
  'writes-to',
  'publishes-to',
  'subscribes-to',
  'contains',
  'calls',
  'custom',
] as const;
export type ArchitectureRelationshipType =
  (typeof ARCHITECTURE_RELATIONSHIP_TYPES)[number];

export const ARCHITECTURE_EDGE_DIRECTIONS = [
  'forward',
  'backward',
  'bidirectional',
] as const;
export type ArchitectureEdgeDirection =
  (typeof ARCHITECTURE_EDGE_DIRECTIONS)[number];

export const ARCHITECTURE_CARDINALITIES = [
  'one-to-one',
  'one-to-many',
  'many-to-many',
] as const;
export type ArchitectureCardinality =
  (typeof ARCHITECTURE_CARDINALITIES)[number];

export type JsonMetadataValue =
  | string
  | number
  | boolean
  | null
  | JsonMetadataValue[]
  | { [key: string]: JsonMetadataValue };

export interface ArchitectureNodeField {
  name: string;
  type: string;
  required?: boolean | undefined;
  primaryKey?: boolean | undefined;
  references?: string | undefined;
}

export interface ArchitectureNodePosition {
  x: number;
  y: number;
}

export interface ArchitectureNode {
  id: string;
  label: string;
  description?: string | undefined;
  category: ArchitectureNodeCategory;
  technology?: string | undefined;
  icon?: string | undefined;
  image?: ProjectGalleryItem | undefined;
  position: ArchitectureNodePosition;
  metadata?: { [key: string]: JsonMetadataValue } | undefined;
  docPageSlug?: string | undefined;
  apiEndpointId?: string | undefined;
  fields?: ArchitectureNodeField[] | undefined;
  visibility: DocVisibility;
}

export interface ArchitectureEdge {
  id: string;
  source: string;
  target: string;
  label?: string | undefined;
  type: ArchitectureRelationshipType;
  direction: ArchitectureEdgeDirection;
  animated?: boolean | undefined;
  description?: string | undefined;
  cardinality?: ArchitectureCardinality | undefined;
}

export interface ArchitectureLegendItem {
  id: string;
  label: string;
  color?: string | undefined;
  description?: string | undefined;
}

export interface ArchitectureAnnotation {
  id: string;
  text: string;
  nodeId?: string | undefined;
}

export interface ArchitectureFlowStep {
  nodeId: string;
  edgeId?: string | undefined;
  explanation: string;
}

export interface ArchitectureFlow {
  id: string;
  title: string;
  description?: string | undefined;
  steps: ArchitectureFlowStep[];
}

export interface ArchitectureDiagram {
  id: string;
  slug: string;
  title: string;
  description?: string | undefined;
  type: ArchitectureDiagramType;
  order?: number | undefined;
  visibility: DocVisibility;
  templateId?: string | undefined;
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  legend?: ArchitectureLegendItem[] | undefined;
  annotations?: ArchitectureAnnotation[] | undefined;
  flows?: ArchitectureFlow[] | undefined;
}

export interface ArchitectureProfile {
  enabled: boolean;
  title?: string | undefined;
  summary?: string | undefined;
  description?: string | undefined;
  style?: ArchitectureStyle | undefined;
  complexity?: ProjectComplexity | undefined;
  lastUpdated?: string | null | undefined;
  visibility: DocVisibility;
  diagrams: ArchitectureDiagram[];
}
