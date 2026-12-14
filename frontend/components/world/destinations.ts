export interface WorldDestination {
  id: string;
  label: string;
  description: string;
  position: [number, number, number];
  href: string | null;
}

export const WORLD_DESTINATIONS: WorldDestination[] = [
  {
    id: "nexus",
    label: "Development Nexus",
    description: "The heart of Project Universe — a living city of software engineering.",
    position: [0, 0, 0],
    href: null,
  },
  {
    id: "archipelago",
    label: "Project Archipelago",
    description: "Every published project is an island waiting to be explored.",
    position: [30, 0, 6],
    href: "/projects",
  },
  {
    id: "technology",
    label: "Technology Galaxy",
    description: "Frameworks, languages and platforms as connected districts.",
    position: [-24, 0, 22],
    href: "/explore",
  },
  {
    id: "ecosystem",
    label: "Ecosystem Observatory",
    description: "Relationships between projects rendered as energy pathways.",
    position: [-28, 0, -16],
    href: "/ecosystem",
  },
  {
    id: "knowledge",
    label: "Knowledge Sanctuary",
    description: "Stories, documentation and learning paths for every builder.",
    position: [16, 0, -26],
    href: "/learning-paths",
  },
  {
    id: "architecture",
    label: "Architecture District",
    description: "System architectures rendered as physical structures and diagrams.",
    position: [-6, 0, -42],
    href: null,
  },
  {
    id: "analysis",
    label: "Comparison Foundry",
    description: "Side-by-side analysis of projects, technologies and trade-offs.",
    position: [8, 0, 30],
    href: "/compare",
  },
  {
    id: "community",
    label: "Community District",
    description: "Feedback and discussions from the people who use these projects.",
    position: [44, 0, -24],
    href: null,
  },
];
