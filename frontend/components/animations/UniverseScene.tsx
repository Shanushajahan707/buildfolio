"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

function Rig() {
  const group = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!group.current) {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    group.current.rotation.y += delta * 0.16;
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.22) * 0.08;
    group.current.position.x = state.pointer.x * 0.45;
    group.current.position.y = state.pointer.y * 0.28;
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
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 5], fov: 45 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.7} />
      <pointLight position={[4, 4, 4]} intensity={2} color="#a7f3d0" />
      <pointLight position={[-4, -2, 2]} intensity={1.4} color="#2dd4bf" />
      <Rig />
    </Canvas>
  );
}
