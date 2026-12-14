"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { AdminThemeTokens, AdminThemeWorld } from "@/types/admin";

interface PreviewPalette {
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  ambient: string;
  key: string;
  lightIntensity: number;
  terrainBase: string;
  terrainAccent: string;
  structurePrimary: string;
  structureEmissive: string;
  particles: boolean;
  particleIntensity: number;
}

function resolvePalette(tokens: AdminThemeTokens, world: AdminThemeWorld): PreviewPalette {
  const colors = tokens.colors;
  return {
    skyTop: world.sky?.top ?? colors.background,
    skyBottom: world.sky?.bottom ?? colors.surface,
    fogColor: world.fog?.color ?? colors.background,
    fogDensity: world.fog?.density ?? 0.35,
    ambient: world.lighting?.ambient ?? colors.muted,
    key: world.lighting?.key ?? colors.primary,
    lightIntensity: world.lighting?.intensity ?? 1.2,
    terrainBase: world.terrain?.base ?? colors.surface,
    terrainAccent: world.terrain?.accent ?? colors.primary,
    structurePrimary: world.structures?.primary ?? colors.raised,
    structureEmissive: world.structures?.emissive ?? colors.accent,
    particles: world.effects?.particles ?? true,
    particleIntensity: world.effects?.intensity ?? 1,
  };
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

const BUILDING_COUNT = 48;

function CityBlocks({ palette }: { palette: PreviewPalette }) {
  const group = useRef<THREE.Group>(null);
  const buildings = useMemo(() => {
    const random = mulberry32(0x51ab);
    const items: { position: [number, number, number]; size: [number, number, number] }[] = [];
    for (let i = 0; i < BUILDING_COUNT; i += 1) {
      const angle = random() * Math.PI * 2;
      const radius = 3.5 + random() * 9;
      const height = 0.6 + random() * 2.8;
      items.push({
        position: [Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius],
        size: [0.4 + random() * 0.8, height, 0.4 + random() * 0.8],
      });
    }
    return items;
  }, []);

  useFrame((_, delta) => {
    const node = group.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    node.rotation.y += delta * 0.05;
  });

  return (
    <group ref={group}>
      {buildings.map((building, index) => (
        <mesh key={index} position={building.position}>
          <boxGeometry args={building.size} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={palette.structureEmissive}
            emissiveIntensity={0.35}
            roughness={0.6}
            metalness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

function GroundGrid({ palette }: { palette: PreviewPalette }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[16, 64]} />
        <meshStandardMaterial color={palette.terrainBase} roughness={0.9} metalness={0.1} />
      </mesh>
      <gridHelper
        args={[32, 32, palette.terrainAccent, palette.terrainAccent]}
        position={[0, 0.01, 0]}
      />
    </group>
  );
}

function AmbientParticles({ palette }: { palette: PreviewPalette }) {
  const points = useRef<THREE.Points>(null);
  const count = 350;
  const geometry = useMemo(() => {
    const random = mulberry32(0xbeef);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (random() - 0.5) * 24;
      positions[i * 3 + 1] = random() * 10;
      positions[i * 3 + 2] = (random() - 0.5) * 24;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useFrame((_, delta) => {
    const node = points.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    node.rotation.y += delta * 0.03;
  });

  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial
        size={0.06}
        color={palette.structureEmissive}
        transparent
        opacity={0.5 * palette.particleIntensity}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function WorldPreviewScene({
  tokens,
  world,
}: {
  tokens: AdminThemeTokens;
  world: AdminThemeWorld;
}) {
  const palette = useMemo(() => resolvePalette(tokens, world), [tokens, world]);

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 7, 14], fov: 50 }}
      gl={{ antialias: true, alpha: false }}
    >
      <color attach="background" args={[palette.skyTop]} />
      <fog attach="fog" args={[palette.fogColor, 10, 26]} />
      <ambientLight color={palette.ambient} intensity={palette.lightIntensity} />
      <directionalLight
        position={[6, 10, 4]}
        color={palette.key}
        intensity={palette.lightIntensity * 1.5}
      />
      <GroundGrid palette={palette} />
      <CityBlocks palette={palette} />
      {palette.particles ? <AmbientParticles palette={palette} /> : null}
    </Canvas>
  );
}
