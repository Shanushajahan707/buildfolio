"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { explorerTouch } from "./explorer-input";
import type { WorldPalette } from "./theme";

export type ExplorerMode = "explore" | "first";

const WORLD_RADIUS = 56;
const EYE_HEIGHT = 1.7;
const WALK_SPEED = 9;
const SPRINT_MULTIPLIER = 1.8;
const PLAYER_RADIUS = 0.55;

/** Spawn on the hub forecourt south of the Nexus, facing the tower. */
const SPAWN: [number, number] = [2, 18];

export interface ExplorerObstacle {
  x: number;
  z: number;
  r: number;
}

interface ExplorerRigProps {
  mode: ExplorerMode;
  palette: WorldPalette;
  obstacles?: readonly ExplorerObstacle[];
}

function useExplorerDriver(mode: ExplorerMode, obstacles: readonly ExplorerObstacle[]) {
  const { gl } = useThree();
  const keys = useRef<Set<string>>(new Set());
  const yaw = useRef(0);
  const pitch = useRef(-0.1);
  const position = useRef(new THREE.Vector3(SPAWN[0], 0, SPAWN[1]));
  const velocity = useRef(new THREE.Vector3());
  const characterRef = useRef<THREE.Group>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const lookTouch = useRef<{ id: number; x: number; y: number } | null>(null);

  // Face the Nexus tower on spawn.
  useEffect(() => {
    yaw.current = Math.atan2(SPAWN[0], SPAWN[1]);
  }, []);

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
    // Touch look — one finger drag on the canvas rotates the view. The
    // DOM joystick owns its own pointer stream, so canvas touches are
    // always look input in explorer modes.
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 1) {
        const t = event.touches[0];
        lookTouch.current = { id: t.identifier, x: t.clientX, y: t.clientY };
      } else {
        lookTouch.current = null;
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      const lt = lookTouch.current;
      if (!lt) return;
      for (const t of Array.from(event.changedTouches)) {
        if (t.identifier === lt.id) {
          applyLook(t.clientX - lt.x, t.clientY - lt.y, 0.0055);
          lt.x = t.clientX;
          lt.y = t.clientY;
        }
      }
    };
    const onTouchEnd = (event: TouchEvent) => {
      for (const t of Array.from(event.changedTouches)) {
        if (lookTouch.current?.id === t.identifier) lookTouch.current = null;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("mousemove", onMouseMove);
    gl.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    gl.domElement.addEventListener("touchstart", onTouchStart);
    gl.domElement.addEventListener("touchmove", onTouchMove);
    gl.domElement.addEventListener("touchend", onTouchEnd);
    gl.domElement.addEventListener("touchcancel", onTouchEnd);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mousemove", onMouseMove);
      gl.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      gl.domElement.removeEventListener("touchstart", onTouchStart);
      gl.domElement.removeEventListener("touchmove", onTouchMove);
      gl.domElement.removeEventListener("touchend", onTouchEnd);
      gl.domElement.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const camera = state.camera;
    const clamped = Math.min(delta, 0.05);
    const k = keys.current;
    const keyForward =
      (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) -
      (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    const keyStrafe =
      (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) -
      (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
    // Virtual joystick contributes the same axes (clamped so keys + stick
    // can't exceed walking speed).
    const forward = THREE.MathUtils.clamp(
      keyForward + explorerTouch.moveY,
      -1,
      1,
    );
    const strafe = THREE.MathUtils.clamp(
      keyStrafe + explorerTouch.moveX,
      -1,
      1,
    );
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

    // Circle collision against buildings, landmarks, pads and the kiosk —
    // two relaxation passes so corner cases still resolve.
    for (let pass = 0; pass < 2; pass += 1) {
      for (const o of obstacles) {
        const dx = position.current.x - o.x;
        const dz = position.current.z - o.z;
        const min = o.r + PLAYER_RADIUS;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min && d2 > 1e-8) {
          const d = Math.sqrt(d2);
          position.current.x = o.x + (dx / d) * min;
          position.current.z = o.z + (dz / d) * min;
        }
      }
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

export function ExplorerRig({ mode, palette, obstacles = [] }: ExplorerRigProps) {
  const characterRef = useExplorerDriver(mode, obstacles);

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
