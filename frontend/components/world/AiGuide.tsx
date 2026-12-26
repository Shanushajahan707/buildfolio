"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GUIDE_NAME } from "./guide-data";
import type { WorldPalette, WorldQuality } from "./theme";

export const GUIDE_POSITION: [number, number, number] = [0, 0, 8];

/** Where ULTRON's kiosk stands on the hub forecourt. */
export const GUIDE_KIOSK_POSITION: [number, number, number] = [8, 0, 10];

/**
 * ULTRON — a kiosk hologram on the Central Hub forecourt. It reads as a
 * guide entity living in the city rather than a decorative sky object.
 * Click target opens the guide console.
 */
export function GrandGuide({
  palette,
  quality,
  selected,
  onSelect,
  position = GUIDE_KIOSK_POSITION,
}: {
  palette: WorldPalette;
  quality: WorldQuality;
  selected: boolean;
  onSelect: () => void;
  position?: [number, number, number];
}) {
  const root = useRef<THREE.Group>(null);
  const figure = useRef<THREE.Group>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const ringC = useRef<THREE.Mesh>(null);
  const label = useRef<THREE.Sprite>(null);
  const greet = useRef<THREE.Sprite>(null);
  const worldPos = useRef(new THREE.Vector3());
  const reduced = useRef<boolean | null>(null);

  // Proximity greeting bubble — appears when the camera comes near the
  // kiosk so first-time visitors discover ULTRON is clickable.
  const greetTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "rgba(6,12,20,0.8)";
      ctx.strokeStyle = palette.guideCore;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(8, 16, 496, 94, 18);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(232, 108);
      ctx.lineTo(258, 108);
      ctx.lineTo(244, 126);
      ctx.closePath();
      ctx.fillStyle = "rgba(6,12,20,0.8)";
      ctx.fill();
      ctx.font = '600 36px "Quicksand", ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = palette.guideCore;
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#eaf6ff";
      ctx.fillText("Need a guide? Click ULTRON", 256, 66);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 4;
    return texture;
  }, [palette.guideCore]);

  // Nameplate texture — drawn once with a sans fallback, then redrawn
  // when the Quicksand webfont finishes loading (if it can be fetched).
  const [labelTexture, setLabelTexture] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    let cancelled = false;
    const draw = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        gradient.addColorStop(0, "rgba(0,0,0,0)");
        gradient.addColorStop(0.18, "rgba(0,0,0,0.55)");
        gradient.addColorStop(0.82, "rgba(0,0,0,0.55)");
        gradient.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 26, canvas.width, 76);
        ctx.strokeStyle = palette.guideCore;
        ctx.lineWidth = 3;
        ctx.strokeRect(6, 30, canvas.width - 12, 68);
        ctx.font = '600 44px "Quicksand", ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = palette.guideCore;
        ctx.shadowBlur = 18;
        ctx.fillStyle = palette.guideCore;
        ctx.fillText(`✦ ${GUIDE_NAME}`, canvas.width / 2, 52);
        ctx.font = '500 24px "Quicksand", ui-sans-serif, system-ui, sans-serif';
        ctx.shadowBlur = 8;
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillText("AI EXPLORATION GUIDE", canvas.width / 2, 92);
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.anisotropy = 4;
      if (!cancelled) setLabelTexture(texture);
    };
    draw();
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Quicksand:wght@500;600;700&display=swap";
    document.head.appendChild(link);
    document.fonts
      .load('600 44px "Quicksand"')
      .then(() => {
        if (!cancelled) draw();
      })
      .catch(() => {
        /* offline — the cursive fallback already rendered */
      });
    return () => {
      cancelled = true;
      link.remove();
    };
  }, [palette.guideCore]);

  useFrame((state, delta) => {
    if (!figure.current || !root.current) return;
    if (reduced.current === null) {
      reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    if (reduced.current) return;
    const t = state.clock.elapsedTime;
    figure.current.position.y = 5.0 + Math.sin(t * 0.9) * 0.5;

    // Proximity: when the camera comes near the kiosk ULTRON turns to
    // face the visitor, pulses with attention and shows the greeting.
    root.current.getWorldPosition(worldPos.current);
    const camera = state.camera.position;
    const near =
      camera.distanceTo(worldPos.current) < 32 && !selected;
    if (near) {
      const target = Math.atan2(
        camera.x - worldPos.current.x,
        camera.z - worldPos.current.z,
      );
      figure.current.rotation.y = THREE.MathUtils.damp(
        figure.current.rotation.y,
        target,
        5,
        delta,
      );
    } else {
      figure.current.rotation.y = Math.sin(t * 0.22) * 0.35;
    }
    if (ringA.current) ringA.current.rotation.z = t * 0.5;
    if (ringB.current) ringB.current.rotation.z = -t * 0.38;
    if (ringC.current) ringC.current.rotation.x = t * 0.3;
    const pulse = selected ? 1.12 : near ? 1.07 : 1 + Math.sin(t * 1.6) * 0.03;
    figure.current.scale.setScalar(0.55 * THREE.MathUtils.lerp(figure.current.scale.x / 0.55, pulse, 0.06));
    if (greet.current) {
      const mat = greet.current.material as THREE.SpriteMaterial;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, near ? 0.95 : 0, 8, delta);
      greet.current.visible = mat.opacity > 0.02;
    }
    if (label.current) {
      label.current.position.y = 9.0 + Math.sin(t * 1.1) * 0.35;
      const mat = label.current.material as THREE.SpriteMaterial;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, selected ? 1 : 0.85 + Math.sin(t * 2) * 0.1, 0.08);
    }
  });

  const opacity = quality === "low" ? 0.35 : 0.6;

  return (
    <group ref={root} position={position}>
      {/* kiosk dais on the forecourt */}
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[2.3, 2.6, 0.36, 28]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={palette.structureEmissive}
          emissiveIntensity={0.3}
          roughness={0.55}
          metalness={0.45}
        />
      </mesh>
      <mesh position={[0, 0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.9, 2.25, 48]} />
        <meshBasicMaterial
          color={palette.guideCore}
          transparent
          opacity={0.8}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* projection emitter glow rising from the dais */}
      <mesh position={[0, 3.9, 0]}>
        <cylinderGeometry args={[0.45, 1.5, 7.4, 16, 1, true]} />
        <meshBasicMaterial
          color={palette.guideCore}
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* generous click target */}
      <mesh position={[0, 6, 0]} onClick={(e) => { e.stopPropagation(); onSelect(); }}>
        <cylinderGeometry args={[3.4, 3.4, 13, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <group ref={figure} position={[0, 5.0, 0]}>
        {/* legs */}
        <mesh position={[-0.7, -4.2, 0]} rotation={[0, 0, 0.12]}>
          <capsuleGeometry args={[0.42, 2.6, 6, 14]} />
          <HoloMaterial color={palette.guideHologram} opacity={opacity} />
        </mesh>
        <mesh position={[0.7, -4.2, 0]} rotation={[0, 0, -0.12]}>
          <capsuleGeometry args={[0.42, 2.6, 6, 14]} />
          <HoloMaterial color={palette.guideHologram} opacity={opacity} />
        </mesh>
        {/* torso */}
        <mesh position={[0, -0.6, 0]}>
          <capsuleGeometry args={[1.15, 3.4, 8, 20]} />
          <HoloMaterial color={palette.guideHologram} opacity={opacity} />
        </mesh>
        {/* chest core */}
        <mesh position={[0, -0.4, 0.95]}>
          <sphereGeometry args={[0.42, 20, 20]} />
          <meshBasicMaterial
            color={palette.guideCore}
            transparent
            opacity={1}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* arms outstretched */}
        <mesh position={[-2.1, 0.7, 0]} rotation={[0, 0, 1.15]}>
          <capsuleGeometry args={[0.36, 3.0, 6, 14]} />
          <HoloMaterial color={palette.guideHologram} opacity={opacity * 0.9} />
        </mesh>
        <mesh position={[2.1, 0.7, 0]} rotation={[0, 0, -1.15]}>
          <capsuleGeometry args={[0.36, 3.0, 6, 14]} />
          <HoloMaterial color={palette.guideHologram} opacity={opacity * 0.9} />
        </mesh>
        {/* head */}
        <mesh position={[0, 2.6, 0]}>
          <sphereGeometry args={[0.78, 24, 24]} />
          <HoloMaterial color={palette.guideHologram} opacity={opacity} />
        </mesh>
        {/* visor */}
        <mesh position={[0, 2.65, 0.6]}>
          <boxGeometry args={[1.1, 0.2, 0.2]} />
          <meshBasicMaterial
            color={palette.guideCore}
            transparent
            opacity={1}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* halo rings */}
        <mesh ref={ringA} position={[0, -0.6, 0]} rotation={[Math.PI / 2.3, 0, 0]}>
          <torusGeometry args={[2.6, 0.07, 10, 64]} />
          <HoloMaterial color={palette.guideCore} opacity={opacity * 0.9} />
        </mesh>
        <mesh ref={ringB} position={[0, 0.6, 0]} rotation={[-Math.PI / 2.3, 0.5, 0]}>
          <torusGeometry args={[3.1, 0.05, 10, 64]} />
          <HoloMaterial color={palette.guideCore} opacity={opacity * 0.7} />
        </mesh>
        <mesh ref={ringC} position={[0, 2.6, 0]} rotation={[0.4, 0.2, Math.PI / 2]}>
          <torusGeometry args={[1.5, 0.045, 10, 48]} />
          <HoloMaterial color={palette.guideCore} opacity={opacity * 0.8} />
        </mesh>
        {/* selection halo */}
        {selected ? (
          <mesh position={[0, -5.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[3.4, 4.0, 48]} />
            <HoloMaterial color={palette.guideCore} opacity={0.9} />
          </mesh>
        ) : null}
      </group>

      {/* floating nameplate above the hologram */}
      {labelTexture ? (
        <sprite ref={label} position={[0, 9.0, 0]} scale={[6, 1.5, 1]} renderOrder={10}>
          <spriteMaterial
            map={labelTexture}
            transparent
            depthTest={false}
            depthWrite={false}
            opacity={0.9}
          />
        </sprite>
      ) : null}

      {/* proximity greeting bubble */}
      <sprite ref={greet} position={[0, 11.4, 0]} scale={[5.4, 1.35, 1]} renderOrder={10}>
        <spriteMaterial
          map={greetTexture}
          transparent
          depthTest={false}
          depthWrite={false}
          opacity={0}
        />
      </sprite>
    </group>
  );
}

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
