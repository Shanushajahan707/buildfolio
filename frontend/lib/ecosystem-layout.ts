import type { EcosystemNode, EcosystemRelationship } from "@/types/ecosystem";

export interface GraphPoint {
  x: number;
  y: number;
}

export interface GraphLayout {
  positions: Map<string, GraphPoint>;
  width: number;
  height: number;
}

const NODE_RADIUS = 90;
const EDGE_LENGTH = 200;
const REPULSION = 26000;
const ATTRACTION = 0.012;
const REPULSION_MIN_DIST = 40;
const CENTER_GRAVITY = 0.012;
const ITERATIONS = 320;
const PADDING = 120;

/**
 * Deterministic force-directed layout for the ecosystem graph. No randomness:
 * nodes start on a circle ordered by slug and relax through fixed iterations,
 * so the same graph always produces the same picture (and the same SSR/CSR
 * output).
 */
export function layoutEcosystemGraph(
  nodes: EcosystemNode[],
  relationships: EcosystemRelationship[],
): GraphLayout {
  const slugs = nodes.map((node) => node.slug);
  const index = new Map(slugs.map((slug, i) => [slug, i]));
  const count = slugs.length;

  const positions = new Map<string, GraphPoint>();
  if (count === 0) {
    return { positions, width: 0, height: 0 };
  }
  if (count === 1) {
    positions.set(slugs[0]!, { x: 0, y: 0 });
    return {
      positions,
      width: NODE_RADIUS * 2 + PADDING * 2,
      height: NODE_RADIUS * 2 + PADDING * 2,
    };
  }

  const radius = Math.max(220, count * 26);
  slugs.forEach((slug, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    positions.set(slug, {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    });
  });

  const edges = relationships
    .map((rel) => ({
      source: rel.sourceSlug,
      target: rel.targetSlug,
      strength: rel.strength,
    }))
    .filter(
      (edge) =>
        index.has(edge.source) &&
        index.has(edge.target) &&
        edge.source !== edge.target,
    );

  const xs = new Map<string, number>();
  const ys = new Map<string, number>();
  for (const slug of slugs) {
    xs.set(slug, 0);
    ys.set(slug, 0);
  }

  for (let iteration = 0; iteration < ITERATIONS; iteration += 1) {
    for (const slug of slugs) {
      xs.set(slug, 0);
      ys.set(slug, 0);
    }

    // Repulsion between every pair.
    for (let i = 0; i < count; i += 1) {
      const a = slugs[i]!;
      const pa = positions.get(a)!;
      for (let j = i + 1; j < count; j += 1) {
        const b = slugs[j]!;
        const pb = positions.get(b)!;
        let dx = pa.x - pb.x;
        let dy = pa.y - pb.y;
        let dist = Math.hypot(dx, dy);
        if (dist < REPULSION_MIN_DIST) {
          dx = (i - j) * 0.01 || 0.01;
          dy = 0.01;
          dist = Math.hypot(dx, dy);
        }
        const force = REPULSION / (dist * dist);
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        xs.set(a, xs.get(a)! + fx);
        ys.set(a, ys.get(a)! + fy);
        xs.set(b, xs.get(b)! - fx);
        ys.set(b, ys.get(b)! - fy);
      }
    }

    // Attraction along edges, weighted by relationship strength.
    for (const edge of edges) {
      const pa = positions.get(edge.source)!;
      const pb = positions.get(edge.target)!;
      const dx = pb.x - pa.x;
      const dy = pb.y - pa.y;
      const dist = Math.max(Math.hypot(dx, dy), 1);
      const weight = 0.4 + (edge.strength / 100) * 0.6;
      const force = (dist - EDGE_LENGTH) * ATTRACTION * weight;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      xs.set(edge.source, xs.get(edge.source)! - fx);
      ys.set(edge.source, ys.get(edge.source)! - fy);
      xs.set(edge.target, xs.get(edge.target)! + fx);
      ys.set(edge.target, ys.get(edge.target)! + fy);
    }

    // Gentle pull toward the origin keeps the graph compact.
    for (const slug of slugs) {
      const p = positions.get(slug)!;
      xs.set(slug, xs.get(slug)! - p.x * CENTER_GRAVITY);
      ys.set(slug, ys.get(slug)! - p.y * CENTER_GRAVITY);
    }

    for (const slug of slugs) {
      const p = positions.get(slug)!;
      p.x += xs.get(slug)!;
      p.y += ys.get(slug)!;
    }
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of positions.values()) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }

  return {
    positions,
    width: Math.max(maxX - minX + NODE_RADIUS * 2 + PADDING * 2, 400),
    height: Math.max(maxY - minY + NODE_RADIUS * 2 + PADDING * 2, 320),
  };
}

/** Normalize layout coordinates so the top-left starts at the padding. */
export function layoutOrigin(
  layout: GraphLayout,
): { offsetX: number; offsetY: number } {
  let minX = Infinity;
  let minY = Infinity;
  for (const point of layout.positions.values()) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
  }
  return {
    offsetX: PADDING + NODE_RADIUS - minX,
    offsetY: PADDING + NODE_RADIUS - minY,
  };
}
