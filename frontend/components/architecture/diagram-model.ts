import type {
  ArchitectureDiagram,
  ArchitectureEdge,
  ArchitectureNode,
  ArchitectureNodeCategory,
  PublicArchitectureDiagram,
  PublicArchitectureEdge,
  PublicArchitectureNode,
} from "@/types/architecture";

/** Normalized node shape shared by admin and public diagram payloads. */
export interface ViewerNode {
  id: string;
  label: string;
  description: string | null;
  category: ArchitectureNodeCategory;
  technology: string | null;
  icon: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  x: number;
  y: number;
  fields: { name: string; type: string; required?: boolean; primaryKey?: boolean; references?: string }[] | null;
  docPageSlug: string | null;
  apiEndpointId: string | null;
}

export interface ViewerEdge {
  id: string;
  source: string;
  target: string;
  label: string | null;
  type: string;
  direction: string;
  animated: boolean;
  description: string | null;
  cardinality: string | null;
}

export interface ViewerLegendItem {
  id: string;
  label: string;
  color: string | null;
  description: string | null;
}

export interface ViewerAnnotation {
  id: string;
  text: string;
  nodeId: string | null;
}

export interface ViewerFlowStep {
  nodeId: string;
  edgeId: string | null;
  explanation: string;
}

export interface ViewerFlow {
  id: string;
  title: string;
  description: string | null;
  steps: ViewerFlowStep[];
}

export interface ViewerDiagram {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: string;
  nodes: ViewerNode[];
  edges: ViewerEdge[];
  legend: ViewerLegendItem[];
  annotations: ViewerAnnotation[];
  flows: ViewerFlow[];
}

const NODE_WIDTH = 200;
const NODE_HEIGHT = 64;
const DB_ROW_HEIGHT = 20;
const DB_HEADER_HEIGHT = 30;

export function nodeHeight(node: ViewerNode, isDb: boolean): number {
  if (isDb && node.fields && node.fields.length > 0) {
    return DB_HEADER_HEIGHT + node.fields.length * DB_ROW_HEIGHT + 8;
  }
  return NODE_HEIGHT;
}

export function nodeWidth(node: ViewerNode, isDb: boolean): number {
  return isDb ? 240 : NODE_WIDTH;
}

function toViewerNode(node: ArchitectureNode | PublicArchitectureNode): ViewerNode {
  const publicNode = node as PublicArchitectureNode;
  const adminNode = node as ArchitectureNode;
  return {
    id: node.id,
    label: node.label,
    description: node.description ?? null,
    category: node.category,
    technology: node.technology ?? null,
    icon: node.icon ?? null,
    imageUrl: node.image?.url ?? null,
    imageAlt: node.image?.alt ?? node.label,
    x: node.position.x,
    y: node.position.y,
    fields: node.fields ?? null,
    docPageSlug: publicNode.docPageSlug ?? adminNode.docPageSlug ?? null,
    apiEndpointId: publicNode.apiEndpointId ?? adminNode.apiEndpointId ?? null,
  };
}

function toViewerEdge(edge: ArchitectureEdge | PublicArchitectureEdge): ViewerEdge {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label ?? null,
    type: edge.type,
    direction: edge.direction,
    animated: "animated" in edge ? edge.animated === true : false,
    description: edge.description ?? null,
    cardinality: edge.cardinality ?? null,
  };
}

export function toViewerDiagram(
  diagram: ArchitectureDiagram | PublicArchitectureDiagram,
): ViewerDiagram {
  return {
    id: diagram.id,
    slug: diagram.slug,
    title: diagram.title,
    description: diagram.description ?? null,
    type: diagram.type,
    nodes: diagram.nodes.map(toViewerNode),
    edges: diagram.edges.map(toViewerEdge),
    legend: (diagram.legend ?? []).map((item) => ({
      id: item.id,
      label: item.label,
      color: item.color ?? null,
      description: item.description ?? null,
    })),
    annotations: (diagram.annotations ?? []).map((item) => ({
      id: item.id,
      text: item.text,
      nodeId: item.nodeId ?? null,
    })),
    flows: (diagram.flows ?? []).map((flow) => ({
      id: flow.id,
      title: flow.title,
      description: flow.description ?? null,
      steps: flow.steps.map((step) => ({
        nodeId: step.nodeId,
        edgeId: step.edgeId ?? null,
        explanation: step.explanation,
      })),
    })),
  };
}

export interface DiagramBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

const PADDING = 60;

export function diagramBounds(diagram: ViewerDiagram): DiagramBounds {
  if (diagram.nodes.length === 0) {
    return { x: 0, y: 0, width: 800, height: 500 };
  }
  const isDb = diagram.type === "database-relationship";
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const node of diagram.nodes) {
    const w = nodeWidth(node, isDb);
    const h = nodeHeight(node, isDb);
    minX = Math.min(minX, node.x - w / 2);
    minY = Math.min(minY, node.y);
    maxX = Math.max(maxX, node.x + w / 2);
    maxY = Math.max(maxY, node.y + h);
  }
  return {
    x: minX - PADDING,
    y: minY - PADDING,
    width: maxX - minX + PADDING * 2,
    height: maxY - minY + PADDING * 2,
  };
}

export const CATEGORY_COLORS: Record<ArchitectureNodeCategory, string> = {
  external: "#94a3b8",
  user: "#f59e0b",
  client: "#38bdf8",
  frontend: "#2dd4bf",
  backend: "#818cf8",
  service: "#a78bfa",
  database: "#34d399",
  queue: "#f472b6",
  cache: "#fbbf24",
  storage: "#94a3b8",
  infrastructure: "#fb923c",
  security: "#ef4444",
  custom: "#94a3b8",
};

export const CATEGORY_LABELS: Record<ArchitectureNodeCategory, string> = {
  external: "External system",
  user: "User / actor",
  client: "Client",
  frontend: "Frontend",
  backend: "Backend",
  service: "Service",
  database: "Database",
  queue: "Queue / topic",
  cache: "Cache",
  storage: "Storage",
  infrastructure: "Infrastructure",
  security: "Security",
  custom: "Custom",
};

export interface Adjacency {
  /** nodeId -> set of connected nodeIds */
  neighbors: Map<string, Set<string>>;
  /** nodeId -> set of edgeIds touching it */
  edgesByNode: Map<string, Set<string>>;
}

export function buildAdjacency(edges: ViewerEdge[]): Adjacency {
  const neighbors = new Map<string, Set<string>>();
  const edgesByNode = new Map<string, Set<string>>();
  const link = (map: Map<string, Set<string>>, key: string, value: string) => {
    const set = map.get(key) ?? new Set<string>();
    set.add(value);
    map.set(key, set);
  };
  for (const edge of edges) {
    link(neighbors, edge.source, edge.target);
    link(neighbors, edge.target, edge.source);
    link(edgesByNode, edge.source, edge.id);
    link(edgesByNode, edge.target, edge.id);
  }
  return { neighbors, edgesByNode };
}

/** Edge endpoints adjusted for direction semantics. */
export function edgeEndpoints(
  edge: ViewerEdge,
  nodeById: Map<string, ViewerNode>,
  isDb: boolean,
): { x1: number; y1: number; x2: number; y2: number } | null {
  const source = nodeById.get(edge.source);
  const target = nodeById.get(edge.target);
  if (!source || !target) return null;
  const s = { x: source.x, y: source.y + nodeHeight(source, isDb) / 2 };
  const t = { x: target.x, y: target.y + nodeHeight(target, isDb) / 2 };
  if (edge.direction === "backward") {
    return { x1: t.x, y1: t.y, x2: s.x, y2: s.y };
  }
  return { x1: s.x, y1: s.y, x2: t.x, y2: t.y };
}
