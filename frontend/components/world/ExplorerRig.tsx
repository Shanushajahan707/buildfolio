"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { WorldPalette } from "./theme";

export type ExplorerMode = "explore" | "first";

const WORLD_RADIUS = 56;
const EYE_HEIGHT = 1.7;
const WALK_SPEED = 9;
const SPRINT_MULTIPLIER = 1.8;

interface ExplorerRigProps {
  mode: ExplorerMode;
  palette: WorldPalette;
}

function useExplorerDriver(mode: ExplorerMode) {
  const { gl } = useThree();
  const keys = useRef<Set<string>>(new Set());
  const yaw = useRef(0);
  const pitch = useRef(-0.1);
  const position = useRef(new THREE.Vector3(10, 0, 18));
  const velocity = useRef(new THREE.Vector3());
  const characterRef = useRef<THREE.Group>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const applyLook = (dx: number, dy: number, scale: number) => {
      yaw.current -= dx * scale;
      pitch.current = THREE.MathUtils.clamp(
        pitch.current - dy * scale,
        -1.2,
        1.2,
      );
    };
    const onKeyDown = (event: KeyboardEvent) => keys.current.add(event.code);
    const onKeyUp = (event: KeyboardEvent) => keys.current.delete(event.code);
    const onMouseMove = (event: MouseEvent) => {
      // Pointer lock gives smooth FPS-style look; when it is unavailable
      // (embedded preview, denied permission) fall back to drag-to-look.
      if (document.pointerLockElement === gl.domElement) {
        applyLook(event.movementX, event.movementY, 0.0024);
        return;
      }
      const d = drag.current;
      if (!d) return;
      applyLook(event.clientX - d.x, event.clientY - d.y, 0.005);
      drag.current = { x: event.clientX, y: event.clientY };
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button === 0) {
        drag.current = { x: event.clientX, y: event.clientY };
      }
    };
    const onPointerUp = () => {
      drag.current = null;
    };
    const onPointerCancel = () => {
      drag.current = null;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("mousemove", onMouseMove);
    gl.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mousemove", onMouseMove);
      gl.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const camera = state.camera;
    const clamped = Math.min(delta, 0.05);
    const k = keys.current;
    const forward =
      (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) -
      (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    const strafe =
      (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) -
      (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
    const sprint = k.has("ShiftLeft") || k.has("ShiftRight");
    const sin = Math.sin(yaw.current);
    const cos = Math.cos(yaw.current);
    const moveX = -sin * forward + cos * strafe;
    const moveZ = -cos * forward - sin * strafe;
    const length = Math.hypot(moveX, moveZ) || 1;
    const speed = WALK_SPEED * (sprint ? SPRINT_MULTIPLIER : 1);
    const active = forward !== 0 || strafe !== 0;

    velocity.current.x = THREE.MathUtils.damp(
      velocity.current.x,
      active ? (moveX / length) * speed : 0,
      10,
      clamped,
    );
    velocity.current.z = THREE.MathUtils.damp(
      velocity.current.z,
      active ? (moveZ / length) * speed : 0,
      10,
      clamped,
    );

    position.current.x += velocity.current.x * clamped;
    position.current.z += velocity.current.z * clamped;
    const radius = Math.hypot(position.current.x, position.current.z);
    if (radius > WORLD_RADIUS) {
      position.current.x *= WORLD_RADIUS / radius;
      position.current.z *= WORLD_RADIUS / radius;
    }

    const moving = Math.hypot(velocity.current.x, velocity.current.z) > 0.5;
    const bob = moving ? Math.sin(performance.now() * 0.012) * 0.06 : 0;

    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw.current;
    camera.rotation.x = pitch.current;

    if (mode === "first") {
      camera.position.set(
        position.current.x,
        EYE_HEIGHT + bob * 0.4,
        position.current.z,
      );
    } else {
      const distance = 7.5;
      const camX =
        position.current.x + Math.sin(yaw.current) * Math.cos(pitch.current) * distance;
      const camZ =
        position.current.z + Math.cos(yaw.current) * Math.cos(pitch.current) * distance;
      const camY = EYE_HEIGHT + 3.2 - Math.sin(pitch.current) * distance;
      camera.position.set(camX, Math.max(camY, 1.2), camZ);
      camera.lookAt(position.current.x, EYE_HEIGHT, position.current.z);
    }

    const character = characterRef.current;
    if (character) {
      character.position.set(position.current.x, bob, position.current.z);
      character.rotation.y = yaw.current + Math.PI;
    }
  });

  return characterRef;
}

export function ExplorerRig({ mode, palette }: ExplorerRigProps) {
  const characterRef = useExplorerDriver(mode);

  if (mode === "first") {
    return null;
  }

  return (
    <group ref={characterRef}>
      <mesh position={[0, 0.9, 0]}>
        <capsuleGeometry args={[0.42, 0.9, 6, 12]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={palette.structureEmissive}
          emissiveIntensity={0.35}
          roughness={0.5}
          metalness={0.4}
        />
      </mesh>
      <mesh position={[0, 1.75, 0]}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial
          color={palette.structurePrimary}
          emissive={palette.structureEmissive}
          emissiveIntensity={0.5}
          roughness={0.3}
          metalness={0.5}
        />
      </mesh>
      <mesh position={[0, 1.78, -0.22]}>
        <boxGeometry args={[0.4, 0.1, 0.1]} />
        <meshStandardMaterial
          color={palette.structureEmissive}
          emissive={palette.structureEmissive}
          emissiveIntensity={2}
        />
      </mesh>
    </group>
  );
}
