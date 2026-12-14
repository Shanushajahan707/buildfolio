"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { PublicProjectSummary } from "@/types/project";
import type { ProjectIsland } from "./project-layout";
import type { WorldPalette, WorldQuality } from "./theme";

export type BuildingArchetype =
  | "hq"
  | "lab"
  | "spire"
  | "hub"
  | "deck"
  | "stack";

const ARCHETYPE_KEYWORDS: Record<BuildingArchetype, string[]> = {
  hq: ["saas", "platform", "management", "business", "enterprise", "crm", "erp"],
  lab: ["ai", "ml", "machine learning", "research", "experiment", "model", "neural"],
  spire: ["media", "stream", "video", "broadcast", "content", "social"],
  hub: ["community", "social", "network", "marketplace", "open-source", "oss"],
  deck: ["database", "infra", "cloud", "devops", "api", "backend", "server"],
  stack: ["tool", "cli", "developer", "library", "framework", "utility", "script"],
};

const CATEGORY_ARCHETYPE: Record<string, BuildingArchetype> = {
  business: "hq",
  client: "hq",
  experimental: "lab",
  learning: "lab",
  "open-source": "hub",
  personal: "stack",
};

export function buildingArchetype(project: PublicProjectSummary): BuildingArchetype {
  const haystack = [
    project.category,
    project.tagline,
    project.shortDescription,
    ...project.technologies.map((t) => `${t.name} ${t.category}`),
  ]
    .join(" ")
    .toLowerCase();

  let best: BuildingArchetype | null = null;
  let bestScore = 0;
  for (const [archetype, keywords] of Object.entries(ARCHETYPE_KEYWORDS) as [
    BuildingArchetype,
    string[],
  ][]) {
    const score = keywords.reduce(
      (acc, keyword) => acc + (haystack.includes(keyword) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      bestScore = score;
      best = archetype;
    }
  }
  if (best && bestScore > 0) {
    return best;
  }
  return CATEGORY_ARCHETYPE[project.category] ?? "stack";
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

interface BuildingProps {
  accent: string;
  palette: WorldPalette;
  quality: WorldQuality;
  scale: number;
  seed: number;
}

function materialProps(accent: string, emissive = 0.5) {
  return {
    color: "#1a2226",
    emissive: accent,
    emissiveIntensity: emissive,
    roughness: 0.45,
    metalness: 0.55,
  } as const;
}

function HqTower({ accent, scale, seed }: BuildingProps) {
  const tiers = useMemo(() => {
    const random = mulberry32(seed);
    return [0, 1, 2].map((i) => ({
      y: 0.6 + i * 1.5,
      w: (2.6 - i * 0.6) * scale,
      h: (1.4 + random() * 0.5) * scale,
    }));
  }, [seed, scale]);
  return (
    <group>
      {tiers.map((tier, i) => (
        <mesh key={i} position={[0, tier.y + tier.h / 2, 0]}>
          <boxGeometry args={[tier.w, tier.h, tier.w]} />
          <meshStandardMaterial {...materialProps(accent, i === 2 ? 0.8 : 0.35)} />
        </mesh>
      ))}
      <mesh position={[0, tiers[2].y + tiers[2].h + 0.5, 0]}>
        <octahedronGeometry args={[0.5 * scale]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={1.8}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>
    </group>
  );
}

function ResearchLab({ accent, scale, seed }: BuildingProps) {
  const pillars = useMemo(() => {
    const random = mulberry32(seed);
    return Array.from({ length: 6 }, (_, i) => {
      const angle = (i / 6) * Math.PI * 2;
      return {
        x: Math.cos(angle) * 1.8 * scale,
        z: Math.sin(angle) * 1.8 * scale,
        h: (1.2 + random() * 0.8) * scale,
      };
    });
  }, [seed, scale]);
  return (
    <group>
      <mesh position={[0, 0.5 * scale, 0]}>
        <cylinderGeometry args={[2.2 * scale, 2.4 * scale, 1 * scale, 24]} />
        <meshStandardMaterial {...materialProps(accent, 0.3)} />
      </mesh>
      {pillars.map((p, i) => (
        <mesh key={i} position={[p.x, p.h / 2 + 0.4, p.z]}>
          <cylinderGeometry args={[0.12 * scale, 0.12 * scale, p.h, 8]} />
          <meshStandardMaterial {...materialProps(accent, 0.5)} />
        </mesh>
      ))}
      <mesh position={[0, 1.9 * scale, 0]}>
        <sphereGeometry args={[1.1 * scale, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={0.55}
          transparent
          opacity={0.55}
          roughness={0.15}
          metalness={0.3}
        />
      </mesh>
      <mesh position={[0, 3.4 * scale, 0]}>
        <octahedronGeometry args={[0.4 * scale]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={2}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>
    </group>
  );
}

function MediaSpire({ accent, scale, seed }: BuildingProps) {
  const rings = useMemo(() => {
    const random = mulberry32(seed);
    return [0, 1, 2].map((i) => ({
      y: (2.2 + i * 1.6 + random() * 0.5) * scale,
      r: (1.6 - i * 0.35) * scale,
    }));
  }, [seed, scale]);
  return (
    <group>
      <mesh position={[0, 3.4 * scale, 0]}>
        <cylinderGeometry args={[0.28 * scale, 0.55 * scale, 6.8 * scale, 8]} />
        <meshStandardMaterial {...materialProps(accent, 0.45)} />
      </mesh>
      {rings.map((ring, i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]} position={[0, ring.y, 0]}>
          <torusGeometry args={[ring.r, 0.06 * scale, 8, 32]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={1.4}
            roughness={0.3}
            metalness={0.5}
          />
        </mesh>
      ))}
      <mesh position={[0, 7.2 * scale, 0]}>
        <sphereGeometry args={[0.35 * scale, 12, 12]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={2.2}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>
    </group>
  );
}

function CommunityHub({ accent, scale, seed }: BuildingProps) {
  const pods = useMemo(() => {
    const random = mulberry32(seed);
    return Array.from({ length: 7 }, (_, i) => {
      const angle = (i / 7) * Math.PI * 2;
      const r = (2.4 + random() * 0.6) * scale;
      return {
        x: Math.cos(angle) * r,
        z: Math.sin(angle) * r,
        h: (1 + random() * 0.9) * scale,
      };
    });
  }, [seed, scale]);
  return (
    <group>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[3.2 * scale, 3.4 * scale, 0.7, 28]} />
        <meshStandardMaterial {...materialProps(accent, 0.3)} />
      </mesh>
      {pods.map((pod, i) => (
        <mesh key={i} position={[pod.x, pod.h / 2 + 0.6, pod.z]}>
          <boxGeometry args={[0.7 * scale, pod.h, 0.7 * scale]} />
          <meshStandardMaterial {...materialProps(accent, 0.55)} />
        </mesh>
      ))}
      <mesh position={[0, 1.6 * scale, 0]}>
        <sphereGeometry args={[0.55 * scale, 16, 16]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={1.6}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>
    </group>
  );
}

function CommandDeck({ accent, scale, seed }: BuildingProps) {
  const fins = useMemo(() => {
    const random = mulberry32(seed);
    return [0, 1, 2, 3].map((i) => ({
      angle: (i / 4) * Math.PI * 2 + random() * 0.4,
      h: (2 + random() * 1.4) * scale,
    }));
  }, [seed, scale]);
  return (
    <group>
      <mesh position={[0, 0.5 * scale, 0]}>
        <cylinderGeometry args={[2.8 * scale, 3 * scale, 1 * scale, 8]} />
        <meshStandardMaterial {...materialProps(accent, 0.3)} />
      </mesh>
      <mesh position={[0, 1.9 * scale, 0]}>
        <boxGeometry args={[1.6 * scale, 1.8 * scale, 1.6 * scale]} />
        <meshStandardMaterial {...materialProps(accent, 0.5)} />
      </mesh>
      {fins.map((fin, i) => (
        <mesh
          key={i}
          position={[Math.cos(fin.angle) * 2.2 * scale, fin.h / 2 + 0.8, Math.sin(fin.angle) * 2.2 * scale]}
          rotation={[0, -fin.angle, 0.25]}
        >
          <boxGeometry args={[0.25 * scale, fin.h, 1.1 * scale]} />
          <meshStandardMaterial {...materialProps(accent, 0.7)} />
        </mesh>
      ))}
      <mesh position={[0, 3.4 * scale, 0]}>
        <octahedronGeometry args={[0.45 * scale]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={1.8}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>
    </group>
  );
}

function DevStack({ accent, scale, seed }: BuildingProps) {
  const blocks = useMemo(() => {
    const random = mulberry32(seed);
    return Array.from({ length: 8 }, () => ({
      x: (random() - 0.5) * 2.4 * scale,
      z: (random() - 0.5) * 2.4 * scale,
      h: (0.8 + random() * 2.6) * scale,
      w: (0.5 + random() * 0.5) * scale,
    }));
  }, [seed, scale]);
  return (
    <group>
      {blocks.map((block, i) => (
        <mesh key={i} position={[block.x, block.h / 2 + 0.4, block.z]}>
          <boxGeometry args={[block.w, block.h, block.w]} />
          <meshStandardMaterial {...materialProps(accent, 0.4 + (i % 3) * 0.15)} />
        </mesh>
      ))}
      <mesh position={[0, 3.6 * scale, 0]}>
        <torusGeometry args={[0.9 * scale, 0.05 * scale, 8, 24]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={1.5}
          roughness={0.3}
          metalness={0.5}
        />
      </mesh>
    </group>
  );
}

const BUILDINGS: Record<
  BuildingArchetype,
  (props: BuildingProps) => React.ReactElement
> = {
  hq: HqTower,
  lab: ResearchLab,
  spire: MediaSpire,
  hub: CommunityHub,
  deck: CommandDeck,
  stack: DevStack,
};

export function ProjectBuildingMesh({
  island,
  palette,
  quality,
  selected,
  onSelect,
}: {
  island: ProjectIsland;
  palette: WorldPalette;
  quality: WorldQuality;
  selected: boolean;
  onSelect: (island: ProjectIsland) => void;
}) {
  const { project, position, scale } = island;
  const accent = project.accentColor || palette.structureEmissive;
  const archetype = buildingArchetype(project);
  const Building = BUILDINGS[archetype];
  const seed = project.slug
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const beaconRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    const node = beaconRef.current;
    if (!node) return;
    const targetY = 6.2 * scale + Math.sin(performance.now() * 0.001 + position[0]) * 0.3;
    node.position.y = THREE.MathUtils.damp(node.position.y, targetY, 3, delta);
    node.rotation.y += delta * (selected ? 1.8 : 0.9);
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(island);
  };
  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "pointer";
  };
  const handleOut = () => {
    document.body.style.cursor = "auto";
  };

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, -0.35, 0]} receiveShadow>
        <cylinderGeometry args={[2.6, 2.2, 0.7, 20]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          roughness={0.7}
          metalness={0.3}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[2.4, 2.7, 48]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={selected ? 0.85 : 0.35}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <group position={[0, 0.4, 0]}>
        <Building
          accent={accent}
          palette={palette}
          quality={quality}
          scale={scale}
          seed={seed}
        />
      </group>
      {/* entrance marker */}
      <mesh position={[0, 0.9, 2.6]} {...{ onClick: handleClick, onPointerOver: handleOver, onPointerOut: handleOut }}>
        <boxGeometry args={[0.5, 1.6, 0.2]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={1.6}
          roughness={0.3}
          metalness={0.4}
        />
      </mesh>
      <mesh
        ref={beaconRef}
        position={[0, 6.2, 0]}
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <octahedronGeometry args={[selected ? 0.55 : 0.4]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={selected ? 2.4 : 1.4}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>
    </group>
  );
}
