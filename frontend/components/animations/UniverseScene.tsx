"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";

interface PointerState {
  x: number;
  y: number;
}

function Rig({ pointer }: { pointer: React.RefObject<PointerState> }) {
  const group = useRef<THREE.Group>(null);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    if (!group.current) {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    elapsed.current += delta;
    group.current.rotation.y += delta * 0.16;
    group.current.rotation.x = Math.sin(elapsed.current * 0.22) * 0.08;
    group.current.position.x = (pointer.current?.x ?? 0) * 0.45;
    group.current.position.y = (pointer.current?.y ?? 0) * 0.28;
  });

  return (
    <group ref={group} position={[1.4, -0.2, -2]}>
      <mesh>
        <icosahedronGeometry args={[1.45, 1]} />
        <meshStandardMaterial
          color="#5eead4"
          wireframe
          transparent
          opacity={0.28}
        />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial
          color="#a7f3d0"
          wireframe
          transparent
          opacity={0.42}
        />
      </mesh>
      <mesh>
        <torusKnotGeometry args={[0.42, 0.08, 96, 12]} />
        <meshStandardMaterial
          color="#2dd4bf"
          wireframe
          transparent
          opacity={0.36}
        />
      </mesh>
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
      <ambientLight intensity={0.7} />
      <pointLight position={[4, 4, 4]} intensity={2} color="#a7f3d0" />
      <pointLight position={[-4, -2, 2]} intensity={1.4} color="#2dd4bf" />
      <Rig pointer={pointer} />
    </Canvas>
  );
}
