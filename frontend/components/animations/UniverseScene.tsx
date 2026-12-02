"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

interface PointerState {
  x: number;
  y: number;
}

const PARTICLE_COUNT = 900;
const PARTICLE_COLORS = ["#2dd4bf", "#a7f3d0", "#5eead4", "#64748b"];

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

function DustField({ pointer }: { pointer: React.RefObject<PointerState> }) {
  const points = useRef<THREE.Points>(null);
  const elapsed = useRef(0);

  const geometry = useMemo(() => {
    const random = mulberry32(0x9e3779b9);
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const palette = PARTICLE_COLORS.map((hex) => new THREE.Color(hex));

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      positions[i * 3] = (random() - 0.5) * 18;
      positions[i * 3 + 1] = (random() - 0.5) * 11;
      positions[i * 3 + 2] = (random() - 0.5) * 9 - 2;

      const color = palette[Math.floor(random() * palette.length)];
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  useFrame((_, delta) => {
    const group = points.current;
    if (!group) {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    elapsed.current += delta;
    group.rotation.y += delta * 0.018;
    group.position.y = Math.sin(elapsed.current * 0.12) * 0.25;
    group.position.x = THREE.MathUtils.damp(
      group.position.x,
      (pointer.current?.x ?? 0) * 0.7,
      2,
      delta,
    );
    group.position.z = THREE.MathUtils.damp(
      group.position.z,
      (pointer.current?.y ?? 0) * 0.4,
      2,
      delta,
    );
  });

  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial
        size={0.035}
        vertexColors
        transparent
        opacity={0.75}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function ringGeometry(radius: number, segments = 160): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

interface RingSpec {
  radius: number;
  color: string;
  opacity: number;
  tilt: [number, number, number];
  spin: number;
}

const RINGS: RingSpec[] = [
  { radius: 2.6, color: "#2dd4bf", opacity: 0.16, tilt: [1.1, 0.3, 0.2], spin: 0.05 },
  { radius: 3.4, color: "#a7f3d0", opacity: 0.1, tilt: [0.6, 1.2, -0.4], spin: -0.035 },
  { radius: 4.4, color: "#5eead4", opacity: 0.06, tilt: [1.4, -0.5, 0.8], spin: 0.025 },
];

function OrbitalRings() {
  const rings = useRef<(THREE.LineLoop | null)[]>([]);
  const elapsed = useRef(0);
  const geometries = useMemo(() => RINGS.map((ring) => ringGeometry(ring.radius)), []);

  useFrame((_, delta) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    elapsed.current += delta;
    rings.current.forEach((ring, index) => {
      if (!ring) {
        return;
      }
      const spec = RINGS[index];
      ring.rotation.z += delta * spec.spin;
      ring.rotation.x = spec.tilt[0] + Math.sin(elapsed.current * 0.1 + index) * 0.08;
      ring.rotation.y = spec.tilt[1] + Math.cos(elapsed.current * 0.08 + index * 2) * 0.08;
    });
  });

  return (
    <group position={[0.6, 0, -3.5]}>
      {RINGS.map((spec, index) => (
        <lineLoop
          key={spec.radius}
          ref={(node) => {
            rings.current[index] = node;
          }}
          geometry={geometries[index]}
        >
          <lineBasicMaterial
            color={spec.color}
            transparent
            opacity={spec.opacity}
            depthWrite={false}
          />
        </lineLoop>
      ))}
    </group>
  );
}

export default function UniverseScene() {
  const pointer = useRef<PointerState>({ x: 0, y: 0 });

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 5], fov: 45 }}
      gl={{ antialias: true, alpha: true }}
    >
      <DustField pointer={pointer} />
      <OrbitalRings />
    </Canvas>
  );
}
