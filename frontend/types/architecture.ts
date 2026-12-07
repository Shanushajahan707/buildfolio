import type { DocVisibility, JsonValue } from "@/types/documentation";
import type { ProjectComplexity, ProjectGalleryItem } from "@/types/project";

export type ArchitectureStyle =
  | "three-tier"
  | "clean-architecture"
  | "microservices"
  | "event-driven"
  | "client-server"
  | "real-time"
  | "data-pipeline"
  | "serverless"
  | "monolith"
  | "custom";

export type ArchitectureDiagramType =
  | "system-context"
  | "container"
  | "component"
  | "sequence"
  | "data-flow"
  | "deployment"
  | "database-relationship"
  | "custom";

export type ArchitectureNodeCategory =
  | "external"
  | "user"
  | "client"
  | "frontend"
  | "backend"
  | "service"
  | "database"
  | "queue"
  | "cache"
  | "storage"
  | "infrastructure"
  | "security"
  | "custom";

export type ArchitectureRelationshipType =
  | "communicates-with"
  | "depends-on"
  | "reads-from"
  | "writes-to"
  | "publishes-to"
  | "subscribes-to"
  | "contains"
  | "calls"
  | "custom";

export type ArchitectureEdgeDirection = "forward" | "backward" | "bidirectional";
export type ArchitectureCardinality = "one-to-one" | "one-to-many" | "many-to-many";

export type ArchitectureMetadataValue = JsonValue;

export interface ArchitectureNodeField {
  name: string;
  type: string;
  required?: boolean;
  primaryKey?: boolean;
  references?: string;
}

export interface ArchitectureNode {
  id: string;
  label: string;
  description?: string;
  category: ArchitectureNodeCategory;
  technology?: string;
  icon?: string;
  image?: ProjectGalleryItem;
  position: { x: number; y: number };
  metadata?: Record<string, ArchitectureMetadataValue>;
  docPageSlug?: string;
  apiEndpointId?: string;
  fields?: ArchitectureNodeField[];
  visibility: DocVisibility;
}

export interface ArchitectureEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  type: ArchitectureRelationshipType;
  direction: ArchitectureEdgeDirection;
  animated?: boolean;
  description?: string;
  cardinality?: ArchitectureCardinality;
}

export interface ArchitectureLegendItem {
  id: string;
  label: string;
  color?: string;
  description?: string;
}

export interface ArchitectureAnnotation {
  id: string;
  text: string;
  nodeId?: string;
}

export interface ArchitectureFlowStep {
  nodeId: string;
  edgeId?: string;
  explanation: string;
}

export interface ArchitectureFlow {
  id: string;
  title: string;
  description?: string;
  steps: ArchitectureFlowStep[];
}

export interface ArchitectureDiagram {
  id: string;
  slug: string;
  title: string;
  description?: string;
  type: ArchitectureDiagramType;
  order?: number;
  visibility: DocVisibility;
  templateId?: string;
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  legend?: ArchitectureLegendItem[];
  annotations?: ArchitectureAnnotation[];
  flows?: ArchitectureFlow[];
}

export interface ArchitectureProfile {
  enabled: boolean;
  title?: string;
  summary?: string;
  description?: string;
  style?: ArchitectureStyle;
  complexity?: ProjectComplexity;
  lastUpdated?: string | null;
  visibility: DocVisibility;
  diagrams: ArchitectureDiagram[];
}

// ---- Public API DTOs (mirror backend public.dto.ts) ----

export interface PublicArchitectureOverview {
  title: string | null;
  summary: string | null;
  description: string | null;
  style: ArchitectureStyle | null;
  complexity: ProjectComplexity | null;
  lastUpdated: string | null;
  visibility: DocVisibility;
}

export interface PublicArchitectureDiagramSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: ArchitectureDiagramType;
  order: number | null;
  visibility: DocVisibility;
  nodeCount: number;
  edgeCount: number;
  flowCount: number;
}

export interface PublicArchitectureIndex {
  projectSlug: string;
  projectTitle: string;
  overview: PublicArchitectureOverview;
  diagrams: PublicArchitectureDiagramSummary[];
}

export interface PublicArchitectureNode {
  id: string;
  label: string;
  description: string | null;
  category: ArchitectureNodeCategory;
  technology: string | null;
  icon: string | null;
  image: ProjectGalleryItem | null;
  position: { x: number; y: number };
  metadata: Record<string, ArchitectureMetadataValue> | null;
  docPageSlug: string | null;
  apiEndpointId: string | null;
  fields: ArchitectureNodeField[] | null;
  visibility: DocVisibility;
}

export interface PublicArchitectureEdge {
  id: string;
  source: string;
  target: string;
  label: string | null;
  type: ArchitectureRelationshipType;
  direction: ArchitectureEdgeDirection;
  animated: boolean;
  description: string | null;
  cardinality: ArchitectureCardinality | null;
}

export interface PublicArchitectureLegendItem {
  id: string;
  label: string;
  color: string | null;
  description: string | null;
}

export interface PublicArchitectureAnnotation {
  id: string;
  text: string;
  nodeId: string | null;
}

export interface PublicArchitectureFlowStep {
  nodeId: string;
  edgeId: string | null;
  explanation: string;
}

export interface PublicArchitectureFlow {
  id: string;
  title: string;
  description: string | null;
  steps: PublicArchitectureFlowStep[];
}

export interface PublicArchitectureDiagram {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: ArchitectureDiagramType;
  order: number | null;
  visibility: DocVisibility;
  nodes: PublicArchitectureNode[];
  edges: PublicArchitectureEdge[];
  legend: PublicArchitectureLegendItem[];
  annotations: PublicArchitectureAnnotation[];
  flows: PublicArchitectureFlow[];
}

export interface PublicArchitectureDiagramPage {
  projectSlug: string;
  projectTitle: string;
  overview: PublicArchitectureOverview;
  diagram: PublicArchitectureDiagram;
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

export const ARCHITECTURE_STYLE_OPTIONS: { value: ArchitectureStyle; label: string }[] = [
  { value: "three-tier", label: "Three-tier" },
  { value: "clean-architecture", label: "Clean Architecture" },
  { value: "microservices", label: "Microservices" },
  { value: "event-driven", label: "Event-driven" },
  { value: "client-server", label: "Client-server" },
  { value: "real-time", label: "Real-time" },
  { value: "data-pipeline", label: "Data pipeline" },
  { value: "serverless", label: "Serverless" },
  { value: "monolith", label: "Monolith" },
  { value: "custom", label: "Custom" },
];

export const ARCHITECTURE_DIAGRAM_TYPE_OPTIONS: {
  value: ArchitectureDiagramType;
  label: string;
}[] = [
  { value: "system-context", label: "System context" },
  { value: "container", label: "Container" },
  { value: "component", label: "Component" },
  { value: "sequence", label: "Sequence" },
  { value: "data-flow", label: "Data flow" },
  { value: "deployment", label: "Deployment" },
  { value: "database-relationship", label: "Database relationship" },
  { value: "custom", label: "Custom" },
];

export const ARCHITECTURE_NODE_CATEGORY_OPTIONS: {
  value: ArchitectureNodeCategory;
  label: string;
}[] = [
  { value: "external", label: "External system" },
  { value: "user", label: "User / actor" },
  { value: "client", label: "Client" },
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "service", label: "Service" },
  { value: "database", label: "Database" },
  { value: "queue", label: "Queue / topic" },
  { value: "cache", label: "Cache" },
  { value: "storage", label: "Storage" },
  { value: "infrastructure", label: "Infrastructure" },
  { value: "security", label: "Security" },
  { value: "custom", label: "Custom" },
];

export const ARCHITECTURE_RELATIONSHIP_OPTIONS: {
  value: ArchitectureRelationshipType;
  label: string;
}[] = [
  { value: "communicates-with", label: "Communicates with" },
  { value: "depends-on", label: "Depends on" },
  { value: "reads-from", label: "Reads from" },
  { value: "writes-to", label: "Writes to" },
  { value: "publishes-to", label: "Publishes to" },
  { value: "subscribes-to", label: "Subscribes to" },
  { value: "contains", label: "Contains" },
  { value: "calls", label: "Calls" },
  { value: "custom", label: "Custom" },
];

export const ARCHITECTURE_DIRECTION_OPTIONS: {
  value: ArchitectureEdgeDirection;
  label: string;
}[] = [
  { value: "forward", label: "Source → target" },
  { value: "backward", label: "Target → source" },
  { value: "bidirectional", label: "Bidirectional" },
];

export const ARCHITECTURE_CARDINALITY_OPTIONS: {
  value: ArchitectureCardinality;
  label: string;
}[] = [
  { value: "one-to-one", label: "One-to-one" },
  { value: "one-to-many", label: "One-to-many" },
  { value: "many-to-many", label: "Many-to-many" },
];
