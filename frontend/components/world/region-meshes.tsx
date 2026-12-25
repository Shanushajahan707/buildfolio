"use client";

import { Line } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { EcosystemGraph } from "@/types/ecosystem";
import type { PathMonolith } from "./region-layout";
import type { WorldPalette, WorldQuality } from "./theme";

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

function usePointerHandlers(onActivate: () => void) {
  return {
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      onActivate();
    },
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      document.body.style.cursor = "auto";
    },
  };
}

function PathMonolithMesh({
  monolith,
  palette,
  selected,
  onSelect,
}: {
  monolith: PathMonolith;
  palette: WorldPalette;
  selected: boolean;
  onSelect: (monolith: PathMonolith) => void;
}) {
  const { path, position, scale } = monolith;
  const groupRef = useRef<THREE.Group>(null);
  const handlers = usePointerHandlers(() => onSelect(monolith));

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      group.rotation.y += delta * 0.4;
      group.position.y = Math.sin(performance.now() * 0.0009 + position[0]) * 0.3;
    }
  });

  const height = 3.2 * scale;
  const tint = path.featured ? palette.structureEmissive : palette.terrainAccent;

  return (
    <group position={position}>
      <group ref={groupRef} position={[0, height / 2 + 1.6, 0]} scale={scale}>
        <mesh {...handlers}>
          <boxGeometry args={[1.1, height, 1.1]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={tint}
            emissiveIntensity={selected ? 0.9 : 0.35}
            roughness={0.4}
            metalness={0.5}
          />
        </mesh>
        <mesh position={[0, height / 2 + 0.4, 0]} {...handlers}>
          <octahedronGeometry args={[0.55]} />
          <meshStandardMaterial
            color={tint}
            emissive={tint}
            emissiveIntensity={selected ? 2.2 : 1.1}
            roughness={0.2}
            metalness={0.4}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -height / 2 - 1.7, 0]}>
          <ringGeometry args={[1.0, 1.2, 32]} />
          <meshBasicMaterial
            color={tint}
            transparent
            opacity={selected ? 0.85 : 0.35}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[1.6 * scale, 1.3 * scale, 0.5, 16]} />
        <meshStandardMaterial color={palette.terrainBase} roughness={0.9} />
      </mesh>
    </group>
  );
}

export function KnowledgeSanctum({
  monoliths,
  palette,
  selectedId,
  onSelect,
}: {
  monoliths: PathMonolith[];
  palette: WorldPalette;
  selectedId: string | null;
  onSelect: (monolith: PathMonolith) => void;
}) {
  return (
    <>
      {monoliths.map((monolith) => (
        <PathMonolithMesh
          key={monolith.path.slug}
          monolith={monolith}
          palette={palette}
          selected={selectedId === `path:${monolith.path.slug}`}
          onSelect={onSelect}
        />
      ))}
    </>
  );
}

const RELATIONSHIP_COLORS: Record<string, string> = {
  "shared-technology": "#38bdf8",
  "same-category": "#a78bfa",
  "same-approach": "#fbbf24",
  "similar-complexity": "#94a3b8",
  "shared-architecture": "#f472b6",
};

function EcoSatelliteMesh({
  satellite,
  palette,
  quality,
  selected,
  onSelect,
}: {
  satellite: { node: EcosystemGraph["nodes"][number]; position: [number, number, number] };
  palette: WorldPalette;
  quality: WorldQuality;
  selected: boolean;
  onSelect: () => void;
}) {
  const { node, position } = satellite;
  const handlers = usePointerHandlers(onSelect);
  const size = (0.45 + Math.min(node.degree, 8) * 0.08) * (node.isFeatured ? 1.4 : 1);

  return (
    <group position={position}>
      <mesh position={[0, 1.6, 0]} {...handlers}>
        <sphereGeometry args={[size, 16, 16]} />
        <meshStandardMaterial
          color={node.accentColor || palette.structureEmissive}
          emissive={node.accentColor || palette.structureEmissive}
          emissiveIntensity={selected ? 2 : 0.9}
          roughness={0.3}
          metalness={0.4}
        />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[size * 0.5, size * 0.35, 1.6, 8]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={node.accentColor || palette.structureEmissive}
          emissiveIntensity={0.25}
          roughness={0.6}
          metalness={0.3}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[size + 0.5, size + 0.65, 24]} />
        <meshBasicMaterial
          color={palette.terrainAccent}
          transparent
          opacity={selected ? 0.9 : 0.3}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {quality !== "low" ? (
        <pointLight
          position={[0, 2.2, 0]}
          color={node.accentColor || palette.structureEmissive}
          intensity={selected ? 2.5 : 0.8}
          distance={9}
        />
      ) : null}
    </group>
  );
}

interface GroveNode {
  base: THREE.Vector3;
  top: THREE.Vector3;
  radius: number;
  color: THREE.Color;
}

/**
 * The Observatory grove — a forest of small luminous "seed" spheres on
 * slim stalks, threaded together by connection lines, so the district
 * reads as a living neural thicket rather than a generic platform.
 * Fully instanced: 2 draw calls for nodes+stalks, 1 for all the lines.
 */
export function EcosystemGrove({
  position,
  palette,
  quality,
}: {
  position: [number, number, number];
  palette: WorldPalette;
  quality: WorldQuality;
}) {
  const count = quality === "low" ? 36 : quality === "balanced" ? 64 : 96;
  const radius = quality === "low" ? 8.5 : 10.5;

  const { nodes, lineGeometry } = useMemo(() => {
    const random = mulberry32(0x3c0 | count);
    const paletteColors = [
      palette.structureEmissive,
      palette.terrainAccent,
      palette.guideCore,
      palette.linkColor,
    ];
    const nodes: GroveNode[] = [];
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      // density falls toward the rim so the grove has a natural edge
      const dist = Math.sqrt(random()) * radius;
      const stalkH = 0.9 + random() * 2.4;
      const base = new THREE.Vector3(
        Math.cos(angle) * dist,
        0,
        Math.sin(angle) * dist,
      );
      const top = new THREE.Vector3(
        base.x,
        stalkH,
        base.z,
      );
      nodes.push({
        base,
        top,
        radius: 0.16 + random() * 0.3,
        color: new THREE.Color(
          paletteColors[Math.floor(random() * paletteColors.length)],
        ),
      });
    }

    // Connect each node to its two nearest neighbours — a sparse web
    // of "roots" without O(n²) line explosion.
    const positions: number[] = [];
    const colors: number[] = [];
    const linkColor = new THREE.Color(palette.linkColor);
    const seen = new Set<string>();
    nodes.forEach((node, i) => {
      const nearest = nodes
        .map((other, j) => ({ j, d: node.top.distanceTo(other.top) }))
        .filter((entry) => entry.j !== i && entry.d < 5.5)
        .sort((a, b) => a.d - b.d)
        .slice(0, 2);
      for (const { j } of nearest) {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const other = nodes[j];
        const midY = Math.max(node.top.y, other.top.y) + 0.8;
        const mid = new THREE.Vector3(
          (node.top.x + other.top.x) / 2,
          midY,
          (node.top.z + other.top.z) / 2,
        );
        const curve = new THREE.QuadraticBezierCurve3(node.top, mid, other.top);
        const points = curve.getPoints(6);
        for (let p = 0; p < points.length - 1; p += 1) {
          positions.push(points[p].x, points[p].y, points[p].z);
          positions.push(points[p + 1].x, points[p + 1].y, points[p + 1].z);
          colors.push(linkColor.r, linkColor.g, linkColor.b);
          colors.push(linkColor.r, linkColor.g, linkColor.b);
        }
      }
    });
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    lineGeometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(colors, 3),
    );
    return { nodes, lineGeometry };
  }, [count, radius, palette]);

  const berryRef = useRef<THREE.InstancedMesh>(null);
  const stalkRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const berries = berryRef.current;
    const stalks = stalkRef.current;
    if (!berries || !stalks) return;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const unit = new THREE.Vector3(1, 1, 1);
    nodes.forEach((node, i) => {
      matrix.compose(node.top, quaternion, unit.clone().multiplyScalar(node.radius / 0.3));
      berries.setMatrixAt(i, matrix);
      berries.setColorAt(i, node.color);
      const stalkH = Math.max(node.top.y - node.base.y, 0.4);
      matrix.compose(
        new THREE.Vector3(node.base.x, node.base.y + stalkH / 2, node.base.z),
        quaternion,
        new THREE.Vector3(1, stalkH, 1),
      );
      stalks.setMatrixAt(i, matrix);
    });
    berries.instanceMatrix.needsUpdate = true;
    stalks.instanceMatrix.needsUpdate = true;
    if (berries.instanceColor) berries.instanceColor.needsUpdate = true;
  }, [nodes]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    group.rotation.y += delta * 0.05;
    void state;
  });

  return (
    <group ref={groupRef} position={position}>
      <instancedMesh
        ref={berryRef}
        args={[undefined, undefined, nodes.length]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[0.3, 1]} />
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
      <instancedMesh
        ref={stalkRef}
        args={[undefined, undefined, nodes.length]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.035, 0.06, 1, 5]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={palette.structureEmissive}
          emissiveIntensity={0.3}
          roughness={0.6}
          metalness={0.4}
        />
      </instancedMesh>
      <lineSegments geometry={lineGeometry} frustumCulled={false}>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}

export function EcosystemWeb({
  graph,
  satellites,
  palette,
  quality,
  selectedId,
  onSelectNode,
}: {
  graph: EcosystemGraph;
  satellites: { node: EcosystemGraph["nodes"][number]; position: [number, number, number] }[];
  palette: WorldPalette;
  quality: WorldQuality;
  selectedId: string | null;
  onSelectNode: (slug: string) => void;
}) {
  const positionBySlug = useMemo(() => {
    const map = new Map<string, [number, number, number]>();
    for (const satellite of satellites) {
      map.set(satellite.node.slug, satellite.position);
    }
    return map;
  }, [satellites]);

  const edges = useMemo(() => {
    return graph.relationships
      .map((rel) => {
        const source = positionBySlug.get(rel.sourceSlug);
        const target = positionBySlug.get(rel.targetSlug);
        if (!source || !target) return null;
        const mid: [number, number, number] = [
          (source[0] + target[0]) / 2,
          6 + rel.strength * 0.15,
          (source[2] + target[2]) / 2,
        ];
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(source[0], 1.8, source[2]),
          new THREE.Vector3(...mid),
          new THREE.Vector3(target[0], 1.8, target[2]),
        );
        return {
          id: rel.id,
          points: curve.getPoints(quality === "low" ? 16 : 32),
          color: RELATIONSHIP_COLORS[rel.type] ?? palette.linkColor,
          opacity: Math.min(0.85, 0.25 + rel.strength / 100),
        };
      })
      .filter((edge): edge is NonNullable<typeof edge> => edge !== null);
  }, [graph.relationships, positionBySlug, palette.linkColor, quality]);

  return (
    <>
      {edges.map((edge) => (
        <Line
          key={edge.id}
          points={edge.points}
          color={edge.color}
          transparent
          opacity={edge.opacity}
          lineWidth={1.2}
        />
      ))}
      {satellites.map((satellite) => (
        <EcoSatelliteMesh
          key={satellite.node.slug}
          satellite={satellite}
          palette={palette}
          quality={quality}
          selected={selectedId === `eco:${satellite.node.slug}`}
          onSelect={() => onSelectNode(satellite.node.slug)}
        />
      ))}
    </>
  );
}
