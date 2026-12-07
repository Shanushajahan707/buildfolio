import type {
  ArchitectureDiagram,
  ArchitectureEdge,
  ArchitectureNode,
  ArchitectureNodeCategory,
  ArchitectureRelationshipType,
} from "@/types/architecture";

export interface ArchitectureTemplate {
  id: string;
  label: string;
  description: string;
  build: () => Pick<
    ArchitectureDiagram,
    | "title"
    | "description"
    | "type"
    | "nodes"
    | "edges"
    | "legend"
    | "flows"
    | "templateId"
  >;
}

function node(
  id: string,
  label: string,
  category: ArchitectureNodeCategory,
  x: number,
  y: number,
  extra?: Partial<ArchitectureNode>,
): ArchitectureNode {
  return {
    id,
    label,
    category,
    position: { x, y },
    visibility: "public",
    ...extra,
  };
}

function edge(
  id: string,
  source: string,
  target: string,
  type: ArchitectureRelationshipType,
  label?: string,
): ArchitectureEdge {
  return { id, source, target, type, direction: "forward", label };
}

const STARTER_NOTE =
  "Starter template — replace placeholder labels, technologies, and connections with your project's real architecture before publishing.";

export const ARCHITECTURE_TEMPLATES: ArchitectureTemplate[] = [
  {
    id: "three-tier",
    label: "Three-tier architecture",
    description: "Presentation, application, and data tiers.",
    build: () => ({
      title: "Three-tier architecture",
      description: STARTER_NOTE,
      type: "container",
      templateId: "three-tier",
      nodes: [
        node("client", "Client / Browser", "client", 420, 60, {
          description: "User-facing client application.",
        }),
        node("presentation", "Presentation tier", "frontend", 420, 220, {
          description: "UI layer that renders views and handles user input.",
        }),
        node("application", "Application tier", "backend", 420, 400, {
          description: "Business logic and API layer.",
        }),
        node("data", "Data tier", "database", 420, 560, {
          description: "Persistent storage accessed by the application tier.",
        }),
      ],
      edges: [
        edge("e-client-pres", "client", "presentation", "calls", "HTTP / HTTPS"),
        edge("e-pres-app", "presentation", "application", "calls", "API requests"),
        edge("e-app-data", "application", "data", "reads-from", "Queries"),
        edge("e-app-data-w", "application", "data", "writes-to", "Mutations"),
      ],
      legend: [
        { id: "legend-tier", label: "Architecture tier", color: "#38bdf8" },
      ],
    }),
  },
  {
    id: "clean-architecture",
    label: "Clean Architecture",
    description: "Entities, use cases, interface adapters, and frameworks.",
    build: () => ({
      title: "Clean Architecture",
      description: STARTER_NOTE,
      type: "component",
      templateId: "clean-architecture",
      nodes: [
        node("entities", "Entities", "custom", 200, 120, {
          description: "Core business objects and rules.",
        }),
        node("usecases", "Use cases", "service", 200, 300, {
          description: "Application business rules and workflows.",
        }),
        node("adapters", "Interface adapters", "backend", 620, 210, {
          description: "Controllers, presenters, and gateways.",
        }),
        node("frameworks", "Frameworks & drivers", "infrastructure", 620, 420, {
          description: "UI, database, and external interfaces.",
        }),
      ],
      edges: [
        edge("e-entities-uc", "entities", "usecases", "depends-on"),
        edge("e-uc-adapters", "usecases", "adapters", "calls"),
        edge("e-adapters-fw", "adapters", "frameworks", "depends-on"),
      ],
      legend: [
        { id: "legend-layer", label: "Dependency layer", color: "#a78bfa" },
      ],
    }),
  },
  {
    id: "microservices",
    label: "Microservices",
    description: "API gateway fronting independent services.",
    build: () => ({
      title: "Microservices",
      description: STARTER_NOTE,
      type: "container",
      templateId: "microservices",
      nodes: [
        node("client", "Client", "client", 420, 60),
        node("gateway", "API gateway", "infrastructure", 420, 200, {
          description: "Single entry point routing to services.",
        }),
        node("svc-a", "Service A", "service", 160, 400),
        node("svc-b", "Service B", "service", 420, 400),
        node("svc-c", "Service C", "service", 680, 400),
      ],
      edges: [
        edge("e-c-gw", "client", "gateway", "calls"),
        edge("e-gw-a", "gateway", "svc-a", "calls"),
        edge("e-gw-b", "gateway", "svc-b", "calls"),
        edge("e-gw-c", "gateway", "svc-c", "calls"),
      ],
      legend: [{ id: "legend-svc", label: "Deployable service", color: "#34d399" }],
    }),
  },
  {
    id: "event-driven",
    label: "Event-driven architecture",
    description: "Producers publish events consumed via a broker.",
    build: () => ({
      title: "Event-driven architecture",
      description: STARTER_NOTE,
      type: "data-flow",
      templateId: "event-driven",
      nodes: [
        node("producer", "Producer service", "service", 160, 200, {
          description: "Service that emits domain events.",
        }),
        node("broker", "Message broker", "queue", 420, 200, {
          description: "Topic / queue decoupling producers and consumers.",
        }),
        node("consumer-a", "Consumer A", "service", 680, 120),
        node("consumer-b", "Consumer B", "service", 680, 300),
      ],
      edges: [
        edge("e-pub", "producer", "broker", "publishes-to", "Event published"),
        edge("e-sub-a", "broker", "consumer-a", "subscribes-to"),
        edge("e-sub-b", "broker", "consumer-b", "subscribes-to"),
      ],
      legend: [{ id: "legend-event", label: "Event flow", color: "#fbbf24" }],
    }),
  },
  {
    id: "client-server",
    label: "Client-server",
    description: "Classic client, server, and database stack.",
    build: () => ({
      title: "Client-server architecture",
      description: STARTER_NOTE,
      type: "system-context",
      templateId: "client-server",
      nodes: [
        node("client", "Client", "client", 200, 210),
        node("server", "Server / API", "backend", 620, 210, {
          description: "Handles requests and business logic.",
        }),
        node("database", "Database", "database", 620, 420),
      ],
      edges: [
        edge("e-req", "client", "server", "calls", "Requests / responses"),
        edge("e-data", "server", "database", "reads-from"),
        edge("e-data-w", "server", "database", "writes-to"),
      ],
      legend: [{ id: "legend-cs", label: "Request path", color: "#38bdf8" }],
    }),
  },
  {
    id: "real-time",
    label: "Real-time communication",
    description: "WebSocket or SSE based real-time messaging.",
    build: () => ({
      title: "Real-time communication",
      description: STARTER_NOTE,
      type: "data-flow",
      templateId: "real-time",
      nodes: [
        node("client-a", "Client A", "client", 160, 140),
        node("client-b", "Client B", "client", 160, 380),
        node("ws", "Realtime server", "backend", 500, 260, {
          description: "Maintains persistent connections (WebSocket / SSE).",
        }),
        node("service", "Application service", "service", 820, 260),
      ],
      edges: [
        edge("e-ws-a", "client-a", "ws", "communicates-with", "WebSocket"),
        edge("e-ws-b", "client-b", "ws", "communicates-with", "WebSocket"),
        edge("e-ws-svc", "ws", "service", "calls"),
      ],
      legend: [{ id: "legend-rt", label: "Realtime channel", color: "#f472b6" }],
    }),
  },
  {
    id: "data-pipeline",
    label: "Data pipeline",
    description: "Ingest, process, and store data in stages.",
    build: () => ({
      title: "Data pipeline",
      description: STARTER_NOTE,
      type: "data-flow",
      templateId: "data-pipeline",
      nodes: [
        node("sources", "Data sources", "external", 120, 260),
        node("ingest", "Ingestion", "service", 380, 260, {
          description: "Collects and normalizes incoming data.",
        }),
        node("process", "Processing", "service", 640, 260, {
          description: "Transforms and validates data.",
        }),
        node("store", "Data store", "database", 880, 260),
      ],
      edges: [
        edge("e-ing", "sources", "ingest", "publishes-to", "Raw events"),
        edge("e-proc", "ingest", "process", "publishes-to", "Processed records"),
        edge("e-store", "process", "store", "writes-to"),
      ],
      legend: [{ id: "legend-pipe", label: "Pipeline stage", color: "#4ade80" }],
    }),
  },
  {
    id: "blank",
    label: "Blank diagram",
    description: "Start from an empty canvas.",
    build: () => ({
      title: "Untitled diagram",
      description: STARTER_NOTE,
      type: "custom",
      templateId: "blank",
      nodes: [],
      edges: [],
      legend: [],
    }),
  },
];
