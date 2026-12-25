import type { PublicProjectSummary } from "@/types/project";
import { WORLD_DESTINATIONS } from "./destinations";

export interface ProjectIsland {
  project: PublicProjectSummary;
  position: [number, number, number];
  scale: number;
  /** Footprint radius incl. island pad, glow and label margin. */
  radius: number;
}

/**
 * The archipelago is a field of project islands stretching seaward (+x)
 * from the Project Archipelago district platform — not a tight cluster
 * on top of it. The center sits outward so the disc stays clear of the
 * Central Hub and neighbouring districts.
 */
export const ARCHIPELAGO_CENTER: [number, number, number] = [38, 0, 8];
export const MAX_ISLANDS = 30;
const GOLDEN_ANGLE = 2.399963229728653;
const WORLD_BOUND = 76;
// Visual breathing room between two island footprints.
const ISLAND_GAP = 0.9;

function slugSeed(slug: string): number {
  let hash = 2166136261;
  for (let i = 0; i < slug.length; i += 1) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (state >>> 7), 61 | t)) ^ t;
    return ((t ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic golden-angle spiral around the archipelago center. The
 * field radius adapts to the catalogue size — a handful of projects stays
 * a tight cluster near the platform, a growing catalogue expands outward
 * smoothly instead of piling up. Each island claims the first candidate
 * slot (spiral order + deterministic jitter) that stays clear of every
 * other district platform, the world edge, and every island already
 * placed — crowded angles retry outward instead of overlapping.
 * Positions derive only from public metadata (featured flag, display
 * order, slug hash) — no DB changes.
 */
export function layoutProjectIslands(
  projects: PublicProjectSummary[],
  anchor: [number, number, number] = ARCHIPELAGO_CENTER,
): ProjectIsland[] {
  const sorted = [...projects]
    .sort(
      (a, b) =>
        Number(b.isFeatured) - Number(a.isFeatured) ||
        (a.displayOrder ?? 0) - (b.displayOrder ?? 0) ||
        a.slug.localeCompare(b.slug),
    )
    .slice(0, MAX_ISLANDS);
  const count = sorted.length;

  const inner = 9;
  // District-scale field around the platform for typical archives; only
  // larger catalogues expand outward — and only as much as they need.
  const compact = count <= 16;
  const outer = compact
    ? Math.min(30, 13 + count * 0.55)
    : Math.min(38, 14 + count * 0.75);
  const maxRadius = outer + (compact ? 8 : 12);

  // Keep-clear radii cover each district platform (~r7-9) plus the largest
  // possible building footprint (~r6.5) so structures never intersect.
  const keepClear = WORLD_DESTINATIONS.filter((d) => d.id !== "archipelago").map(
    (d) => ({ x: d.position[0], z: d.position[2], radius: 14 }),
  );
  // the Central Hub compound (tiered base + skyline ring + ULTRON) needs
  // a wide berth so project buildings never crowd it
  keepClear.push({ x: 0, z: 0, radius: 26 });
  // the district platform itself sits at the field center
  keepClear.push({ x: anchor[0], z: anchor[2], radius: 13 });

  const placed: { x: number; z: number; r: number }[] = [];

  // Very large archives relax the visual gap — pads may nearly touch but
  // building meshes still never intersect (footprint already covers them).
  const gap = count > 28 ? 0.6 : ISLAND_GAP;

  const isClear = (x: number, z: number, r: number) => {
    const dx = x - anchor[0];
    const dz = (z - anchor[2]) / 0.92;
    if (Math.hypot(dx, dz) > maxRadius) return false;
    if (Math.hypot(x, z) > WORLD_BOUND) return false;
    if (keepClear.some((k) => Math.hypot(x - k.x, z - k.z) < k.radius)) return false;
    return !placed.some(
      (p) => Math.hypot(x - p.x, z - p.z) < p.r + r + gap,
    );
  };

  // Last resort: still respects districts, the hub and the world bound —
  // island footprints may touch but never interpenetrate.
  const isClearLoose = (x: number, z: number, r: number) => {
    const dx = x - anchor[0];
    const dz = (z - anchor[2]) / 0.92;
    if (Math.hypot(dx, dz) > maxRadius) return false;
    if (Math.hypot(x, z) > WORLD_BOUND) return false;
    if (keepClear.some((k) => Math.hypot(x - k.x, z - k.z) < k.radius)) return false;
    return !placed.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + r);
  };

  // Prepare every island first, then place the largest footprints first —
  // big buildings claim open space early and small ones fill the gaps,
  // which packs the archipelago far more reliably than catalogue order.
  const prepared = sorted.map((project, index) => {
    const random = mulberry32(slugSeed(project.slug) + index * 101);

    // Building mass reflects real project complexity: richer tech stacks,
    // deeper descriptions and finished work get bigger buildings; small
    // experiments stay small. Featured projects get a modest boost.
    const techScore = Math.min(project.technologies.length, 20);
    const descScore = Math.min(
      Math.floor((project.shortDescription?.length ?? 0) / 80),
      6,
    );
    const statusScore = project.status === "completed" ? 1 : 0;
    let scale =
      0.82 + (techScore + descScore + statusScore) * 0.028 + random() * 0.06;
    if (project.isFeatured) scale *= 1.22;
    scale = Math.min(1.55, Math.max(0.8, scale));
    // Footprint: the island pad is r3.6 and the widest archetype (deck/hub)
    // reaches ~r3.3 at scale 1 — pad dominates. Add margin for glow rings
    // and floating labels so neighbours never visually collide.
    const footprint = 3.6 * scale + 0.6;
    const t = count > 1 ? index / (count - 1) : 0;
    // Spread base slots across ~85% of the field so the archipelago reads
    // as a wide field of islands, not a tight cluster around the platform.
    const baseRadius = inner + (maxRadius * 0.85 - inner) * Math.sqrt(t);
    const rayAngle = index * GOLDEN_ANGLE;
    return { project, scale, footprint, baseRadius, rayAngle, random, index };
  });

  const order = [...prepared].sort(
    (a, b) => b.footprint - a.footprint || a.index - b.index,
  );
  const positions: [number, number, number][] = new Array(prepared.length);

  for (const item of order) {
    const { footprint, baseRadius, rayAngle, random, index } = item;

    let position: [number, number, number] | null = null;
    for (let attempt = 0; attempt < 96 && !position; attempt += 1) {
      const angle = rayAngle + attempt * 0.55 + random() * 0.3;
      const radius = Math.min(baseRadius + (attempt === 0 ? random() * 2.5 : attempt * 0.4), maxRadius);
      const x = anchor[0] + Math.cos(angle) * radius;
      const z = anchor[2] + Math.sin(angle) * radius * 0.92;
      if (isClear(x, z, footprint)) position = [x, 0, z];
    }
    if (!position) {
      // Deterministic fallback: sweep this island's own ray, then a fine
      // angular sweep at mid radius — always inside the archipelago field.
      for (let r = inner; r <= maxRadius && !position; r += 1.5) {
        const x = anchor[0] + Math.cos(rayAngle) * r;
        const z = anchor[2] + Math.sin(rayAngle) * r * 0.92;
        if (isClear(x, z, footprint)) position = [x, 0, z];
      }
      // fine spiral sweep — first clear slot anywhere inside the field.
      // Angular step shrinks with radius so arc spacing stays ~1.4 units
      // (a fixed 0.3 rad step is ~9 units wide at r30 and misses pockets).
      outer: for (let r = inner; r <= maxRadius; r += 1.5) {
        const da = Math.min(0.3, 1.4 / r);
        for (let a = 0; a < Math.PI * 2; a += da) {
          const x = anchor[0] + Math.cos(a) * r;
          const z = anchor[2] + Math.sin(a) * r * 0.92;
          if (isClear(x, z, footprint)) {
            position = [x, 0, z];
            break outer;
          }
        }
      }
    }
    if (!position) {
      // Full-field loose sweep — footprints may touch but never overlap.
      // This runs before the ray/ring fallbacks so late islands in a
      // crowded archive still land inside the archipelago.
      loose: for (let r = inner; r <= maxRadius; r += 1.5) {
        const da = Math.min(0.3, 1.4 / r);
        for (let a = 0; a < Math.PI * 2; a += da) {
          const x = anchor[0] + Math.cos(a) * r;
          const z = anchor[2] + Math.sin(a) * r * 0.92;
          if (isClearLoose(x, z, footprint)) {
            position = [x, 0, z];
            break loose;
          }
        }
      }
      // Dense last sweep — fine radial steps with arc-length angular
      // steps out to the field edge. Footprints may touch but never
      // overlap; only reachable for very large archives.
      dense: for (let r = inner; r <= maxRadius; r += 1) {
        const da = Math.min(0.3, 1.0 / r);
        for (let a = 0; a < Math.PI * 2; a += da) {
          const x = anchor[0] + Math.cos(a) * r;
          const z = anchor[2] + Math.sin(a) * r * 0.92;
          if (isClearLoose(x, z, footprint)) {
            position = [x, 0, z];
            break dense;
          }
        }
      }
      if (!position) {
        const a = rayAngle;
        const r = maxRadius - (index % 4) * 1.2;
        position = [
          anchor[0] + Math.cos(a) * r,
          0,
          anchor[2] + Math.sin(a) * r * 0.92,
        ];
      }
    }
    placed.push({ x: position[0], z: position[2], r: footprint });
    positions[index] = position ?? [anchor[0], 0, anchor[2]];
  }

  return prepared.map((item, i) => ({
    project: item.project,
    scale: item.scale,
    radius: item.footprint,
    position: positions[i],
  }));
}
