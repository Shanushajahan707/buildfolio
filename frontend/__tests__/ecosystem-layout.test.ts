import { layoutEcosystemGraph, layoutOrigin } from "../lib/ecosystem-layout";
import type {
  EcosystemNode,
  EcosystemRelationship,
} from "../types/ecosystem";

function node(slug: string): EcosystemNode {
  return {
    slug,
    title: slug,
    tagline: "",
    category: "personal",
    accentColor: "#2dd4bf",
    isFeatured: false,
    technologies: [],
    approach: null,
    complexity: null,
    architectureStyle: null,
    href: `/projects/${slug}`,
    degree: 0,
  };
}

function rel(sourceSlug: string, targetSlug: string): EcosystemRelationship {
  return {
    id: `${sourceSlug}::${targetSlug}`,
    sourceSlug,
    targetSlug,
    types: ["same-category"],
    type: "same-category",
    strength: 50,
    sharedAttributes: {},
    explanation: "test",
  };
}

describe("layoutEcosystemGraph", () => {
  it("handles an empty graph", () => {
    const layout = layoutEcosystemGraph([], []);
    expect(layout.positions.size).toBe(0);
    expect(layout.width).toBe(0);
  });

  it("handles a single node", () => {
    const layout = layoutEcosystemGraph([node("solo")], []);
    expect(layout.positions.get("solo")).toEqual({ x: 0, y: 0 });
    expect(layout.width).toBeGreaterThan(0);
  });

  it("is deterministic for identical input", () => {
    const nodes = [node("a"), node("b"), node("c"), node("d")];
    const edges = [rel("a", "b"), rel("b", "c"), rel("c", "d")];
    const first = layoutEcosystemGraph(nodes, edges);
    const second = layoutEcosystemGraph(nodes, edges);
    for (const slug of ["a", "b", "c", "d"]) {
      expect(second.positions.get(slug)).toEqual(first.positions.get(slug));
    }
  });

  it("produces finite positions inside positive bounds", () => {
    const nodes = Array.from({ length: 12 }, (_, i) => node(`p${i}`));
    const edges = nodes.slice(1).map((n, i) => rel(nodes[i]!.slug, n.slug));
    const layout = layoutEcosystemGraph(nodes, edges);
    const origin = layoutOrigin(layout);
    expect(layout.width).toBeGreaterThan(0);
    expect(layout.height).toBeGreaterThan(0);
    for (const point of layout.positions.values()) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
      expect(point.x + origin.offsetX).toBeGreaterThanOrEqual(0);
      expect(point.y + origin.offsetY).toBeGreaterThanOrEqual(0);
    }
  });

  it("ignores edges referencing unknown nodes", () => {
    const layout = layoutEcosystemGraph([node("a"), node("b")], [
      rel("a", "ghost"),
      rel("a", "b"),
    ]);
    expect(layout.positions.size).toBe(2);
  });
});
