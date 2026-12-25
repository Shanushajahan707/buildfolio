import { WORLD_DESTINATIONS } from "../destinations";
import { ARCHIPELAGO_CENTER } from "../project-layout";
import type { WorldQuality } from "../theme";

export interface CityVec {
  x: number;
  z: number;
}

export interface RoadSegment extends CityVec {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  length: number;
  /** atan2(dz, dx) — direction of travel along the segment. */
  angle: number;
}

export interface PlazaSpec extends CityVec {
  id: string;
  radius: number;
}

export interface LampSpec extends CityVec {
  side: number;
}

export interface TreeSpec extends CityVec {
  scale: number;
  tone: number;
}

export interface ParkSpec extends CityVec {
  radius: number;
}

export interface PondSpec extends CityVec {
  radius: number;
}

export interface DashSpec extends CityVec {
  angle: number;
}

export interface CityLayout {
  roads: RoadSegment[];
  plazas: PlazaSpec[];
  lamps: LampSpec[];
  trees: TreeSpec[];
  parks: ParkSpec[];
  ponds: PondSpec[];
  dashes: DashSpec[];
}

const WORLD_BOUND = 76;
const ROAD_HALF = 1.3;
/** Keep park greenery out of the project-island field around the archipelago. */
const ARCHIPELAGO_GREEN_BELT = 38;

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (state >>> 7), 61 | t)) ^ t;
    return ((t ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function makeSegment(ax: number, az: number, bx: number, bz: number): RoadSegment {
  const dx = bx - ax;
  const dz = bz - az;
  return {
    ax,
    az,
    bx,
    bz,
    x: (ax + bx) / 2,
    z: (az + bz) / 2,
    length: Math.hypot(dx, dz),
    angle: Math.atan2(dz, dx),
  };
}

/** Distance from point to segment (2D, xz plane). */
export function pointToSegment(
  px: number,
  pz: number,
  segment: RoadSegment,
): number {
  const dx = segment.bx - segment.ax;
  const dz = segment.bz - segment.az;
  const lenSq = dx * dx + dz * dz || 1;
  const t = clamp01(((px - segment.ax) * dx + (pz - segment.az) * dz) / lenSq);
  return Math.hypot(px - (segment.ax + dx * t), pz - (segment.az + dz * t));
}

/** Minimum distance from the world origin to a segment. */
function segmentOriginDistance(segment: RoadSegment): number {
  const dx = segment.bx - segment.ax;
  const dz = segment.bz - segment.az;
  const lenSq = dx * dx + dz * dz || 1;
  const t = clamp01(-(segment.ax * dx + segment.az * dz) / lenSq);
  return Math.hypot(segment.ax + dx * t, segment.az + dz * t);
}

/**
 * Road network: a spoke from the Central Hub to every district plus a
 * ring road joining angularly-adjacent districts. Ring edges that would
 * cut through the hub compound are skipped — the spokes already cover
 * those approaches.
 */
export function buildRoadNetwork(): RoadSegment[] {
  const nodes = WORLD_DESTINATIONS.map((d) => ({
    id: d.id,
    x: d.position[0],
    z: d.position[2],
  }));
  const roads: RoadSegment[] = [];

  for (const node of nodes) {
    if (node.id === "nexus") continue;
    roads.push(makeSegment(0, 0, node.x, node.z));
  }

  const ring = nodes
    .filter((n) => n.id !== "nexus")
    .sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    if (!a || !b) continue;
    const segment = makeSegment(a.x, a.z, b.x, b.z);
    if (segment.length < 4) continue;
    if (segmentOriginDistance(segment) < 15) continue;
    roads.push(segment);
  }

  return roads;
}

export function plazaRadiusFor(id: string): number {
  if (id === "nexus") return 15;
  if (id === "archipelago") return 12;
  return 9.5;
}

/**
 * Deterministic city-ground layout. Everything derives from the fixed
 * district positions, so the street plan is stable across renders and
 * identical for every visitor. Counts scale with the quality tier.
 */
export function buildCityLayout(quality: WorldQuality): CityLayout {
  const roads = buildRoadNetwork();
  const plazas: PlazaSpec[] = WORLD_DESTINATIONS.map((d) => ({
    id: d.id,
    x: d.position[0],
    z: d.position[2],
    radius: plazaRadiusFor(d.id),
  }));
  const rng = mulberry32(0xc17);

  const parkTarget = quality === "low" ? 6 : 10;
  const parks: ParkSpec[] = [];
  let parkGuard = 0;
  while (parks.length < parkTarget && parkGuard < 500) {
    parkGuard += 1;
    const angle = rng() * Math.PI * 2;
    const radius = 17 + rng() * 40;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x, z) > WORLD_BOUND - 5) continue;
    const parkRadius = 4 + rng() * 3;
    if (
      plazas.some(
        (p) => Math.hypot(x - p.x, z - p.z) < p.radius + parkRadius + 3,
      )
    ) {
      continue;
    }
    if (
      Math.hypot(x - ARCHIPELAGO_CENTER[0], z - ARCHIPELAGO_CENTER[2]) <
      ARCHIPELAGO_GREEN_BELT
    ) {
      continue;
    }
    if (roads.some((s) => pointToSegment(x, z, s) < parkRadius + 2.6)) {
      continue;
    }
    parks.push({ x, z, radius: parkRadius });
  }

  const ponds: PondSpec[] = parks
    .slice()
    .sort((a, b) => b.radius - a.radius)
    .slice(0, 2)
    .map((park, index) => ({
      x: park.x + (index === 0 ? park.radius * 0.22 : -park.radius * 0.22),
      z: park.z,
      radius: park.radius * 0.42,
    }));

  // Street lamps staggered along both curbs of every road.
  const lampSpacing = quality === "low" ? 15 : quality === "balanced" ? 11 : 9;
  const lamps: LampSpec[] = [];
  for (const segment of roads) {
    const perpX = -Math.sin(segment.angle);
    const perpZ = Math.cos(segment.angle);
    const steps = Math.floor((segment.length - 6) / lampSpacing);
    for (let i = 0; i < steps; i += 1) {
      const d = 5 + i * lampSpacing;
      const t = d / segment.length;
      const side = i % 2 === 0 ? 1 : -1;
      lamps.push({
        x:
          segment.ax +
          (segment.bx - segment.ax) * t +
          perpX * side * (ROAD_HALF + 0.9),
        z:
          segment.az +
          (segment.bz - segment.az) * t +
          perpZ * side * (ROAD_HALF + 0.9),
        side,
      });
    }
  }

  // Dashed centre lines.
  const dashSpacing = quality === "low" ? 8 : 5;
  const dashes: DashSpec[] = [];
  for (const segment of roads) {
    for (let d = 3; d < segment.length - 3; d += dashSpacing) {
      const t = d / segment.length;
      dashes.push({
        x: segment.ax + (segment.bx - segment.ax) * t,
        z: segment.az + (segment.bz - segment.az) * t,
        angle: segment.angle,
      });
    }
  }

  // Trees: park clusters first, then scattered street trees that keep
  // clear of roads, plazas, the hub compound and the island field.
  const trees: TreeSpec[] = [];
  const treeOk = (x: number, z: number): boolean => {
    if (Math.hypot(x, z) > WORLD_BOUND - 3) return false;
    if (
      Math.hypot(x - ARCHIPELAGO_CENTER[0], z - ARCHIPELAGO_CENTER[2]) <
      ARCHIPELAGO_GREEN_BELT
    ) {
      return false;
    }
    if (
      plazas.some(
        (p) => Math.hypot(x - p.x, z - p.z) < p.radius + 1.8,
      )
    ) {
      return false;
    }
    if (roads.some((s) => pointToSegment(x, z, s) < 2.7)) return false;
    return true;
  };
  const pushTree = (x: number, z: number) => {
    trees.push({
      x,
      z,
      scale: 0.7 + rng() * 0.65,
      tone: rng(),
    });
  };

  for (const park of parks) {
    const wanted = Math.floor(park.radius * 2.6);
    let placed = 0;
    let guard = 0;
    while (placed < wanted && guard < wanted * 12) {
      guard += 1;
      const angle = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * park.radius * 0.82;
      const x = park.x + Math.cos(angle) * dist;
      const z = park.z + Math.sin(angle) * dist;
      if (!treeOk(x, z)) continue;
      pushTree(x, z);
      placed += 1;
    }
  }

  const treeTarget = quality === "high" ? 170 : quality === "balanced" ? 110 : 55;
  let guard = 0;
  while (trees.length < treeTarget && guard < treeTarget * 14) {
    guard += 1;
    const angle = rng() * Math.PI * 2;
    const radius = Math.sqrt(rng()) * (WORLD_BOUND - 6);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (!treeOk(x, z)) continue;
    pushTree(x, z);
  }

  return { roads, plazas, lamps, trees, parks, ponds, dashes };
}
