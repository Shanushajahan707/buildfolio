"use client";

import { Line, OrbitControls } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { WORLD_DESTINATIONS, type WorldDestination } from "./destinations";
import type { ProjectIsland } from "./project-layout";
import type { PathMonolith } from "./region-layout";
import { EcosystemWeb, KnowledgeSanctum } from "./region-meshes";
import type { TechNode } from "./tech-layout";
import type { EcosystemGraph } from "@/types/ecosystem";
import type { WorldPalette, WorldQuality } from "./theme";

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

interface SceneProps {
  palette: WorldPalette;
  quality: WorldQuality;
  particlesEnabled: boolean;
  selectedId: string | null;
  islands: ProjectIsland[];
  techNodes: TechNode[];
  pathMonoliths: PathMonolith[];
  ecoGraph: EcosystemGraph | null;
  ecoSatellites: { node: EcosystemGraph["nodes"][number]; position: [number, number, number] }[];
  onSelect: (destination: WorldDestination | null) => void;
  onSelectIsland: (island: ProjectIsland) => void;
  onSelectTech: (node: TechNode) => void;
  onSelectPath: (monolith: PathMonolith) => void;
  onSelectEcoNode: (slug: string) => void;
  orbitEnabled: boolean;
  autoRotate: boolean;
}

function EnvironmentRig({ palette, quality }: { palette: WorldPalette; quality: WorldQuality }) {
  const fogNear = quality === "low" ? 14 : 10;
  const fogFar = quality === "low" ? 46 : 70;
  return (
    <>
      <color attach="background" args={[palette.skyTop]} />
      <fog attach="fog" args={[palette.fogColor, fogNear, fogFar]} />
      <ambientLight color={palette.ambient} intensity={palette.lightIntensity * 0.7} />
      <hemisphereLight
        args={[palette.skyBottom, palette.terrainBase, palette.lightIntensity * 0.5]}
      />
      <directionalLight
        position={[18, 26, 12]}
        color={palette.key}
        intensity={palette.lightIntensity * 1.6}
        castShadow={quality === "high"}
        shadow-mapSize={[1024, 1024]}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <circleGeometry args={[90, 72]} />
        <meshStandardMaterial color={palette.terrainBase} roughness={0.95} metalness={0.05} />
      </mesh>
      <gridHelper
        args={[120, 60, palette.terrainAccent, palette.terrainAccent]}
        position={[0, 0, 0]}
      />
      {[18, 34, 52].map((radius) => (
        <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[radius - 0.15, radius + 0.15, 128]} />
          <meshBasicMaterial
            color={palette.terrainAccent}
            transparent
            opacity={0.35}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}

function NexusCore({ palette, quality }: { palette: WorldPalette; quality: WorldQuality }) {
  const towers = useMemo(() => {
    const random = mulberry32(0xc0de);
    const items: { position: [number, number, number]; size: [number, number, number] }[] = [];
    const count = quality === "low" ? 14 : quality === "balanced" ? 26 : 40;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + random() * 0.3;
      const radius = 2.5 + random() * 7;
      const height = 2 + random() * 9;
      items.push({
        position: [Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius],
        size: [0.7 + random() * 1.1, height, 0.7 + random() * 1.1],
      });
    }
    return items;
  }, [quality]);

  const spireHeight = quality === "low" ? 14 : 22;

  return (
    <group>
      <mesh position={[0, spireHeight / 2, 0]} castShadow={quality === "high"}>
        <cylinderGeometry args={[0.9, 1.6, spireHeight, 8]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={palette.structureEmissive}
          emissiveIntensity={0.55}
          roughness={0.4}
          metalness={0.5}
        />
      </mesh>
      <mesh position={[0, spireHeight + 1.2, 0]}>
        <octahedronGeometry args={[1.1]} />
        <meshStandardMaterial
          color={palette.structureEmissive}
          emissive={palette.structureEmissive}
          emissiveIntensity={1.4}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>
      {towers.map((tower, index) => (
        <mesh key={index} position={tower.position} castShadow={quality === "high"}>
          <boxGeometry args={tower.size} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={palette.structureEmissive}
            emissiveIntensity={0.22}
            roughness={0.55}
            metalness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

function DistrictPlatform({
  destination,
  palette,
  quality,
  selected,
  onSelect,
}: {
  destination: WorldDestination;
  palette: WorldPalette;
  quality: WorldQuality;
  selected: boolean;
  onSelect: (destination: WorldDestination) => void;
}) {
  const [x, , z] = destination.position;
  const radius = destination.id === "nexus" ? 0 : 7;
  const buildings = useMemo(() => {
    const random = mulberry32(x * 31 + z * 17 + 7);
    const items: { position: [number, number, number]; size: [number, number, number] }[] = [];
    const count = quality === "low" ? 4 : quality === "balanced" ? 8 : 12;
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const dist = 1 + random() * (radius - 2);
      const height = 0.8 + random() * 3.2;
      items.push({
        position: [
          Math.cos(angle) * dist,
          height / 2 + 0.4,
          Math.sin(angle) * dist,
        ],
        size: [0.5 + random() * 0.9, height, 0.5 + random() * 0.9],
      });
    }
    return items;
  }, [x, z, radius, quality]);

  const beaconRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    const node = beaconRef.current;
    if (!node) return;
    const targetY = 5.5 + Math.sin(performance.now() * 0.0012 + x) * 0.35;
    node.position.y = THREE.MathUtils.damp(node.position.y, targetY, 3, delta);
    node.rotation.y += delta * (selected ? 1.6 : 0.8);
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(destination);
  };

  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "pointer";
  };
  const handleOut = () => {
    document.body.style.cursor = "auto";
  };

  return (
    <group position={[x, 0, z]}>
      {destination.id !== "nexus" ? (
        <group>
          <mesh position={[0, -0.8, 0]} receiveShadow>
            <cylinderGeometry args={[radius, radius * 0.82, 1.6, 24]} />
            <meshStandardMaterial
              color={palette.structurePrimary}
              roughness={0.7}
              metalness={0.3}
            />
          </mesh>
          <mesh position={[0, -2.2, 0]}>
            <coneGeometry args={[radius * 0.82, 2.6, 24]} />
            <meshStandardMaterial
              color={palette.terrainBase}
              roughness={0.9}
              metalness={0.1}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[radius - 0.2, radius + 0.2, 64]} />
            <meshBasicMaterial
              color={palette.terrainAccent}
              transparent
              opacity={selected ? 0.8 : 0.4}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ) : null}

      {buildings.map((building, index) => (
        <mesh
          key={index}
          position={building.position}
          castShadow={quality === "high"}
        >
          <boxGeometry args={building.size} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={palette.structureEmissive}
            emissiveIntensity={selected ? 0.5 : 0.25}
            roughness={0.55}
            metalness={0.35}
          />
        </mesh>
      ))}

      <mesh
        ref={beaconRef}
        position={[0, 5.5, 0]}
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <octahedronGeometry args={[selected ? 0.9 : 0.65]} />
        <meshStandardMaterial
          color={palette.structureEmissive}
          emissive={palette.structureEmissive}
          emissiveIntensity={selected ? 2.2 : 1.3}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[1.1, 1.35, 32]} />
        <meshBasicMaterial
          color={palette.linkColor}
          transparent
          opacity={selected ? 0.9 : 0.45}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function ProjectIslandMesh({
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
  const radius = 2.4 * scale;

  const buildings = useMemo(() => {
    const random = mulberry32(
      project.slug.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0),
    );
    const items: { position: [number, number, number]; size: [number, number, number] }[] = [];
    const count = quality === "low" ? 2 : quality === "balanced" ? 3 : 4;
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const dist = random() * radius * 0.55;
      const height = (0.7 + random() * 1.8) * scale;
      items.push({
        position: [Math.cos(angle) * dist, height / 2 + 0.35, Math.sin(angle) * dist],
        size: [
          (0.4 + random() * 0.6) * scale,
          height,
          (0.4 + random() * 0.6) * scale,
        ],
      });
    }
    return items;
  }, [project.slug, radius, scale, quality]);

  const beaconRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    const node = beaconRef.current;
    if (!node) return;
    const targetY = 3.4 * scale + Math.sin(performance.now() * 0.001 + position[0]) * 0.25;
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
      <mesh position={[0, -0.7, 0]} receiveShadow>
        <cylinderGeometry args={[radius, radius * 0.8, 1.4, 18]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          roughness={0.75}
          metalness={0.25}
        />
      </mesh>
      <mesh position={[0, -2, 0]}>
        <coneGeometry args={[radius * 0.8, 2.2, 18]} />
        <meshStandardMaterial color={palette.terrainBase} roughness={0.9} />
      </mesh>
      {buildings.map((building, index) => (
        <mesh
          key={index}
          position={building.position}
          castShadow={quality === "high"}
        >
          <boxGeometry args={building.size} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={accent}
            emissiveIntensity={selected ? 0.8 : 0.4}
            roughness={0.5}
            metalness={0.4}
          />
        </mesh>
      ))}
      <mesh
        ref={beaconRef}
        position={[0, 3.4, 0]}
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

const TECH_CATEGORY_COLORS: Record<string, string> = {
  frontend: "#38bdf8",
  backend: "#2dd4bf",
  database: "#fbbf24",
  infrastructure: "#a78bfa",
  tool: "#94a3b8",
  design: "#f472b6",
};

function TechNodeMesh({
  node,
  palette,
  selected,
  onSelect,
}: {
  node: TechNode;
  palette: WorldPalette;
  selected: boolean;
  onSelect: (node: TechNode) => void;
}) {
  const { technology, position, scale } = node;
  const color = TECH_CATEGORY_COLORS[technology.category] ?? palette.structureEmissive;
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      group.rotation.y += delta * (selected ? 1.4 : 0.7);
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(node);
  };
  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "pointer";
  };
  const handleOut = () => {
    document.body.style.cursor = "auto";
  };

  return (
    <group position={position}>
      <group ref={groupRef} position={[0, 2.6 * scale, 0]} scale={scale}>
        <mesh
          onClick={handleClick}
          onPointerOver={handleOver}
          onPointerOut={handleOut}
        >
          <octahedronGeometry args={[selected ? 0.85 : 0.6]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={selected ? 2.4 : 1.2}
            roughness={0.2}
            metalness={0.4}
          />
        </mesh>
        <mesh position={[0, -1.1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 1.4, 6]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={color}
            emissiveIntensity={0.3}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.85, 0]}>
          <ringGeometry args={[0.7, 0.85, 24]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={selected ? 0.9 : 0.4}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

function EnergyLinks({ palette, quality }: { palette: WorldPalette; quality: WorldQuality }) {
  const links = useMemo(() => {
    return WORLD_DESTINATIONS.filter((d) => d.id !== "nexus").map((d) => {
      const mid: [number, number, number] = [
        d.position[0] * 0.45,
        7 + Math.abs(d.position[0]) * 0.08,
        d.position[2] * 0.45,
      ];
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 6, 0),
        new THREE.Vector3(...mid),
        new THREE.Vector3(d.position[0], 1.5, d.position[2]),
      );
      return curve.getPoints(quality === "low" ? 20 : 40);
    });
  }, [quality]);

  return (
    <group>
      {links.map((points, index) => (
        <Line
          key={index}
          points={points}
          color={palette.linkColor}
          transparent
          opacity={0.4}
          lineWidth={1.5}
        />
      ))}
    </group>
  );
}

function ParticleField({ palette, quality }: { palette: WorldPalette; quality: WorldQuality }) {
  const points = useRef<THREE.Points>(null);
  const count = quality === "low" ? 250 : quality === "balanced" ? 600 : 1200;
  const geometry = useMemo(() => {
    const random = mulberry32(0x5eed);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (random() - 0.5) * 110;
      positions[i * 3 + 1] = random() * 22;
      positions[i * 3 + 2] = (random() - 0.5) * 110;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [count]);

  useFrame((_, delta) => {
    const node = points.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.rotation.y += delta * 0.012;
  });

  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial
        size={0.09}
        color={palette.particleColor}
        transparent
        opacity={0.55 * palette.particleIntensity}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export type WorldControlsRef = React.RefObject<OrbitControlsImpl | null>;

function CameraRig({
  focus,
  controlsRef,
}: {
  focus: WorldDestination | null;
  controlsRef: WorldControlsRef;
}) {
  const settled = useRef(false);
  const lastFocusId = useRef<string | null>(null);

  useFrame((state, delta) => {
    if (!focus || !controlsRef.current) return;
    if (lastFocusId.current !== focus.id) {
      lastFocusId.current = focus.id;
      settled.current = false;
    }
    if (settled.current) return;

    const target = new THREE.Vector3(focus.position[0], 3.5, focus.position[2]);
    const desired = new THREE.Vector3(
      focus.position[0] + 10,
      12,
      focus.position[2] + 14,
    );
    controlsRef.current.target.lerp(target, 1 - Math.exp(-delta * 2.5));
    state.camera.position.lerp(desired, 1 - Math.exp(-delta * 2));
    controlsRef.current.update();

    const closeEnough =
      state.camera.position.distanceTo(desired) < 0.8 &&
      controlsRef.current.target.distanceTo(target) < 0.4;
    if (closeEnough) {
      settled.current = true;
    }
  });
  return null;
}

export default function NexusScene({
  palette,
  quality,
  particlesEnabled,
  selectedId,
  islands,
  techNodes,
  pathMonoliths,
  ecoGraph,
  ecoSatellites,
  focus,
  onSelect,
  onSelectIsland,
  onSelectTech,
  onSelectPath,
  onSelectEcoNode,
  orbitEnabled,
  autoRotate,
  controlsRef,
}: SceneProps & {
  focus: WorldDestination | null;
  controlsRef: WorldControlsRef;
}) {
  return (
    <>
      <EnvironmentRig palette={palette} quality={quality} />
      <NexusCore palette={palette} quality={quality} />
      {WORLD_DESTINATIONS.map((destination) => (
        <DistrictPlatform
          key={destination.id}
          destination={destination}
          palette={palette}
          quality={quality}
          selected={destination.id === selectedId}
          onSelect={onSelect}
        />
      ))}
      <EnergyLinks palette={palette} quality={quality} />
      {islands.map((island) => (
        <ProjectIslandMesh
          key={island.project.slug}
          island={island}
          palette={palette}
          quality={quality}
          selected={selectedId === `project:${island.project.slug}`}
          onSelect={onSelectIsland}
        />
      ))}
      {techNodes.map((node) => (
        <TechNodeMesh
          key={node.technology.name}
          node={node}
          palette={palette}
          selected={selectedId === `tech:${node.technology.name}`}
          onSelect={onSelectTech}
        />
      ))}
      <KnowledgeSanctum
        monoliths={pathMonoliths}
        palette={palette}
        selectedId={selectedId}
        onSelect={onSelectPath}
      />
      {ecoGraph ? (
        <EcosystemWeb
          graph={ecoGraph}
          satellites={ecoSatellites}
          palette={palette}
          quality={quality}
          selectedId={selectedId}
          onSelectNode={onSelectEcoNode}
        />
      ) : null}
      {particlesEnabled ? (
        <ParticleField palette={palette} quality={quality} />
      ) : null}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={orbitEnabled}
        autoRotate={autoRotate}
        autoRotateSpeed={0.5}
        enableDamping
        dampingFactor={0.08}
        minDistance={quality === "low" ? 14 : 8}
        maxDistance={110}
        maxPolarAngle={Math.PI / 2.15}
        target={[0, 3, 0]}
      />
      <CameraRig focus={focus} controlsRef={controlsRef} />
    </>
  );
}
