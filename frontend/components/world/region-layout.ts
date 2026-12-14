import type { EcosystemNode } from "@/types/ecosystem";
import type { PublicLearningPathSummary } from "@/types/learning-path";

export interface PathMonolith {
  path: PublicLearningPathSummary;
  position: [number, number, number];
  scale: number;
}

export interface EcoSatellite {
  node: EcosystemNode;
  position: [number, number, number];
}

const KNOWLEDGE_ANCHOR: [number, number, number] = [16, 0, -26];
const ECOSYSTEM_ANCHOR: [number, number, number] = [-28, 0, -16];
const MAX_PATHS = 12;
const MAX_ECO_NODES = 24;

/** Deterministic ring layout for learning-path monoliths around the sanctuary. */
export function layoutPathMonoliths(
  paths: PublicLearningPathSummary[],
  anchor: [number, number, number] = KNOWLEDGE_ANCHOR,
): PathMonolith[] {
  const sorted = [...paths].sort((a, b) => Number(b.featured) - Number(a.featured));
  return sorted.slice(0, MAX_PATHS).map((path, index) => {
    const ring = index < 6 ? 0 : 1;
    const ringSize = ring === 0 ? 6 : Math.max(1, sorted.length - 6);
    const angle = (index / Math.max(1, ringSize)) * Math.PI * 2 + ring * 0.5;
    const radius = (ring === 0 ? 8 : 14) + (index % 3) * 1.2;
    return {
      path,
      scale: path.featured ? 1.3 : 0.9,
      position: [
        anchor[0] + Math.cos(angle) * radius,
        0,
        anchor[2] + Math.sin(angle) * radius,
      ],
    };
  });
}

/** Deterministic concentric layout for ecosystem project satellites. */
export function layoutEcoSatellites(
  nodes: EcosystemNode[],
  anchor: [number, number, number] = ECOSYSTEM_ANCHOR,
): EcoSatellite[] {
  const sorted = [...nodes].sort((a, b) => b.degree - a.degree);
  return sorted.slice(0, MAX_ECO_NODES).map((node, index) => {
    const ring = index < 8 ? 0 : index < 16 ? 1 : 2;
    const ringCount = ring === 0 ? 8 : ring === 1 ? 8 : Math.max(1, sorted.length - 16);
    const angle = (index / Math.max(1, ringCount)) * Math.PI * 2 + ring * 0.4;
    const radius = [7, 12, 17][ring] ?? 17;
    return {
      node,
      position: [
        anchor[0] + Math.cos(angle) * radius,
        0,
        anchor[2] + Math.sin(angle) * radius,
      ],
    };
  });
}
