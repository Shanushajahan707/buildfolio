"use client";

import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import type { ThreeEvent, ThreeElements } from "@react-three/fiber";
import * as THREE from "three";
import { WORLD_DESTINATIONS, type WorldDestination } from "../destinations";
import {
  buildCityLayout,
  pointToSegment,
  type RoadSegment,
} from "./city-layout";
import type { WorldPalette, WorldQuality } from "../theme";

interface InstanceItem {
  position: [number, number, number];
  scale?: number | [number, number, number];
  rotation?: [number, number, number];
  color?: string | THREE.Color;
}

type InstancesProps = Omit<
  ThreeElements["instancedMesh"],
  "args" | "children" | "ref"
> & {
  items: InstanceItem[];
  children?: ReactNode;
};

/**
 * Minimal instancing wrapper: one draw call per item list. Item arrays
 * are memoized by the caller and stable for a given quality tier.
 */
function Instances({ items, children, ...props }: InstancesProps) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const scale = new THREE.Vector3();
    items.forEach((item, index) => {
      const s = item.scale ?? 1;
      if (typeof s === "number") scale.set(s, s, s);
      else scale.set(s[0], s[1], s[2]);
      euler.set(
        item.rotation?.[0] ?? 0,
        item.rotation?.[1] ?? 0,
        item.rotation?.[2] ?? 0,
      );
      quaternion.setFromEuler(euler);
      position.set(item.position[0], item.position[1], item.position[2]);
      matrix.compose(position, quaternion, scale);
      mesh.setMatrixAt(index, matrix);
      if (item.color !== undefined) {
        mesh.setColorAt(
          index,
          item.color instanceof THREE.Color
            ? item.color
            : new THREE.Color(item.color),
        );
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.count = items.length;
  }, [items]);

  if (items.length === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      frustumCulled={false}
      {...props}
    >
      {children}
    </instancedMesh>
  );
}

const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

function destinationAt(x: number, z: number): WorldDestination | null {
  let best: WorldDestination | null = null;
  let bestDist = Infinity;
  for (const destination of WORLD_DESTINATIONS) {
    const dist = Math.hypot(
      x - destination.position[0],
      z - destination.position[2],
    );
    if (dist < bestDist) {
      bestDist = dist;
      best = destination;
    }
  }
  return best;
}

/** Nearest road endpoint's district — used for click-on-road travel. */
function roadEndpointDestination(
  segment: RoadSegment,
  x: number,
  z: number,
): WorldDestination | null {
  const da = Math.hypot(x - segment.ax, z - segment.az);
  const db = Math.hypot(x - segment.bx, z - segment.bz);
  return destinationAt(db < da ? segment.bx : segment.ax, db < da ? segment.bz : segment.az);
}

export function CityGround({
  palette,
  quality,
  selectedId,
  onSelect,
}: {
  palette: WorldPalette;
  quality: WorldQuality;
  selectedId: string | null;
  onSelect: (destination: WorldDestination | null) => void;
}) {
  const layout = useMemo(() => buildCityLayout(quality), [quality]);

  const colors = useMemo(
    () => ({
      road: new THREE.Color(palette.terrainBase).lerp(
        new THREE.Color("#000000"),
        0.45,
      ),
      trunk: new THREE.Color(palette.terrainBase).multiplyScalar(0.75),
      plaza: new THREE.Color(palette.structurePrimary).lerp(
        new THREE.Color(palette.structureEmissive),
        0.14,
      ),
      park: new THREE.Color(palette.terrainBase).lerp(
        new THREE.Color(palette.structurePrimary),
        0.4,
      ),
    }),
    [palette],
  );

  const canopyColor = (tone: number) =>
    new THREE.Color(palette.terrainAccent).lerp(
      new THREE.Color(palette.structureEmissive),
      tone,
    );

  const roadItems = useMemo<InstanceItem[]>(
    () =>
      layout.roads.map((s) => ({
        position: [s.x, 0, s.z],
        scale: [s.length + 1.4, 0.12, 2.6] as [number, number, number],
        rotation: [0, -s.angle, 0],
      })),
    [layout],
  );

  const edgeItems = useMemo<InstanceItem[]>(() => {
    const items: InstanceItem[] = [];
    for (const s of layout.roads) {
      const perpX = -Math.sin(s.angle);
      const perpZ = Math.cos(s.angle);
      for (const side of [-1, 1] as const) {
        items.push({
          position: [
            s.x + perpX * side * 1.34,
            0.075,
            s.z + perpZ * side * 1.34,
          ],
          scale: [s.length + 1.4, 0.05, 0.2] as [number, number, number],
          rotation: [0, -s.angle, 0],
        });
      }
    }
    return items;
  }, [layout]);

  const dashItems = useMemo<InstanceItem[]>(
    () =>
      layout.dashes.map((d) => ({
        position: [d.x, 0.1, d.z],
        scale: [0.9, 0.02, 0.14] as [number, number, number],
        rotation: [0, -d.angle, 0],
      })),
    [layout],
  );

  const lampPoleItems = useMemo<InstanceItem[]>(
    () =>
      layout.lamps.map((lamp) => ({
        position: [lamp.x, 1.7, lamp.z],
        scale: [1, 3.4, 1],
      })),
    [layout],
  );

  const lampHeadItems = useMemo<InstanceItem[]>(
    () =>
      layout.lamps.map((lamp) => ({
        position: [lamp.x, 3.45, lamp.z],
      })),
    [layout],
  );

  const parkItems = useMemo<InstanceItem[]>(
    () =>
      layout.parks.map((park) => ({
        position: [park.x, 0.03, park.z],
        scale: [park.radius, park.radius, 1] as [number, number, number],
        rotation: FLAT,
      })),
    [layout],
  );

  const parkRingItems = useMemo<InstanceItem[]>(
    () =>
      layout.parks.map((park) => ({
        position: [park.x, 0.045, park.z],
        scale: [park.radius, park.radius, 1] as [number, number, number],
        rotation: FLAT,
      })),
    [layout],
  );

  const pondItems = useMemo<InstanceItem[]>(
    () =>
      layout.ponds.map((pond) => ({
        position: [pond.x, 0.06, pond.z],
        scale: [pond.radius, pond.radius, 1] as [number, number, number],
        rotation: FLAT,
      })),
    [layout],
  );

  const trunkItems = useMemo<InstanceItem[]>(
    () =>
      layout.trees.map((tree) => ({
        position: [tree.x, 0.55 * tree.scale, tree.z],
        scale: [tree.scale, 1.1 * tree.scale, tree.scale] as [
          number,
          number,
          number,
        ],
      })),
    [layout],
  );

  const canopyItems = useMemo<InstanceItem[]>(
    () =>
      layout.trees.map((tree) => ({
        position: [tree.x, 1.35 * tree.scale, tree.z],
        scale: [
          1.3 * tree.scale,
          1.5 * tree.scale,
          1.3 * tree.scale,
        ] as [number, number, number],
        color: canopyColor(tree.tone),
      })),
    // canopyColor derives from palette; layout.trees is stable per quality
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layout, palette],
  );

  const plazaDiscItems = useMemo<InstanceItem[]>(
    () =>
      layout.plazas.map((plaza) => ({
        position: [plaza.x, 0.115, plaza.z],
        scale: [plaza.radius, plaza.radius, 1] as [number, number, number],
        rotation: FLAT,
      })),
    [layout],
  );

  const plazaRingItems = useMemo<InstanceItem[]>(
    () =>
      layout.plazas.map((plaza) => ({
        position: [plaza.x, 0.13, plaza.z],
        scale: [plaza.radius, plaza.radius, 1] as [number, number, number],
        rotation: FLAT,
        color:
          plaza.id === selectedId
            ? new THREE.Color(palette.structureEmissive)
            : new THREE.Color(palette.terrainAccent).multiplyScalar(0.55),
      })),
    [layout, selectedId, palette],
  );

  // Low curb blocks ringing each district plaza — the "edge of the
  // neighborhood" that separates pavement from green space.
  const curbItems = useMemo<InstanceItem[]>(() => {
    const items: InstanceItem[] = [];
    for (const plaza of layout.plazas) {
      const count = Math.max(16, Math.floor(plaza.radius * 5));
      const curbRadius = plaza.radius - 0.7;
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2;
        items.push({
          position: [
            plaza.x + Math.cos(angle) * curbRadius,
            0.22,
            plaza.z + Math.sin(angle) * curbRadius,
          ],
          scale: [0.62, 0.36, 0.3] as [number, number, number],
          rotation: [0, Math.PI / 2 - angle, 0],
        });
      }
    }
    return items;
  }, [layout]);

  const handleGroundClick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 8) return;
    event.stopPropagation();
    const { x, z } = event.point;

    // District plazas first — clicking the paved area around a district
    // travels there.
    let best: WorldDestination | null = null;
    let bestDist = Infinity;
    for (const plaza of layout.plazas) {
      const dist = Math.hypot(x - plaza.x, z - plaza.z);
      if (dist < plaza.radius + 3.5 && dist < bestDist) {
        bestDist = dist;
        best = WORLD_DESTINATIONS.find((d) => d.id === plaza.id) ?? null;
      }
    }
    if (best) {
      onSelect(best);
      return;
    }

    // Clicking a road travels to the nearer endpoint's district.
    let roadHit: { segment: RoadSegment; dist: number } | null = null;
    for (const segment of layout.roads) {
      const dist = pointToSegment(x, z, segment);
      if (dist < 2.4 && (!roadHit || dist < roadHit.dist)) {
        roadHit = { segment, dist };
      }
    }
    if (roadHit) {
      const destination = roadEndpointDestination(roadHit.segment, x, z);
      if (destination) onSelect(destination);
    }
  };

  return (
    <group>
      {/* parks */}
      <Instances items={parkItems}>
        <circleGeometry args={[1, 28]} />
        <meshStandardMaterial
          color={colors.park}
          roughness={1}
          metalness={0}
          emissive={palette.terrainAccent}
          emissiveIntensity={0.05}
        />
      </Instances>
      <Instances items={parkRingItems}>
        <ringGeometry args={[0.965, 1, 40]} />
        <meshBasicMaterial
          color={palette.terrainAccent}
          transparent
          opacity={0.28}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </Instances>
      {/* ponds */}
      <Instances items={pondItems}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial
          color={palette.linkColor}
          transparent
          opacity={0.4}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </Instances>

      {/* roads */}
      <Instances items={roadItems} receiveShadow={quality === "high"}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={colors.road} roughness={0.95} metalness={0.05} />
      </Instances>
      <Instances items={edgeItems}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial
          color={palette.terrainAccent}
          transparent
          opacity={0.5}
          depthWrite={false}
        />
      </Instances>
      <Instances items={dashItems}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial
          color={palette.terrainAccent}
          transparent
          opacity={0.35}
          depthWrite={false}
        />
      </Instances>

      {/* street lamps — poles + glowing heads, two draw calls total */}
      <Instances items={lampPoleItems}>
        <cylinderGeometry args={[0.07, 0.11, 1, 6]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          roughness={0.6}
          metalness={0.4}
        />
      </Instances>
      <Instances items={lampHeadItems}>
        <sphereGeometry args={[0.17, 10, 10]} />
        <meshBasicMaterial color={palette.terrainAccent} />
      </Instances>

      {/* trees — trunks + tinted canopies */}
      <Instances items={trunkItems}>
        <cylinderGeometry args={[0.09, 0.15, 1, 6]} />
        <meshStandardMaterial color={colors.trunk} roughness={0.9} metalness={0} />
      </Instances>
      <Instances items={canopyItems}>
        <icosahedronGeometry args={[0.8, 0]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={palette.terrainAccent}
          emissiveIntensity={0.28}
          roughness={0.85}
          metalness={0}
        />
      </Instances>

      {/* district plazas */}
      <Instances items={plazaDiscItems}>
        <circleGeometry args={[1, 36]} />
        <meshStandardMaterial color={colors.plaza} roughness={0.85} metalness={0.1} />
      </Instances>
      <Instances items={plazaRingItems}>
        <ringGeometry args={[0.93, 0.99, 48]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.85}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </Instances>
      <Instances items={curbItems}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          roughness={0.8}
          metalness={0.15}
        />
      </Instances>

      {/* invisible travel surface — click a plaza or road to fly there */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 0]}
        onClick={handleGroundClick}
      >
        <circleGeometry args={[82, 64]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
