"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { WorldPalette, WorldQuality } from "./theme";

export const GUIDE_POSITION: [number, number, number] = [0, 0, 8];

function HoloMaterial({
  color,
  opacity,
}: {
  color: string;
  opacity: number;
}) {
  return (
    <meshBasicMaterial
      color={color}
      transparent
      opacity={opacity}
      side={THREE.DoubleSide}
      depthWrite={false}
      blending={THREE.AdditiveBlending}
    />
  );
}

export function AiGuide({
  palette,
  quality,
  selected,
  onSelect,
}: {
  palette: WorldPalette;
  quality: WorldQuality;
  selected: boolean;
  onSelect: () => void;
}) {
  const root = useRef<THREE.Group>(null);
  const holo = useRef<THREE.Group>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const reduced = useRef(false);

  useFrame((state, delta) => {
    if (!root.current || !holo.current) return;
    if (reduced.current === false) {
      reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    const t = state.clock.elapsedTime;
    if (reduced.current) return;
    holo.current.position.y = 3.1 + Math.sin(t * 1.4) * 0.18;
    holo.current.rotation.y = Math.sin(t * 0.5) * 0.25;
    if (ringA.current) ringA.current.rotation.z = t * 0.8;
    if (ringB.current) ringB.current.rotation.z = -t * 0.6;
    const pulse = selected ? 1.6 : 1 + Math.sin(t * 2.2) * 0.12;
    holo.current.scale.setScalar(THREE.MathUtils.lerp(holo.current.scale.x, pulse, 0.08));
    void delta;
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect();
  };

  const opacity = quality === "low" ? 0.5 : 0.75;

  return (
    <group ref={root} position={GUIDE_POSITION}>
      {/* Command platform */}
      <mesh position={[0, 0.25, 0]} receiveShadow={quality === "high"}>
        <cylinderGeometry args={[2.2, 2.6, 0.5, 32]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={palette.structureEmissive}
          emissiveIntensity={0.35}
          roughness={0.5}
          metalness={0.4}
        />
      </mesh>
      <mesh position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.7, 2.0, 48]} />
        <HoloMaterial color={palette.guideCore} opacity={opacity} />
      </mesh>
      {/* Invisible generous click target */}
      <mesh position={[0, 3, 0]} onClick={handleClick}>
        <cylinderGeometry args={[2.4, 2.4, 6, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <group ref={holo} position={[0, 3.1, 0]}>
        {/* Torso */}
        <mesh position={[0, 0.55, 0]}>
          <capsuleGeometry args={[0.42, 0.9, 6, 16]} />
          <HoloMaterial color={palette.guideHologram} opacity={opacity} />
        </mesh>
        {/* Chest core */}
        <mesh position={[0, 0.62, 0.4]}>
          <sphereGeometry args={[0.14, 16, 16]} />
          <meshBasicMaterial
            color={palette.guideCore}
            transparent
            opacity={1}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Head */}
        <mesh position={[0, 1.45, 0]}>
          <sphereGeometry args={[0.34, 20, 20]} />
          <HoloMaterial color={palette.guideHologram} opacity={opacity} />
        </mesh>
        {/* Visor */}
        <mesh position={[0, 1.47, 0.26]}>
          <boxGeometry args={[0.4, 0.09, 0.12]} />
          <meshBasicMaterial
            color={palette.guideCore}
            transparent
            opacity={1}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Shoulders */}
        <mesh position={[-0.52, 1.05, 0]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <HoloMaterial color={palette.guideHologram} opacity={opacity * 0.8} />
        </mesh>
        <mesh position={[0.52, 1.05, 0]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <HoloMaterial color={palette.guideHologram} opacity={opacity * 0.8} />
        </mesh>
        {/* Orbit rings */}
        <mesh ref={ringA} position={[0, 0.6, 0]} rotation={[Math.PI / 2.4, 0, 0]}>
          <torusGeometry args={[0.85, 0.02, 8, 48]} />
          <HoloMaterial color={palette.guideCore} opacity={opacity * 0.9} />
        </mesh>
        <mesh ref={ringB} position={[0, 1.0, 0]} rotation={[-Math.PI / 2.4, 0.4, 0]}>
          <torusGeometry args={[0.95, 0.015, 8, 48]} />
          <HoloMaterial color={palette.guideCore} opacity={opacity * 0.7} />
        </mesh>
        {/* Selection beacon */}
        {selected ? (
          <mesh position={[0, -1.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.1, 1.35, 48]} />
            <HoloMaterial color={palette.guideCore} opacity={0.9} />
          </mesh>
        ) : null}
      </group>
    </group>
  );
}
