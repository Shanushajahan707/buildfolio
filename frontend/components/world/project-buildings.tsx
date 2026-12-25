"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { PublicProjectSummary } from "@/types/project";
import { ARCHIPELAGO_CENTER, type ProjectIsland } from "./project-layout";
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
  lite = false,
}: {
  bounds: { w: number; h: number; d: number };
  accent: string;
  palette: WorldPalette;
  lite?: boolean;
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
      {lite ? null : (
        <mesh position={[0, doorY + doorH + 0.36, z + 0.34]}>
          <boxGeometry args={[doorW + 0.7, 0.03, 0.5]} />
          <meshBasicMaterial color={accent} transparent opacity={0.7} depthWrite={false} />
        </mesh>
      )}
      {/* door glow pool on the deck */}
      {lite ? null : (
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
      )}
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

/** Slim floor-slab bands wrapping each facade — reads as storeys, not a monolith. */
function FloorBands({
  bounds,
  accent,
}: {
  bounds: { w: number; h: number; d: number };
  accent: string;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const instances = useMemo(() => {
    const rows = Math.max(3, Math.min(12, Math.floor(bounds.h * 1.1)));
    const y0 = 0.55;
    const y1 = bounds.h - 0.35;
    const proud = 0.045;
    const thick = 0.035;
    const list: { position: THREE.Vector3; scale: THREE.Vector3 }[] = [];
    for (let r = 0; r < rows; r += 1) {
      const y = y0 + ((y1 - y0) * r) / Math.max(rows - 1, 1);
      list.push({
        position: new THREE.Vector3(0, y, bounds.d / 2 + proud),
        scale: new THREE.Vector3(bounds.w + proud * 2, thick, 0.02),
      });
      list.push({
        position: new THREE.Vector3(0, y, -bounds.d / 2 - proud),
        scale: new THREE.Vector3(bounds.w + proud * 2, thick, 0.02),
      });
      list.push({
        position: new THREE.Vector3(bounds.w / 2 + proud, y, 0),
        scale: new THREE.Vector3(0.02, thick, bounds.d + proud * 2),
      });
      list.push({
        position: new THREE.Vector3(-bounds.w / 2 - proud, y, 0),
        scale: new THREE.Vector3(0.02, thick, bounds.d + proud * 2),
      });
    }
    return list;
  }, [bounds]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    instances.forEach((inst, index) => {
      matrix.compose(inst.position, quaternion, inst.scale);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [instances]);

  if (instances.length === 0) return null;
  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, instances.length]}
      frustumCulled={false}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={accent} transparent opacity={0.22} depthWrite={false} />
    </instancedMesh>
  );
}

/** Low parapet rim around a roof edge — the detail that makes a box read as a building. */
function RoofParapet({
  w,
  d,
  y,
  accent,
  palette,
}: {
  w: number;
  d: number;
  y: number;
  accent: string;
  palette: WorldPalette;
}) {
  const t = 0.09;
  const h = 0.28;
  return (
    <group position={[0, y, 0]}>
      {(
        [
          [0, -d / 2 + t / 2, w, t],
          [0, d / 2 - t / 2, w, t],
          [-w / 2 + t / 2, 0, t, d - t * 2],
          [w / 2 - t / 2, 0, t, d - t * 2],
        ] as const
      ).map(([x, z, bw, bd], i) => (
        <mesh key={i} position={[x, h / 2, z]}>
          <boxGeometry args={[bw, h, bd]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={accent}
            emissiveIntensity={0.25}
            roughness={0.6}
            metalness={0.4}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Small rooftop plant — AC units, vents, water tanks. Sells "occupied building". */
function RoofPlant({
  top,
  w,
  d,
  accent,
  palette,
  seed,
}: {
  top: number;
  w: number;
  d: number;
  accent: string;
  palette: WorldPalette;
  seed: number;
}) {
  const units = useMemo(() => {
    const random = mulberry32(seed + 77);
    return Array.from({ length: 3 }, () => ({
      x: (random() - 0.5) * w * 0.45,
      z: (random() - 0.5) * d * 0.45,
      w: 0.35 + random() * 0.4,
      h: 0.3 + random() * 0.45,
      d: 0.35 + random() * 0.4,
    }));
  }, [w, d, seed]);
  return (
    <group position={[0, top, 0]}>
      {units.map((u, i) => (
        <mesh key={i} position={[u.x, u.h / 2, u.z]}>
          <boxGeometry args={[u.w, u.h, u.d]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={accent}
            emissiveIntensity={0.18}
            roughness={0.7}
            metalness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

function HqTower({ accent, palette, quality, scale, seed }: BuildingProps) {
  const bounds = ARCHETYPE_BOUNDS.hq;
  const podiumH = 0.7 * scale;
  const tiers = useMemo(() => {
    const w = bounds.w * scale;
    const d = bounds.d * scale;
    const h = bounds.h * scale;
    return [
      { y: podiumH, w: w * 1.18, d: d * 1.18, h: h * 0.42 },
      { y: podiumH + h * 0.42, w: w * 0.92, d: d * 0.92, h: h * 0.34 },
      { y: podiumH + h * 0.76, w: w * 0.68, d: d * 0.68, h: h * 0.24 },
    ];
  }, [bounds, scale, podiumH]);
  return (
    <group>
      {/* entrance podium */}
      <mesh position={[0, podiumH / 2, 0]}>
        <boxGeometry args={[bounds.w * scale * 1.3, podiumH, bounds.d * scale * 1.3]} />
        <meshStandardMaterial {...materialProps(accent, palette, 0.22)} />
      </mesh>
      {tiers.map((tier, i) => (
        <mesh key={i} position={[0, tier.y + tier.h / 2, 0]}>
          <boxGeometry args={[tier.w, tier.h, tier.d]} />
          <meshStandardMaterial {...materialProps(accent, palette, i === 2 ? 0.55 : 0.3)} />
        </mesh>
      ))}
      <RoofParapet
        w={tiers[2].w}
        d={tiers[2].d}
        y={tiers[2].y + tiers[2].h}
        accent={accent}
        palette={palette}
      />
      {quality !== "low" ? (
        <RoofPlant
          top={tiers[2].y + tiers[2].h}
          w={tiers[2].w}
          d={tiers[2].d}
          accent={accent}
          palette={palette}
          seed={seed}
        />
      ) : null}
    </group>
  );
}

function ResearchLab({ accent, palette, quality, scale, seed }: BuildingProps) {
  const bounds = ARCHETYPE_BOUNDS.lab;
  const w = bounds.w * scale;
  const d = bounds.d * scale;
  const h = bounds.h * scale;
  const teeth = useMemo(() => {
    const random = mulberry32(seed + 13);
    return [0, 1, 2, 3].map((i) => ({
      x: -w * 0.32 + (i / 3) * w * 0.64,
      h: h * (0.16 + random() * 0.1),
      ry: (random() - 0.5) * 0.35,
    }));
  }, [w, h, seed]);
  return (
    <group>
      {/* main low block */}
      <mesh position={[0, h * 0.32, 0]}>
        <boxGeometry args={[w, h * 0.64, d]} />
        <meshStandardMaterial {...materialProps(accent, palette, 0.3)} />
      </mesh>
      {/* sawtooth roof monitors — the lab signature */}
      {teeth.map((t, i) => (
        <mesh
          key={i}
          position={[t.x, h * 0.64 + t.h / 2, 0]}
          rotation={[0, 0, t.ry]}
        >
          <boxGeometry args={[w * 0.16, t.h, d * 0.8]} />
          <meshStandardMaterial {...materialProps(accent, palette, 0.6)} />
        </mesh>
      ))}
      <RoofParapet w={w} d={d} y={h * 0.64} accent={accent} palette={palette} />
      {/* rooftop observatory dome */}
      <mesh position={[w * 0.22, h * 0.64, -d * 0.15]}>
        <cylinderGeometry args={[w * 0.12, w * 0.14, h * 0.12, 14]} />
        <meshStandardMaterial {...materialProps(accent, palette, 0.4)} />
      </mesh>
      <mesh position={[w * 0.22, h * 0.64 + h * 0.12 + w * 0.05, -d * 0.15]}>
        <sphereGeometry args={[w * 0.11, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={0.7}
          transparent
          opacity={0.85}
          roughness={0.15}
          metalness={0.3}
        />
      </mesh>
      {quality !== "low" ? (
        <RoofPlant top={h * 0.64} w={w} d={d} accent={accent} palette={palette} seed={seed} />
      ) : null}
    </group>
  );
}

function MediaSpire({ accent, palette, quality, scale, seed }: BuildingProps) {
  const bounds = ARCHETYPE_BOUNDS.spire;
  const w = bounds.w * scale;
  const h = bounds.h * scale;
  const tiers = [
    { y: 0, w: w, h: h * 0.42 },
    { y: h * 0.42, w: w * 0.74, h: h * 0.34 },
    { y: h * 0.76, w: w * 0.5, h: h * 0.24 },
  ];
  return (
    <group>
      {tiers.map((tier, i) => (
        <mesh key={i} position={[0, tier.y + tier.h / 2, 0]}>
          <boxGeometry args={[tier.w, tier.h, tier.w * (1 - i * 0.12)]} />
          <meshStandardMaterial {...materialProps(accent, palette, 0.35 + i * 0.15)} />
        </mesh>
      ))}
      <RoofParapet
        w={tiers[2].w}
        d={tiers[2].w}
        y={tiers[2].y + tiers[2].h}
        accent={accent}
        palette={palette}
      />
      {/* broadcast mast rising from the crown */}
      <mesh position={[0, h + 0.7, 0]}>
        <cylinderGeometry args={[0.05 * scale, 0.1 * scale, 1.4 * scale, 6]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={accent}
          emissiveIntensity={0.5}
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>
      <mesh position={[0, h + 1.5, 0]}>
        <sphereGeometry args={[0.14 * scale, 10, 10]} />
        <meshBasicMaterial color={accent} />
      </mesh>
      {quality !== "low" ? (
        <RoofPlant top={h} w={tiers[2].w} d={tiers[2].w} accent={accent} palette={palette} seed={seed} />
      ) : null}
    </group>
  );
}

function CommunityHub({ accent, palette, scale, seed }: BuildingProps) {
  const bounds = ARCHETYPE_BOUNDS.hub;
  const w = bounds.w * scale;
  const d = bounds.d * scale;
  const h = bounds.h * scale;
  const columns = useMemo(() => {
    const random = mulberry32(seed + 31);
    const n = 6;
    return Array.from({ length: n }, (_, i) => ({
      x: -w * 0.32 + (i / (n - 1)) * w * 0.64,
      h: h * (0.55 + random() * 0.2),
    }));
  }, [w, h, seed]);
  return (
    <group>
      {/* main hall block */}
      <mesh position={[0, h * 0.36, -d * 0.04]}>
        <boxGeometry args={[w * 0.86, h * 0.72, d * 0.82]} />
        <meshStandardMaterial {...materialProps(accent, palette, 0.3)} />
      </mesh>
      {/* portico: colonnade + flat canopy slab across the front */}
      <group position={[0, 0, d * 0.44]}>
        {columns.map((c, i) => (
          <mesh key={i} position={[c.x, c.h / 2, 0]}>
            <cylinderGeometry args={[0.09 * scale, 0.11 * scale, c.h, 8]} />
            <meshStandardMaterial {...materialProps(accent, palette, 0.5)} />
          </mesh>
        ))}
        <mesh position={[0, h * 0.62, 0]}>
          <boxGeometry args={[w * 0.72, h * 0.1, d * 0.24]} />
          <meshStandardMaterial {...materialProps(accent, palette, 0.45)} />
        </mesh>
      </group>
      {/* hip roof — four-sided pyramid cap */}
      <mesh position={[0, h * 0.72 + h * 0.14, -d * 0.04]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[Math.max(w, d) * 0.48, h * 0.28, 4]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={accent}
          emissiveIntensity={0.4}
          roughness={0.5}
          metalness={0.5}
        />
      </mesh>
      {/* ridge crest light */}
      <mesh position={[0, h * 0.72 + h * 0.29, -d * 0.04]}>
        <sphereGeometry args={[0.16 * scale, 10, 10]} />
        <meshBasicMaterial color={accent} />
      </mesh>
    </group>
  );
}

function CommandDeck({ accent, palette, quality, scale, seed }: BuildingProps) {
  const bounds = ARCHETYPE_BOUNDS.deck;
  const w = bounds.w * scale;
  const d = bounds.d * scale;
  const h = bounds.h * scale;
  const bulkheads = useMemo(() => {
    const random = mulberry32(seed + 57);
    return [0, 1].map(() => ({
      x: (random() - 0.5) * w * 0.4,
      z: (random() - 0.5) * d * 0.3,
      w: w * (0.22 + random() * 0.12),
      h: h * (0.1 + random() * 0.08),
      d: d * (0.18 + random() * 0.1),
    }));
  }, [w, d, h, seed]);
  return (
    <group>
      {/* main slab */}
      <mesh position={[0, h * 0.38, 0]}>
        <boxGeometry args={[w, h * 0.76, d]} />
        <meshStandardMaterial {...materialProps(accent, palette, 0.28)} />
      </mesh>
      {/* recessed top deck */}
      <mesh position={[0, h * 0.76 + 0.06, 0]}>
        <boxGeometry args={[w * 0.82, 0.12, d * 0.82]} />
        <meshStandardMaterial
          color={palette.structureEmissive}
          emissive={accent}
          emissiveIntensity={0.5}
          roughness={0.4}
          metalness={0.4}
        />
      </mesh>
      {/* parapet around the deck edge */}
      <RoofParapet w={w * 0.94} d={d * 0.94} y={h * 0.76 + 0.1} accent={accent} palette={palette} />
      {/* rooftop bulkheads */}
      {bulkheads.map((b, i) => (
        <mesh key={i} position={[b.x, h * 0.76 + 0.12 + b.h / 2, b.z]}>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial {...materialProps(accent, palette, 0.35)} />
        </mesh>
      ))}
      {quality !== "low" ? (
        <RoofPlant
          top={h * 0.76 + 0.12}
          w={w * 0.7}
          d={d * 0.7}
          accent={accent}
          palette={palette}
          seed={seed}
        />
      ) : null}
    </group>
  );
}

function DevStack({ accent, palette, scale, seed }: BuildingProps) {
  const bounds = ARCHETYPE_BOUNDS.stack;
  const blocks = useMemo(() => {
    const random = mulberry32(seed + 91);
    // A small complex: shared podium + 3 offset towers of varying height.
    const podium = { w: bounds.w * scale * 1.25, h: 0.5 * scale, d: bounds.d * scale * 1.25 };
    const towers = [0, 1, 2].map((i) => {
      const angle = (i / 3) * Math.PI * 2 + random() * 0.5;
      const r = bounds.w * scale * 0.28;
      const h = bounds.h * scale * (0.45 + random() * 0.4);
      return {
        x: Math.cos(angle) * r,
        z: Math.sin(angle) * r,
        w: bounds.w * scale * (0.42 + random() * 0.2),
        d: bounds.d * scale * (0.42 + random() * 0.2),
        h,
      };
    });
    return { podium, towers };
  }, [bounds, scale, seed]);
  return (
    <group>
      <mesh position={[0, blocks.podium.h / 2, 0]}>
        <boxGeometry args={[blocks.podium.w, blocks.podium.h, blocks.podium.d]} />
        <meshStandardMaterial {...materialProps(accent, palette, 0.2)} />
      </mesh>
      {blocks.towers.map((t, i) => (
        <group key={i}>
          <mesh position={[t.x, blocks.podium.h + t.h / 2, t.z]}>
            <boxGeometry args={[t.w, t.h, t.d]} />
            <meshStandardMaterial {...materialProps(accent, palette, 0.32 + i * 0.1)} />
          </mesh>
          <RoofParapet
            w={t.w}
            d={t.d}
            y={blocks.podium.h + t.h}
            accent={accent}
            palette={palette}
          />
        </group>
      ))}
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
  // Archetype components multiply bounds by `scale` AND sit inside the
  // outer scaled group — the size they actually draw in local units is
  // bounds*scale. Detail layers (windows, entrance, strips) must use this
  // effective size or they end up buried inside the building.
  const localBounds = useMemo(
    () => ({
      w: bounds.w * scale,
      h: bounds.h * scale,
      d: bounds.d * scale,
    }),
    [bounds, scale],
  );
  // Face the entrance toward the archipelago district — the "street" all
  // project buildings front onto.
  const yaw = useMemo(() => {
    const dx = ARCHIPELAGO_CENTER[0] - position[0];
    const dz = ARCHIPELAGO_CENTER[2] - position[2];
    return Math.atan2(dx, dz);
  }, [position]);
  const [hovered, setHovered] = useState(false);
  const bodyRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    const node = beaconRef.current;
    if (node) {
      const targetY = localBounds.h + 1.9 + Math.sin(performance.now() * 0.001 + position[0]) * 0.3;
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
      {/* plaza pad — octagonal paved slab with a low curb, not a disc */}
      <mesh position={[0, -0.38, 0]} receiveShadow>
        <cylinderGeometry args={[3.0, 3.3, 0.75, 8]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          roughness={0.7}
          metalness={0.3}
        />
      </mesh>
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <cylinderGeometry args={[3.18, 3.18, 0.14, 8]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={accent}
          emissiveIntensity={0.12}
          roughness={0.6}
          metalness={0.35}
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
      {/* invisible bounding volume — whole building is clickable/hoverable.
          Slightly oversized for forgiving touch selection. */}
      <mesh
        position={[0, localBounds.h / 2 + 0.6, 0]}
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
        <cylinderGeometry args={[Math.max(localBounds.w, localBounds.d) * 0.9, Math.max(localBounds.w, localBounds.d) * 0.9, localBounds.h + 5, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* selection beam — unmistakable "you are here" marker */}
      {selected ? (
        <mesh position={[0, (localBounds.h + 5) / 2, 0]}>
          <cylinderGeometry args={[0.35, 0.6, localBounds.h + 5, 12, 1, true]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={0.3}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ) : null}
      {/* street-facing group — building, entrance and walkway all rotate
          together so the portal looks onto the archipelago "street" */}
      <group rotation={[0, yaw, 0]}>
        {/* walkway from the plaza pad to the entrance */}
        <mesh position={[0, 0.05, localBounds.d / 2 + 1.7]}>
          <boxGeometry args={[1.8, 0.09, 3.6]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            roughness={0.85}
            metalness={0.2}
          />
        </mesh>
        <mesh position={[0, 0.1, localBounds.d / 2 + 1.7]}>
          <boxGeometry args={[0.14, 0.02, 3.4]} />
          <meshBasicMaterial color={accent} transparent opacity={0.5} depthWrite={false} />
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
            bounds={localBounds}
            accent={accent}
            palette={palette}
            seed={seed}
          />
          <FloorBands bounds={localBounds} accent={accent} />
          <EdgeStrips bounds={localBounds} accent={accent} />
          <EntrancePortal
            bounds={localBounds}
            accent={accent}
            palette={palette}
            lite={quality === "low"}
          />
          <group position={[localBounds.w * 0.3, 0, 0]}>
            <RoofAntenna bounds={localBounds} accent={accent} palette={palette} />
          </group>
          {/* crown beacon */}
          <mesh position={[0, localBounds.h + 2.2, 0]}>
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
        {/* entrance marker */}
        <mesh
          position={[0, 0.9, localBounds.d / 2 + 1.2]}
          {...{ onClick: handleClick, onPointerOver: handleOver, onPointerOut: handleOut }}
        >
          <boxGeometry args={[0.5, 1.6, 0.2]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={1.6}
            roughness={0.3}
            metalness={0.4}
          />
        </mesh>
      </group>
      {quality !== "low" ? (
        <Billboard position={[0, 0.4 + localBounds.h + 1.7, 0]}>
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
      <mesh
        ref={beaconRef}
        position={[0, localBounds.h + 1.9, 0]}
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
