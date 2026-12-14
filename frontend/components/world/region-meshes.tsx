"use client";

import { Line } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { EcosystemGraph } from "@/types/ecosystem";
import type { PathMonolith } from "./region-layout";
import type { WorldPalette, WorldQuality } from "./theme";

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
