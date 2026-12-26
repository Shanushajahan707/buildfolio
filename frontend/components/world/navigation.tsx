"use client";

import { useFrame } from "@react-three/fiber";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import * as THREE from "three";
import { WORLD_DESTINATIONS, type WorldDestination } from "./destinations";
import { buildRoadNetwork } from "./city/city-layout";
import type { ProjectIsland } from "./project-layout";
import { explorerTouch } from "./explorer-input";

const MINIMAP_SIZE = 168;
const WORLD_EXTENT = 82;

/**
 * Inside the Canvas: rotates the DOM compass needle toward the direction
 * the camera is looking (XZ-projected, so it works in every camera mode).
 */
export function CompassProbe({
  needleRef,
}: {
  needleRef: RefObject<HTMLDivElement | null>;
}) {
  const direction = useRef(new THREE.Vector3());
  useFrame(({ camera }) => {
    camera.getWorldDirection(direction.current);
    direction.current.y = 0;
    if (direction.current.lengthSq() < 1e-6) return;
    direction.current.normalize();
    const angle = Math.atan2(direction.current.x, -direction.current.z);
    const needle = needleRef.current;
    if (needle) {
      needle.style.transform = `rotate(${angle}rad)`;
    }
  });
  return null;
}

export function WorldCompass({
  needleRef,
}: {
  needleRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      className="pointer-events-none relative h-12 w-12 rounded-full border border-border bg-surface/80 backdrop-blur"
      role="img"
      aria-label="Navigation compass"
    >
      <span className="absolute left-1/2 top-0.5 -translate-x-1/2 text-[9px] font-bold text-accent">
        N
      </span>
      <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[8px] font-bold text-muted">
        E
      </span>
      <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[8px] font-bold text-muted">
        S
      </span>
      <span className="absolute left-1 top-1/2 -translate-y-1/2 text-[8px] font-bold text-muted">
        W
      </span>
      <div ref={needleRef} className="absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[44%] w-[2px] -translate-x-1/2 -translate-y-full rounded-full bg-accent" />
        <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground" />
      </div>
    </div>
  );
}

/**
 * Lightweight 2D minimap drawn on a plain canvas — district dots, project
 * dots and the road network. Clicking a dot travels there.
 */
export function WorldMinimap({
  islands,
  selectedId,
  accent,
  onPickDestination,
  onPickIsland,
}: {
  islands: ProjectIsland[];
  selectedId: string | null;
  accent: string;
  onPickDestination: (destination: WorldDestination) => void;
  onPickIsland: (island: ProjectIsland) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roads = useMemo(() => buildRoadNetwork(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = MINIMAP_SIZE * dpr;
    canvas.height = MINIMAP_SIZE * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);

    const center = MINIMAP_SIZE / 2;
    const scale = (MINIMAP_SIZE / 2 - 10) / WORLD_EXTENT;
    const toMap = (x: number, z: number): [number, number] => [
      center + x * scale,
      center + z * scale,
    ];

    // world bound
    ctx.beginPath();
    ctx.arc(center, center, MINIMAP_SIZE / 2 - 4, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // roads
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const road of roads) {
      const [x1, y1] = toMap(road.ax, road.az);
      const [x2, y2] = toMap(road.bx, road.bz);
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // project dots
    for (const island of islands) {
      const [px, py] = toMap(island.position[0], island.position[2]);
      ctx.fillStyle = island.project.accentColor || accent;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(px, py, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // district dots
    for (const destination of WORLD_DESTINATIONS) {
      const [px, py] = toMap(destination.position[0], destination.position[2]);
      const selected = destination.id === selectedId;
      const radius = destination.id === "nexus" ? 5 : 4;
      if (selected) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, radius + 2.6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = selected ? "#ffffff" : accent;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [islands, selectedId, accent, roads]);

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const center = MINIMAP_SIZE / 2;
    const scale = (MINIMAP_SIZE / 2 - 10) / WORLD_EXTENT;
    const mx = ((event.clientX - rect.left) / rect.width) * MINIMAP_SIZE;
    const my = ((event.clientY - rect.top) / rect.height) * MINIMAP_SIZE;
    const wx = (mx - center) / scale;
    const wz = (my - center) / scale;

    let bestDistrict: WorldDestination | null = null;
    let bestDistrictDist = 11;
    for (const destination of WORLD_DESTINATIONS) {
      const dist = Math.hypot(
        wx - destination.position[0],
        wz - destination.position[2],
      );
      if (dist < bestDistrictDist) {
        bestDistrictDist = dist;
        bestDistrict = destination;
      }
    }
    if (bestDistrict) {
      onPickDestination(bestDistrict);
      return;
    }

    let bestIsland: ProjectIsland | null = null;
    let bestIslandDist = 5;
    for (const island of islands) {
      const dist = Math.hypot(
        wx - island.position[0],
        wz - island.position[2],
      );
      if (dist < bestIslandDist) {
        bestIslandDist = dist;
        bestIsland = island;
      }
    }
    if (bestIsland) onPickIsland(bestIsland);
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      className="h-24 w-24 cursor-pointer rounded-full border border-border bg-surface/70 backdrop-blur sm:h-36 sm:w-36"
      role="button"
      aria-label="World map — tap a destination to travel"
    />
  );
}

const HINTS = [
  "Drag to orbit the city — scroll to zoom.",
  "Tap any beacon, building or the ground to travel there.",
  "Search, Projects, or ask ULTRON for directions.",
];
const HINTS_KEY = "pu-world-hints-v1";

/** First-visit onboarding hints; dismissed permanently once seen. */
export function WorldHints() {
  const [step, setStep] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(HINTS_KEY) ? null : 0;
    } catch {
      return 0;
    }
  });

  const dismiss = () => {
    setStep(null);
    try {
      window.localStorage.setItem(HINTS_KEY, "1");
    } catch {
      /* storage unavailable */
    }
  };

  useEffect(() => {
    if (step === null) return;
    const timer = window.setTimeout(() => {
      const next = step + 1;
      if (next >= HINTS.length) {
        setStep(null);
        try {
          window.localStorage.setItem(HINTS_KEY, "1");
        } catch {
          /* storage unavailable */
        }
      } else {
        setStep(next);
      }
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [step]);

  if (step === null || step >= HINTS.length) return null;

  return (
    <div className="pointer-events-auto absolute bottom-16 left-1/2 z-10 w-[min(92vw,26rem)] -translate-x-1/2 rounded-2xl border border-border bg-surface/95 px-4 py-3 shadow-2xl backdrop-blur-md">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs leading-5 text-foreground">{HINTS[step]}</p>
        <button
          type="button"
          onClick={dismiss}
          className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] text-muted transition-colors hover:text-foreground"
          aria-label="Dismiss hint"
        >
          ✕
        </button>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {HINTS.map((_, index) => (
          <span
            key={index}
            className={`h-1 w-4 rounded-full ${
              index === step ? "bg-accent" : "bg-border"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Virtual joystick for touch explorer modes. Writes normalized axes to
 * `explorerTouch`, which ExplorerRig consumes inside the render loop.
 * Rendered only when a non-god mode is active on a coarse pointer.
 */
export function ExplorerJoystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const RADIUS = 44;

  const apply = (dx: number, dy: number) => {
    const len = Math.hypot(dx, dy);
    const kx = len > 0 ? (dx / len) * Math.min(len, RADIUS) : 0;
    const ky = len > 0 ? (dy / len) * Math.min(len, RADIUS) : 0;
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${kx}px, ${ky}px)`;
    }
    explorerTouch.moveX = kx / RADIUS;
    explorerTouch.moveY = -ky / RADIUS;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    drag.current = {
      id: event.pointerId,
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    apply(event.clientX - drag.current.cx, event.clientY - drag.current.cy);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    apply(event.clientX - d.cx, event.clientY - d.cy);
  };
  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    apply(0, 0);
  };

  // Always release the axes if the joystick unmounts mid-drag.
  useEffect(
    () => () => {
      explorerTouch.moveX = 0;
      explorerTouch.moveY = 0;
    },
    [],
  );

  return (
    <div
      ref={baseRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className="pointer-events-auto absolute bottom-6 left-6 flex h-32 w-32 touch-none select-none items-center justify-center rounded-full border border-border bg-surface/60 backdrop-blur"
      role="application"
      aria-label="Movement joystick"
    >
      <div className="absolute inset-3 rounded-full border border-border/60" aria-hidden="true" />
      <div
        ref={knobRef}
        className="h-12 w-12 rounded-full border border-accent/60 bg-accent/25 backdrop-blur"
      />
    </div>
  );
}
