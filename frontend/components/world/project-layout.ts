import type { PublicProjectSummary } from "@/types/project";

export interface ProjectIsland {
  project: PublicProjectSummary;
  position: [number, number, number];
  scale: number;
}

const ARCHIPELAGO_ANCHOR: [number, number, number] = [30, 0, 6];
const MAX_ISLANDS = 24;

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
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic archipelago layout: projects are scattered in a loose
 * double-spiral around the Archipelago district anchor. Positions derive
 * only from public metadata (slug hash + featured flag) — no DB changes.
 */
export function layoutProjectIslands(
  projects: PublicProjectSummary[],
  anchor: [number, number, number] = ARCHIPELAGO_ANCHOR,
): ProjectIsland[] {
  return projects.slice(0, MAX_ISLANDS).map((project, index) => {
    const random = mulberry32(slugSeed(project.slug) + index * 101);
    const ring = index < 8 ? 0 : index < 16 ? 1 : 2;
    const ringCount = ring === 0 ? 8 : ring === 1 ? 8 : Math.max(1, projects.length - 16);
    const angle =
      (index / Math.max(1, ringCount)) * Math.PI * 2 +
      random() * 0.5 -
      0.25 +
      ring * 0.35;
    const baseRadius = [11, 17, 23][ring] ?? 23;
    const radius = baseRadius + random() * 3.5;
    const scale = project.isFeatured ? 1.35 : 0.85 + random() * 0.4;

    return {
      project,
      scale,
      position: [
        anchor[0] + Math.cos(angle) * radius,
        0,
        anchor[2] + Math.sin(angle) * radius,
      ],
    };
  });
}
