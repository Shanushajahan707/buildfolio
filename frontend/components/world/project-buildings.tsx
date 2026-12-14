"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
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

function materialProps(accent: string, palette: WorldPalette, emissive = 0.5) {
  return {
    color: palette.structurePrimary,
    emissive: accent,
    emissiveIntensity: emissive,
    roughness: 0.45,
    metalness: 0.55,
  } as const;
}

/** Slim emissive corner strips — gives each building an architectural edge. */
function EdgeStrips({
  bounds,
  accent,
}: {
  bounds: { w: number; h: number; d: number };
  accent: string;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const corners = useMemo(() => {
    const { w, h, d } = bounds;
    const y = h * 0.45;
    return [
      [-w / 2 + 0.08, y, -d / 2 + 0.08],
      [w / 2 - 0.08, y, -d / 2 + 0.08],
      [-w / 2 + 0.08, y, d / 2 - 0.08],
      [w / 2 - 0.08, y, d / 2 - 0.08],
    ].map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  }, [bounds]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);
    const color = new THREE.Color(accent);
    corners.forEach((corner, index) => {
      matrix.compose(corner, quaternion, scale);
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [corners, accent]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, 4]} frustumCulled={false}>
      <boxGeometry args={[0.07, bounds.h * 0.9, 0.07]} />
      <meshBasicMaterial color={accent} transparent opacity={0.75} depthWrite={false} />
    </instancedMesh>
  );
}

/** Glowing entrance on the front face — door recess, frame and canopy. */
function EntrancePortal({
  bounds,
  accent,
  palette,
}: {
  bounds: { w: number; h: number; d: number };
  accent: string;
  palette: WorldPalette;
}) {
  const doorW = Math.min(1.1, bounds.w * 0.3);
  const doorH = Math.min(2.1, bounds.h * 0.4);
  const doorY = 0.9;
  const z = bounds.d / 2 + 0.03;
  return (
    <group>
      {/* door recess */}
      <mesh position={[0, doorY + doorH / 2, z - 0.02]}>
        <boxGeometry args={[doorW, doorH, 0.08]} />
        <meshStandardMaterial
          color="#05070c"
          roughness={0.9}
          metalness={0.2}
        />
      </mesh>
      {/* lit door panel */}
      <mesh position={[0, doorY + doorH / 2, z + 0.02]}>
        <boxGeometry args={[doorW * 0.72, doorH * 0.86, 0.04]} />
        <meshBasicMaterial color={accent} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      {/* frame strips */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[(doorW / 2 + 0.09) * side, doorY + doorH / 2, z + 0.02]}
        >
          <boxGeometry args={[0.06, doorH + 0.24, 0.06]} />
          <meshBasicMaterial color={accent} transparent opacity={0.9} depthWrite={false} />
        </mesh>
      ))}
      {/* lintel */}
      <mesh position={[0, doorY + doorH + 0.12, z + 0.02]}>
        <boxGeometry args={[doorW + 0.5, 0.07, 0.07]} />
        <meshBasicMaterial color={accent} transparent opacity={0.9} depthWrite={false} />
      </mesh>
      {/* canopy slab */}
      <mesh position={[0, doorY + doorH + 0.42, z + 0.28]} rotation={[-0.5, 0, 0]}>
        <boxGeometry args={[doorW + 0.9, 0.08, 0.7]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={accent}
          emissiveIntensity={0.5}
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>
      {/* under-canopy glow */}
      <mesh position={[0, doorY + doorH + 0.36, z + 0.34]}>
        <boxGeometry args={[doorW + 0.7, 0.03, 0.5]} />
        <meshBasicMaterial color={accent} transparent opacity={0.7} depthWrite={false} />
      </mesh>
      {/* door glow pool on the deck */}
      <mesh position={[0, 0.05, z + 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[doorW * 1.1, 24]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={0.25}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/** Slim roof antenna with a tip light — skyline punctuation per building. */
function RoofAntenna({
  bounds,
  accent,
  palette,
}: {
  bounds: { w: number; h: number; d: number };
  accent: string;
  palette: WorldPalette;
}) {
  const mastH = Math.min(2.2, bounds.h * 0.4);
  return (
    <group position={[0, bounds.h + 0.7, 0]}>
      <mesh position={[0, mastH / 2, 0]}>
        <cylinderGeometry args={[0.035, 0.06, mastH, 6]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={accent}
          emissiveIntensity={0.35}
          roughness={0.5}
          metalness={0.6}
        />
      </mesh>
      <mesh position={[0, mastH + 0.1, 0]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, mastH * 0.55, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.22, 0.02, 6, 16]} />
        <meshBasicMaterial color={accent} transparent opacity={0.6} depthWrite={false} />
      </mesh>
    </group>
  );
}

const ARCHETYPE_BOUNDS: Record<BuildingArchetype, { w: number; h: number; d: number }> = {
  hq: { w: 3.6, h: 6.2, d: 3.6 },
  lab: { w: 4.8, h: 3.8, d: 4.8 },
  spire: { w: 1.8, h: 7.6, d: 1.8 },
  hub: { w: 6.6, h: 2.8, d: 6.6 },
  deck: { w: 6.2, h: 4.4, d: 6.2 },
  stack: { w: 3.6, h: 4.2, d: 3.6 },
};

interface WindowInstance {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  color: THREE.Color;
}

/** Glowing window grids on all four faces — one instanced draw call per building. */
function FacadeWindows({
  bounds,
  accent,
  palette,
  seed,
}: {
  bounds: { w: number; h: number; d: number };
  accent: string;
  palette: WorldPalette;
  seed: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const instances = useMemo<WindowInstance[]>(() => {
    const random = mulberry32(seed);
    const cols = Math.max(3, Math.min(10, Math.floor(bounds.w * 1.7)));
    const rows = Math.max(3, Math.min(14, Math.floor(bounds.h * 1.5)));
    const marginX = bounds.w * 0.14;
    const marginY = 0.5;
    const top = bounds.h - 0.45;
    const lit = new THREE.Color(accent);
    const bright = new THREE.Color(accent).lerp(new THREE.Color("#ffffff"), 0.45);
    const off = new THREE.Color(palette.structurePrimary).multiplyScalar(1.6);

    const faces: { axis: "x" | "z"; sign: 1 | -1; across: number; depth: number }[] = [
      { axis: "z", sign: 1, across: bounds.w, depth: bounds.d },
      { axis: "z", sign: -1, across: bounds.w, depth: bounds.d },
      { axis: "x", sign: 1, across: bounds.d, depth: bounds.w },
      { axis: "x", sign: -1, across: bounds.d, depth: bounds.w },
    ];

    const result: WindowInstance[] = [];
    for (const face of faces) {
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x =
            face.axis === "z"
              ? -face.across / 2 + marginX + ((face.across - marginX * 2) * c) / Math.max(cols - 1, 1)
              : (face.sign * face.depth) / 2;
          const z =
            face.axis === "x"
              ? -face.across / 2 + marginX + ((face.across - marginX * 2) * c) / Math.max(cols - 1, 1)
              : (face.sign * face.depth) / 2;
          const y = marginY + ((top - marginY) * r) / Math.max(rows - 1, 1);
          const roll = random();
          const color =
            roll < 0.22 ? off : roll < 0.72 ? lit : bright;
          result.push({
            position: new THREE.Vector3(x, y, z),
            rotation: new THREE.Euler(
              0,
              face.axis === "z" ? (face.sign === 1 ? 0 : Math.PI) : face.sign === 1 ? Math.PI / 2 : -Math.PI / 2,
              0,
            ),
            color,
          });
        }
      }
    }
    return result;
  }, [bounds, accent, palette, seed]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);
    instances.forEach((instance, index) => {
      quaternion.setFromEuler(instance.rotation);
      matrix.compose(instance.position, quaternion, scale);
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, instance.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [instances]);

  if (instances.length === 0) return null;
  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, instances.length]}
      frustumCulled={false}
    >
      <boxGeometry args={[0.16, 0.22, 0.05]} />
      <meshBasicMaterial transparent opacity={0.9} depthWrite={false} />
    </instancedMesh>
  );
}

function HqTower({ accent, palette, scale, seed }: BuildingProps) {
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
          <meshStandardMaterial {...materialProps(accent, palette, i === 2 ? 0.8 : 0.35)} />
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

function ResearchLab({ accent, palette, scale, seed }: BuildingProps) {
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
        <meshStandardMaterial {...materialProps(accent, palette, 0.3)} />
      </mesh>
      {pillars.map((p, i) => (
        <mesh key={i} position={[p.x, p.h / 2 + 0.4, p.z]}>
          <cylinderGeometry args={[0.12 * scale, 0.12 * scale, p.h, 8]} />
          <meshStandardMaterial {...materialProps(accent, palette, 0.5)} />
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

function MediaSpire({ accent, palette, scale, seed }: BuildingProps) {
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
        <meshStandardMaterial {...materialProps(accent, palette, 0.45)} />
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

function CommunityHub({ accent, palette, scale, seed }: BuildingProps) {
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
        <meshStandardMaterial {...materialProps(accent, palette, 0.3)} />
      </mesh>
      {pods.map((pod, i) => (
        <mesh key={i} position={[pod.x, pod.h / 2 + 0.6, pod.z]}>
          <boxGeometry args={[0.7 * scale, pod.h, 0.7 * scale]} />
          <meshStandardMaterial {...materialProps(accent, palette, 0.55)} />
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

function CommandDeck({ accent, palette, scale, seed }: BuildingProps) {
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
        <meshStandardMaterial {...materialProps(accent, palette, 0.3)} />
      </mesh>
      <mesh position={[0, 1.9 * scale, 0]}>
        <boxGeometry args={[1.6 * scale, 1.8 * scale, 1.6 * scale]} />
        <meshStandardMaterial {...materialProps(accent, palette, 0.5)} />
      </mesh>
      {fins.map((fin, i) => (
        <mesh
          key={i}
          position={[Math.cos(fin.angle) * 2.2 * scale, fin.h / 2 + 0.8, Math.sin(fin.angle) * 2.2 * scale]}
          rotation={[0, -fin.angle, 0.25]}
        >
          <boxGeometry args={[0.25 * scale, fin.h, 1.1 * scale]} />
          <meshStandardMaterial {...materialProps(accent, palette, 0.7)} />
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

function DevStack({ accent, palette, scale, seed }: BuildingProps) {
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
          <meshStandardMaterial {...materialProps(accent, palette, 0.4 + (i % 3) * 0.15)} />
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

  const bounds = ARCHETYPE_BOUNDS[archetype];
  const [hovered, setHovered] = useState(false);
  const bodyRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    const node = beaconRef.current;
    if (node) {
      const targetY = bounds.h + 1.9 + Math.sin(performance.now() * 0.001 + position[0]) * 0.3;
      node.position.y = THREE.MathUtils.damp(node.position.y, targetY, 3, delta);
      node.rotation.y += delta * (selected ? 1.8 : 0.9);
    }
    const body = bodyRef.current;
    if (body) {
      const target = hovered || selected ? 1.045 : 1;
      const next = THREE.MathUtils.damp(body.scale.x, target, 8, delta);
      body.scale.setScalar(next);
    }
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
        <circleGeometry args={[3.6, 40]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={selected ? 0.16 : 0.07}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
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
      {/* invisible bounding volume — whole building is clickable/hoverable */}
      <mesh
        position={[0, bounds.h / 2 + 0.6, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          handleOver(e);
        }}
        onPointerOut={() => {
          setHovered(false);
          handleOut();
        }}
      >
        <cylinderGeometry args={[Math.max(bounds.w, bounds.d) * 0.75, Math.max(bounds.w, bounds.d) * 0.75, bounds.h + 4, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={bodyRef} position={[0, 0.4, 0]}>
        <Building
          accent={accent}
          palette={palette}
          quality={quality}
          scale={scale}
          seed={seed}
        />
        <FacadeWindows
          bounds={bounds}
          accent={accent}
          palette={palette}
          seed={seed}
        />
        <EdgeStrips bounds={bounds} accent={accent} />
        <EntrancePortal bounds={bounds} accent={accent} palette={palette} />
        <group position={[bounds.w * 0.3, 0, 0]}>
          <RoofAntenna bounds={bounds} accent={accent} palette={palette} />
        </group>
        {/* crown beacon */}
        <mesh position={[0, bounds.h + 2.4, 0]}>
          <octahedronGeometry args={[0.22]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={2}
            roughness={0.2}
            metalness={0.4}
          />
        </mesh>
      </group>
      {quality !== "low" ? (
        <Billboard position={[0, 0.4 + bounds.h + 1.7, 0]}>
          <Text
            fontSize={0.42}
            maxWidth={7}
            textAlign="center"
            color={palette.structureEmissive}
            outlineWidth={0.015}
            outlineColor="#05080a"
            anchorX="center"
            anchorY="middle"
          >
            {project.title}
          </Text>
        </Billboard>
      ) : null}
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
        position={[0, bounds.h + 1.9, 0]}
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
