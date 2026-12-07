import { fireEvent, render, screen } from "@testing-library/react";
import {
  buildAdjacency,
  diagramBounds,
  edgeEndpoints,
  nodeHeight,
  toViewerDiagram,
} from "@/components/architecture/diagram-model";
import { DiagramViewer } from "@/components/architecture/DiagramViewer";
import { emptyDocBlock } from "@/components/admin/docs/DocBlockEditor";
import { DocBlocks } from "@/components/docs/DocBlocks";
import { ARCHITECTURE_TEMPLATES } from "@/components/admin/architecture/architecture-templates";
import type { ArchitectureDiagram, ArchitectureNode } from "@/types/architecture";
import type { DocBlock } from "@/types/documentation";

function makeNode(
  id: string,
  label: string,
  x: number,
  y: number,
  extra?: Partial<ArchitectureNode>,
): ArchitectureNode {
  return {
    id,
    label,
    category: "service",
    position: { x, y },
    visibility: "public",
    ...extra,
  };
}

const diagram: ArchitectureDiagram = {
  id: "d1",
  slug: "system-context",
  title: "System context",
  type: "system-context",
  visibility: "public",
  nodes: [
    makeNode("user", "User", 100, 100, { category: "user" }),
    makeNode("api", "API server", 400, 100, {
      category: "backend",
      technology: "Node.js",
      description: "Handles requests",
    }),
    makeNode("db", "Postgres", 400, 300, {
      category: "database",
      fields: [
        { name: "id", type: "ObjectId", primaryKey: true },
        { name: "email", type: "string", required: true },
      ],
    }),
  ],
  edges: [
    {
      id: "e1",
      source: "user",
      target: "api",
      type: "calls",
      direction: "forward",
      label: "HTTPS",
    },
    {
      id: "e2",
      source: "api",
      target: "db",
      type: "reads-from",
      direction: "bidirectional",
    },
  ],
  legend: [{ id: "l1", label: "Service", color: "#a78bfa" }],
  annotations: [{ id: "a1", text: "Entry point", nodeId: "api" }],
};

describe("diagram-model", () => {
  it("normalizes admin diagram payloads", () => {
    const viewer = toViewerDiagram(diagram);
    expect(viewer.nodes).toHaveLength(3);
    expect(viewer.nodes[1]).toMatchObject({
      id: "api",
      label: "API server",
      technology: "Node.js",
      x: 400,
    });
    expect(viewer.edges[0]).toMatchObject({ source: "user", target: "api" });
    expect(viewer.legend).toHaveLength(1);
    expect(viewer.annotations[0]?.nodeId).toBe("api");
  });

  it("builds adjacency for connected-node highlighting", () => {
    const viewer = toViewerDiagram(diagram);
    const adjacency = buildAdjacency(viewer.edges);
    expect(adjacency.neighbors.get("api")).toEqual(
      new Set(["user", "db"]),
    );
    expect(adjacency.edgesByNode.get("user")).toEqual(new Set(["e1"]));
  });

  it("respects edge direction and database node sizing", () => {
    const viewer = toViewerDiagram({ ...diagram, type: "database-relationship" });
    const nodeById = new Map(viewer.nodes.map((node) => [node.id, node]));
    const forward = edgeEndpoints(viewer.edges[0]!, nodeById, true);
    expect(forward?.x1).toBe(100);
    expect(forward?.x2).toBe(400);
    const backward = edgeEndpoints(
      { ...viewer.edges[0]!, direction: "backward" },
      nodeById,
      true,
    );
    expect(backward?.x1).toBe(400);
    const dbNode = viewer.nodes.find((node) => node.id === "db")!;
    expect(nodeHeight(dbNode, true)).toBeGreaterThan(64);
  });

  it("returns default bounds for empty diagrams", () => {
    const viewer = toViewerDiagram({ ...diagram, nodes: [], edges: [] });
    expect(diagramBounds(viewer)).toEqual({
      x: 0,
      y: 0,
      width: 800,
      height: 500,
    });
  });
});

describe("DiagramViewer", () => {
  it("renders nodes with accessible names and controls", () => {
    render(<DiagramViewer diagram={diagram} />);
    expect(
      screen.getByRole("button", { name: /API server/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Postgres/ }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Zoom in")).toBeInTheDocument();
    expect(screen.getByLabelText("Fit to screen")).toBeInTheDocument();
    expect(screen.getByLabelText("Reset view")).toBeInTheDocument();
    expect(screen.getByLabelText("Search diagram nodes")).toBeInTheDocument();
  });

  it("opens a detail panel on node selection and closes it", () => {
    render(<DiagramViewer diagram={diagram} />);
    fireEvent.click(screen.getByRole("button", { name: /API server/ }));
    const panel = screen.getByLabelText("Details for API server");
    expect(panel).toBeInTheDocument();
    expect(screen.getByText("Handles requests")).toBeInTheDocument();
    expect(screen.getAllByText("Node.js").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByLabelText("Close node details"));
    expect(
      screen.queryByLabelText("Details for API server"),
    ).not.toBeInTheDocument();
  });

  it("dims non-matching nodes through search", () => {
    render(<DiagramViewer diagram={diagram} />);
    fireEvent.change(screen.getByLabelText("Search diagram nodes"), {
      target: { value: "postgres" },
    });
    const match = screen.getByRole("button", { name: /Postgres/ });
    const miss = screen.getByRole("button", { name: /API server/ });
    expect(match.className).not.toContain("opacity-30");
    expect(miss.className).toContain("opacity-30");
  });

  it("toggles the legend", () => {
    render(<DiagramViewer diagram={diagram} />);
    fireEvent.click(screen.getByLabelText("Show legend"));
    expect(screen.getByText("Service")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Hide legend"));
    expect(screen.queryByText("Service")).not.toBeInTheDocument();
  });
});

describe("architecture templates", () => {
  it("produces editable diagrams with valid internal references", () => {
    for (const template of ARCHITECTURE_TEMPLATES) {
      const built = template.build();
      const ids = new Set(built.nodes.map((node) => node.id));
      for (const edge of built.edges) {
        expect(ids.has(edge.source)).toBe(true);
        expect(ids.has(edge.target)).toBe(true);
      }
      const diagramIds = new Set(built.nodes.map((node) => node.id));
      for (const flow of built.flows ?? []) {
        for (const step of flow.steps) {
          expect(diagramIds.has(step.nodeId)).toBe(true);
        }
      }
    }
  });
});

describe("documentation integration", () => {
  it("creates an architecture-diagram doc block", () => {
    const block = emptyDocBlock("architecture-diagram");
    expect(block.type).toBe("architecture-diagram");
    if (block.type === "architecture-diagram") {
      expect(block.diagramSlug).toBe("");
    }
  });

  it("renders a link card for resolvable diagrams and a fallback otherwise", () => {
    const blocks: DocBlock[] = [
      { id: "b1", type: "architecture-diagram", diagramSlug: "system-context" },
      { id: "b2", type: "architecture-diagram", diagramSlug: "missing" },
    ];
    render(
      <DocBlocks
        blocks={blocks}
        projectSlug="demo"
        diagrams={[
          {
            id: "d1",
            slug: "system-context",
            title: "System context",
            description: "Overview",
            type: "system-context",
            order: 0,
            visibility: "public",
            nodeCount: 3,
            edgeCount: 2,
            flowCount: 0,
          },
        ]}
      />,
    );
    const link = screen.getByRole("link", { name: /System context/ });
    expect(link).toHaveAttribute(
      "href",
      "/projects/demo/architecture/system-context",
    );
    expect(
      screen.getByText("Architecture diagram reference unavailable."),
    ).toBeInTheDocument();
  });
});
