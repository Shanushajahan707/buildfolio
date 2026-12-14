import type { PublicProjectTechnologyCount } from "@/types/project";

export interface TechNode {
  technology: PublicProjectTechnologyCount;
  position: [number, number, number];
  scale: number;
}

const TECHNOLOGY_ANCHOR: [number, number, number] = [-24, 0, 22];
const MAX_NODES = 18;

/**
 * Deterministic technology-galaxy layout: technologies orbit the
 * Technology Galaxy anchor in a golden-angle spiral, sized by usage count.
 */
export function layoutTechNodes(
  technologies: PublicProjectTechnologyCount[],
  anchor: [number, number, number] = TECHNOLOGY_ANCHOR,
): TechNode[] {
  const sorted = [...technologies].sort((a, b) => b.count - a.count);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const maxCount = Math.max(1, ...sorted.map((t) => t.count));

  return sorted.slice(0, MAX_NODES).map((technology, index) => {
    const radius = 4.5 + Math.sqrt(index + 1) * 1.9;
    const angle = index * goldenAngle;
    const scale = 0.7 + (technology.count / maxCount) * 0.7;
    return {
      technology,
      scale,
      position: [
        anchor[0] + Math.cos(angle) * radius,
        0,
        anchor[2] + Math.sin(angle) * radius,
      ],
    };
  });
}
