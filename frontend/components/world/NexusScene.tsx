"use client";

import { Line, OrbitControls, Stars } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { WORLD_DESTINATIONS, type WorldDestination } from "./destinations";
import type { ProjectIsland } from "./project-layout";
import { ProjectBuildingMesh } from "./project-buildings";
import type { PathMonolith } from "./region-layout";
import { EcosystemGrove, EcosystemWeb, KnowledgeSanctum } from "./region-meshes";
import { GrandGuide } from "./AiGuide";
import { CityGround } from "./city/CityGround";
import { buildRoadNetwork, pointToSegment } from "./city/city-layout";
import { getFacadeTexture } from "./facade-texture";
import type { TechNode } from "./tech-layout";
import type { EcosystemGraph } from "@/types/ecosystem";
import {
  worldFogRange,
  worldLightBoost,
  type WorldPalette,
  type WorldQuality,
} from "./theme";
import {
  environmentParams,
  type EnvironmentChoice,
} from "./environment";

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

/** Shared street plan — district blocks must keep clear of the roads. */
const CITY_ROADS = buildRoadNetwork();

interface CityBlock {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  scale: THREE.Vector3;
  shade: number;
}

/**
 * Street-grid neighborhood for a district: buildings sit on a rotated
 * square grid with real avenues (the cross streets through local
 * |x|/|z| < AVENUE_HALF are left empty), keep clear of the road network,
 * and get taller toward the central landmark — a believable downtown
 * gradient instead of random scatter.
 */
export function districtCityBlocks(
  x: number,
  z: number,
  quality: WorldQuality,
): { bodies: CityBlock[]; caps: { position: THREE.Vector3; scale: THREE.Vector3 }[] } {
  const random = mulberry32(x * 31 + z * 17 + 7);
  const rotation = random() * Math.PI;
  const cosR = Math.cos(rotation);
  const sinR = Math.sin(rotation);
  const spacing = quality === "low" ? 1.4 : quality === "balanced" ? 1.15 : 1.0;
  const extent = quality === "low" ? 5.6 : 6.7;
  const AVENUE_HALF = 0.85;
  const MIN_DIST = 2.6;

  const bodies: CityBlock[] = [];
  const caps: { position: THREE.Vector3; scale: THREE.Vector3 }[] = [];

  for (let lx = -extent; lx <= extent; lx += spacing) {
    for (let lz = -extent; lz <= extent; lz += spacing) {
      // avenues — leave the cross streets open
      if (Math.abs(lx) < AVENUE_HALF || Math.abs(lz) < AVENUE_HALF) continue;
      const jx = lx + (random() - 0.5) * spacing * 0.3;
      const jz = lz + (random() - 0.5) * spacing * 0.3;
      const wx = jx * cosR - jz * sinR;
      const wz = jx * sinR + jz * cosR;
      const dist = Math.hypot(wx, wz);
      if (dist < MIN_DIST || dist > extent) continue;
      if (CITY_ROADS.some((s) => pointToSegment(wx, wz, s) < 2.3)) continue;

      const w = spacing * (0.52 + random() * 0.22);
      const d = spacing * (0.52 + random() * 0.22);
      const height =
        Math.min(
          4.6,
          (0.7 + random() * 2.6) * (1.32 - dist / 8.5) + 0.3,
        );
      const quarterTurn = random() < 0.5 ? 0 : Math.PI / 2;
      bodies.push({
        position: new THREE.Vector3(wx, height / 2 + 0.05, wz),
        rotation: new THREE.Euler(0, rotation + quarterTurn, 0),
        scale: new THREE.Vector3(w, height, d),
        shade: 0.75 + random() * 0.5,
      });
      if (random() > 0.5 && quality !== "low") {
        caps.push({
          position: new THREE.Vector3(wx, height + 0.12, wz),
          scale: new THREE.Vector3(w * 0.82, 0.14, d * 0.82),
        });
      }
    }
  }
  return { bodies, caps };
}

interface SceneProps {
  palette: WorldPalette;
  quality: WorldQuality;
  particlesEnabled: boolean;
  starsEnabled: boolean;
  guideEnabled: boolean;
  environment?: EnvironmentChoice;
  selectedId: string | null;
  islands: ProjectIsland[];
  techNodes: TechNode[];
  pathMonoliths: PathMonolith[];
  ecoGraph: EcosystemGraph | null;
  ecoSatellites: { node: EcosystemGraph["nodes"][number]; position: [number, number, number] }[];
  onSelect: (destination: WorldDestination | null) => void;
  onSelectIsland: (island: ProjectIsland) => void;
  onSelectTech: (node: TechNode) => void;
  onSelectPath: (monolith: PathMonolith) => void;
  onSelectEcoNode: (slug: string) => void;
  onSelectGuide: () => void;
  orbitEnabled: boolean;
  autoRotate: boolean;
  flightRef?: React.RefObject<boolean>;
}

function EnvironmentRig({
  palette,
  quality,
  starsEnabled,
  environment = "auto",
}: {
  palette: WorldPalette;
  quality: WorldQuality;
  starsEnabled: boolean;
  environment?: EnvironmentChoice;
}) {
  const [fogNear, fogFar] = worldFogRange(quality);
  const boost = worldLightBoost(quality);
  const params = environmentParams(environment);

  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const dirRef = useRef<THREE.DirectionalLight>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const bgRef = useRef<THREE.Color>(null);

  // Atmosphere targets — palette colours stay authoritative; presets
  // only modulate intensity and lerp toward a mood tint.
  const targets = useMemo(() => {
    const keyTarget = new THREE.Color(palette.key);
    if (params.keyTint) keyTarget.lerp(new THREE.Color(params.keyTint), 0.65);
    const ambientTarget = new THREE.Color(palette.ambient);
    if (params.ambientTint) {
      ambientTarget.lerp(new THREE.Color(params.ambientTint), 0.5);
    }
    const skyTarget = new THREE.Color(palette.skyTop);
    if (params.skyTint) skyTarget.lerp(new THREE.Color(params.skyTint), params.skyMix);
    const fogTarget = new THREE.Color(palette.fogColor).lerp(skyTarget, 0.35);
    return {
      ambientIntensity: palette.lightIntensity * 0.9 * boost * params.ambientMul,
      hemiIntensity: palette.lightIntensity * 0.7 * boost * params.ambientMul,
      dirIntensity:
        palette.lightIntensity * 1.6 * (quality === "low" ? 1.15 : 1) * params.keyMul,
      keyTarget,
      ambientTarget,
      skyTarget,
      fogTarget,
      fogFar: fogFar * params.fogFarMul,
    };
  }, [palette, quality, boost, fogFar, params]);

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-2.4 * delta);
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.damp(
        ambientRef.current.intensity,
        targets.ambientIntensity,
        2.4,
        delta,
      );
      ambientRef.current.color.lerp(targets.ambientTarget, k);
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.damp(
        hemiRef.current.intensity,
        targets.hemiIntensity,
        2.4,
        delta,
      );
    }
    if (dirRef.current) {
      dirRef.current.intensity = THREE.MathUtils.damp(
        dirRef.current.intensity,
        targets.dirIntensity,
        2.4,
        delta,
      );
      dirRef.current.color.lerp(targets.keyTarget, k);
    }
    if (fogRef.current) {
      fogRef.current.far = THREE.MathUtils.damp(
        fogRef.current.far,
        targets.fogFar,
        2.4,
        delta,
      );
      fogRef.current.color.lerp(targets.fogTarget, k);
    }
    if (bgRef.current) {
      bgRef.current.lerp(targets.skyTarget, k);
    }
  });

  // Stars read best against night skies; hide them entirely at day.
  const showStars = starsEnabled && environment !== "day" && quality !== "low";

  return (
    <>
      <color ref={bgRef} attach="background" args={[palette.skyTop]} />
      <fog ref={fogRef} attach="fog" args={[palette.fogColor, fogNear, fogFar]} />
      <ambientLight
        ref={ambientRef}
        color={palette.ambient}
        intensity={targets.ambientIntensity}
      />
      <hemisphereLight
        ref={hemiRef}
        args={[palette.skyBottom, palette.terrainBase, targets.hemiIntensity]}
      />
      <directionalLight
        ref={dirRef}
        position={[18, 26, 12]}
        color={palette.key}
        intensity={targets.dirIntensity}
        castShadow={quality === "high"}
        shadow-mapSize={[1024, 1024]}
      />
      {showStars ? (
        <Stars
          radius={220}
          depth={60}
          count={quality === "high" ? 2200 : 1200}
          factor={3.2}
          saturation={0}
          fade
          speed={0.4}
        />
      ) : null}
      {quality === "high" ? (
        <>
          <pointLight
            position={[30, 9, 6]}
            color={palette.structureEmissive}
            intensity={26}
            distance={42}
          />
          <pointLight
            position={[-24, 9, 22]}
            color={palette.terrainAccent}
            intensity={20}
            distance={38}
          />
          <pointLight
            position={[0, 12, 8]}
            color={palette.guideCore}
            intensity={18}
            distance={30}
          />
        </>
      ) : null}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <circleGeometry args={[90, 72]} />
        <meshStandardMaterial
          color={palette.terrainBase}
          emissive={palette.terrainAccent}
          emissiveIntensity={0.07}
          roughness={0.95}
          metalness={0.05}
        />
      </mesh>
      {/* street-level detail (roads, parks, plazas, lamps, trees) is
          rendered by CityGround — the plain terrain disc stays as base. */}
    </>
  );
}

/** Angle of the hub's grand entrance — faces the Project Archipelago. */
const HUB_ENTRANCE_ANGLE = 0.42;

function NexusCore({ palette, quality }: { palette: WorldPalette; quality: WorldQuality }) {
  const facade = useMemo(() => getFacadeTexture(1), []);
  const towerHeight = quality === "low" ? 9 : 14;

  // Terrace skyline on the second tier — real windowed buildings ringing
  // the tower, with the entrance forecourt left open.
  const skyline = useMemo(() => {
    const random = mulberry32(0xc0de);
    const count = quality === "low" ? 22 : quality === "balanced" ? 38 : 56;
    const bodies: CityBlock[] = [];
    const caps: { position: THREE.Vector3; scale: THREE.Vector3 }[] = [];
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + random() * 0.35;
      let delta = ((angle - HUB_ENTRANCE_ANGLE) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      if (delta > Math.PI) delta = Math.PI * 2 - delta;
      if (delta < 0.55) continue;
      const dist = 6.6 + random() * 3.1;
      const height = 2.4 + random() * 6.2;
      const width = 0.75 + random() * 0.5;
      const depth = 0.75 + random() * 0.5;
      bodies.push({
        position: new THREE.Vector3(Math.cos(angle) * dist, 2.35 + height / 2, Math.sin(angle) * dist),
        rotation: new THREE.Euler(0, random() * Math.PI, 0),
        scale: new THREE.Vector3(width, height, depth),
        shade: 0.8 + random() * 0.45,
      });
      if (random() > 0.5) {
        caps.push({
          position: new THREE.Vector3(Math.cos(angle) * dist, 2.35 + height + 0.1, Math.sin(angle) * dist),
          scale: new THREE.Vector3(width * 1.04, 0.14, depth * 1.04),
        });
      }
    }
    return { bodies, caps };
  }, [quality]);

  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    skyline.bodies.forEach((b, i) => {
      quaternion.setFromEuler(b.rotation);
      matrix.compose(b.position, quaternion, b.scale);
      body.setMatrixAt(i, matrix);
      body.setColorAt(i, new THREE.Color(palette.structurePrimary).multiplyScalar(b.shade));
    });
    body.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
  }, [skyline, palette]);
  useLayoutEffect(() => {
    const cap = capRef.current;
    if (!cap) return;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    skyline.caps.forEach((c, i) => {
      matrix.compose(c.position, quaternion, c.scale);
      cap.setMatrixAt(i, matrix);
    });
    cap.instanceMatrix.needsUpdate = true;
  }, [skyline]);

  // Stepped plaza terraces — wide, low, walkable-looking tiers instead of
  // a floating sci-fi stack. Top surfaces: 1.2 / 2.3 / 3.35.
  const tiers = [
    { r: 13, h: 1.2, y: 0.6 },
    { r: 10.5, h: 1.1, y: 1.75 },
    { r: 8, h: 1.0, y: 2.85 },
  ];
  const tier3Top = 3.35;
  const podiumTop = tier3Top + 1.5;
  const shaftTop = podiumTop + towerHeight;

  return (
    <group>
      {/* tiered mega-base */}
      {tiers.map((tier, i) => (
        <group key={i}>
          <mesh position={[0, tier.y, 0]} receiveShadow={quality === "high"}>
            <cylinderGeometry args={[tier.r, tier.r * 1.06, tier.h, 48]} />
            <meshStandardMaterial
              color={palette.structurePrimary}
              roughness={0.65}
              metalness={0.35}
            />
          </mesh>
          <mesh position={[0, tier.y + tier.h / 2 + 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[tier.r - 0.3, tier.r - 0.05, 64]} />
            <meshBasicMaterial
              color={palette.terrainAccent}
              transparent
              opacity={0.55}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}

      {/* capital skyline — real windowed buildings */}
      <instancedMesh
        ref={bodyRef}
        args={[undefined, undefined, skyline.bodies.length]}
        frustumCulled={false}
        castShadow={quality === "high"}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={facade}
          emissiveMap={facade}
          emissive="#ffffff"
          emissiveIntensity={1.15}
          roughness={0.6}
          metalness={0.35}
        />
      </instancedMesh>
      {skyline.caps.length > 0 ? (
        <instancedMesh
          ref={capRef}
          args={[undefined, undefined, skyline.caps.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color={palette.structureEmissive} transparent opacity={0.9} />
        </instancedMesh>
      ) : null}

      {/* central tower — the hub's headquarters */}
      <group>
        {/* podium on the crown terrace */}
        <mesh position={[0, tier3Top + 0.75, 0]} castShadow={quality === "high"}>
          <boxGeometry args={[6.4, 1.5, 6.4]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            roughness={0.6}
            metalness={0.4}
          />
        </mesh>
        {/* glass shaft with the shared facade texture */}
        <mesh position={[0, podiumTop + towerHeight / 2, 0]} castShadow={quality === "high"}>
          <boxGeometry args={[3.9, towerHeight, 3.9]} />
          <meshStandardMaterial
            map={facade}
            emissiveMap={facade}
            emissive="#ffffff"
            emissiveIntensity={0.95}
            color={palette.structurePrimary}
            roughness={0.38}
            metalness={0.5}
          />
        </mesh>
        {/* emissive corner fins */}
        {[
          [-1.95, -1.95],
          [1.95, -1.95],
          [-1.95, 1.95],
          [1.95, 1.95],
        ].map(([cx, cz], i) => (
          <mesh
            key={i}
            position={[cx, podiumTop + towerHeight / 2, cz]}
          >
            <boxGeometry args={[0.14, towerHeight, 0.14]} />
            <meshBasicMaterial
              color={palette.structureEmissive}
              transparent
              opacity={0.85}
              depthWrite={false}
            />
          </mesh>
        ))}
        {/* crown */}
        <mesh position={[0, shaftTop + 0.55, 0]}>
          <boxGeometry args={[2.8, 1.1, 2.8]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={palette.structureEmissive}
            emissiveIntensity={0.5}
            roughness={0.4}
            metalness={0.5}
          />
        </mesh>
        {/* antenna mast + beacon */}
        <mesh position={[0, shaftTop + 2.1, 0]}>
          <cylinderGeometry args={[0.14, 0.3, 2.6, 8]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={palette.structureEmissive}
            emissiveIntensity={0.5}
            roughness={0.35}
            metalness={0.6}
          />
        </mesh>
        <mesh position={[0, shaftTop + 3.6, 0]}>
          <octahedronGeometry args={[0.55]} />
          <meshStandardMaterial
            color={palette.structureEmissive}
            emissive={palette.structureEmissive}
            emissiveIntensity={1.8}
            roughness={0.2}
            metalness={0.4}
          />
        </mesh>
        {/* energy bands around the shaft */}
        {[podiumTop + towerHeight * 0.35, podiumTop + towerHeight * 0.7].map((band) => (
          <mesh key={band} position={[0, band, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.15, 2.45, 40]} />
            <meshBasicMaterial
              color={palette.terrainAccent}
              transparent
              opacity={0.7}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
        {/* orbital rings */}
        <mesh position={[0, podiumTop + towerHeight * 0.55, 0]} rotation={[Math.PI / 2.4, 0.3, 0]}>
          <torusGeometry args={[5.2, 0.06, 8, 72]} />
          <meshBasicMaterial
            color={palette.linkColor}
            transparent
            opacity={0.5}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, podiumTop + towerHeight * 0.85, 0]} rotation={[-Math.PI / 2.6, -0.4, 0]}>
          <torusGeometry args={[4.4, 0.05, 8, 72]} />
          <meshBasicMaterial
            color={palette.linkColor}
            transparent
            opacity={0.4}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* grand entrance — gatehouse on the forecourt terrace with a lit
          walkway leading to the tower */}
      <group
        position={[
          Math.cos(HUB_ENTRANCE_ANGLE) * 12.1,
          1.2,
          Math.sin(HUB_ENTRANCE_ANGLE) * 12.1,
        ]}
        rotation={[0, Math.PI / 2 - HUB_ENTRANCE_ANGLE, 0]}
      >
        {[-1.7, 1.7].map((side) => (
          <mesh key={side} position={[side, 1.5, 0]} castShadow={quality === "high"}>
            <boxGeometry args={[0.55, 3, 0.55]} />
            <meshStandardMaterial
              color={palette.structurePrimary}
              emissive={palette.structureEmissive}
              emissiveIntensity={0.35}
              roughness={0.5}
              metalness={0.5}
            />
          </mesh>
        ))}
        <mesh position={[0, 3.15, 0]}>
          <boxGeometry args={[4.1, 0.5, 0.7]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={palette.structureEmissive}
            emissiveIntensity={0.6}
            roughness={0.45}
            metalness={0.55}
          />
        </mesh>
        {/* glowing doorway */}
        <mesh position={[0, 1.35, 0.05]}>
          <boxGeometry args={[2.7, 2.7, 0.12]} />
          <meshBasicMaterial
            color={palette.guideCore}
            transparent
            opacity={0.75}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        {/* canopy */}
        <mesh position={[0, 3.6, 0.5]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[3.6, 0.12, 1.6]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={palette.structureEmissive}
            emissiveIntensity={0.5}
            roughness={0.4}
            metalness={0.6}
          />
        </mesh>
      </group>
      {/* lit walkway from the gate to the tower podium */}
      <group
        position={[
          Math.cos(HUB_ENTRANCE_ANGLE) * 8.6,
          1.27,
          Math.sin(HUB_ENTRANCE_ANGLE) * 8.6,
        ]}
        rotation={[0, -HUB_ENTRANCE_ANGLE, 0]}
      >
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7.2, 1.7]} />
          <meshBasicMaterial
            color={palette.terrainAccent}
            transparent
            opacity={0.3}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Unique skyline anchor per district — tall, themed, instantly recognizable. */
function DistrictLandmark({
  id,
  palette,
}: {
  id: string;
  palette: WorldPalette;
  quality: WorldQuality;
}) {
  const glow = { emissive: palette.structureEmissive, emissiveIntensity: 1.2, roughness: 0.35, metalness: 0.45 } as const;
  const body = { color: palette.structurePrimary, roughness: 0.55, metalness: 0.4 } as const;
  const accent = { color: palette.structureEmissive, emissive: palette.structureEmissive, emissiveIntensity: 1.9, roughness: 0.2, metalness: 0.4 } as const;

  switch (id) {
    case "archipelago":
      // lighthouse spire — the voyage beacon
      return (
        <group>
          <mesh position={[0, 4.5, 0]}>
            <cylinderGeometry args={[0.35, 0.9, 9, 8]} />
            <meshStandardMaterial {...body} />
          </mesh>
          <mesh position={[0, 9.6, 0]}>
            <sphereGeometry args={[0.7, 16, 16]} />
            <meshStandardMaterial {...accent} />
          </mesh>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 1.6, 2.2, Math.sin(a) * 1.6]}
                rotation={[0.5, -a, 0.4]}
              >
                <boxGeometry args={[0.28, 4.4, 0.28]} />
                <meshStandardMaterial {...glow} />
              </mesh>
            );
          })}
        </group>
      );
    case "technology":
      // gyroscope mast — stacked orbital rings
      return (
        <group>
          <mesh position={[0, 4, 0]}>
            <cylinderGeometry args={[0.22, 0.5, 8, 8]} />
            <meshStandardMaterial {...body} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              position={[0, 3 + i * 2.2, 0]}
              rotation={[Math.PI / 2.4 + i * 0.5, i * 0.7, 0]}
            >
              <torusGeometry args={[1.7 - i * 0.3, 0.07, 8, 40]} />
              <meshStandardMaterial {...glow} />
            </mesh>
          ))}
          <mesh position={[0, 9.2, 0]}>
            <octahedronGeometry args={[0.5]} />
            <meshStandardMaterial {...accent} />
          </mesh>
        </group>
      );
    case "ecosystem":
      // branching spire — trunk with satellite limbs
      return (
        <group>
          <mesh position={[0, 3.8, 0]}>
            <cylinderGeometry args={[0.4, 0.8, 7.6, 8]} />
            <meshStandardMaterial {...body} />
          </mesh>
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2 + 0.4;
            return (
              <group key={i} rotation={[0, -a, 0]}>
                <mesh position={[0, 5.4, 2.2]} rotation={[0.9, 0, 0]}>
                  <cylinderGeometry args={[0.12, 0.22, 3.4, 6]} />
                  <meshStandardMaterial {...glow} />
                </mesh>
                <mesh position={[0, 6.6, 3.6]}>
                  <sphereGeometry args={[0.34, 12, 12]} />
                  <meshStandardMaterial {...accent} />
                </mesh>
              </group>
            );
          })}
        </group>
      );
    case "knowledge":
      // stepped ziggurat + floating crystal
      return (
        <group>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0, 0.6 + i * 1.5, 0]}>
              <boxGeometry args={[4.4 - i * 0.9, 1.4, 4.4 - i * 0.9]} />
              <meshStandardMaterial {...i === 3 ? glow : body} />
            </mesh>
          ))}
          <mesh position={[0, 7.6, 0]} rotation={[0.4, 0.3, 0]}>
            <octahedronGeometry args={[0.65]} />
            <meshStandardMaterial {...accent} />
          </mesh>
        </group>
      );
    case "architecture":
      // great pyramid + antenna
      return (
        <group>
          <mesh position={[0, 3.4, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[3.1, 7, 4]} />
            <meshStandardMaterial {...body} />
          </mesh>
          <mesh position={[0, 7.6, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 2.4, 6]} />
            <meshStandardMaterial {...glow} />
          </mesh>
          <mesh position={[0, 8.9, 0]}>
            <sphereGeometry args={[0.28, 12, 12]} />
            <meshStandardMaterial {...accent} />
          </mesh>
        </group>
      );
    case "analysis":
      // twin towers joined by a skybridge
      return (
        <group>
          {[-1.1, 1.1].map((sx, i) => (
            <group key={i} position={[sx, 0, 0]}>
              <mesh position={[0, i === 0 ? 3.4 : 4.4, 0]}>
                <boxGeometry args={[1.1, i === 0 ? 6.8 : 8.8, 1.1]} />
                <meshStandardMaterial {...body} />
              </mesh>
              <mesh position={[0, (i === 0 ? 6.8 : 8.8) + 0.3, 0]}>
                <boxGeometry args={[0.5, 0.5, 0.5]} />
                <meshStandardMaterial {...accent} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 5.4, 0]}>
            <boxGeometry args={[3.2, 0.35, 0.9]} />
            <meshStandardMaterial {...glow} />
          </mesh>
        </group>
      );
    case "community":
      // great dome + colonnade
      return (
        <group>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[2.6, 2.9, 1, 20]} />
            <meshStandardMaterial {...body} />
          </mesh>
          <mesh position={[0, 1, 0]}>
            <sphereGeometry args={[2.5, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial {...glow} />
          </mesh>
          <mesh position={[0, 3.4, 0]}>
            <sphereGeometry args={[0.4, 12, 12]} />
            <meshStandardMaterial {...accent} />
          </mesh>
        </group>
      );
    default:
      return null;
  }
}

function DistrictPlatform({
  destination,
  palette,
  quality,
  selected,
  onSelect,
}: {
  destination: WorldDestination;
  palette: WorldPalette;
  quality: WorldQuality;
  selected: boolean;
  onSelect: (destination: WorldDestination) => void;
}) {
  const [x, , z] = destination.position;
  const city = useMemo(() => districtCityBlocks(x, z, quality), [x, z, quality]);

  const facade = useMemo(
    () => getFacadeTexture(Math.abs(Math.round(x * 7 + z * 13)) % 3),
    [x, z],
  );

  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    city.bodies.forEach((b, i) => {
      quaternion.setFromEuler(b.rotation);
      matrix.compose(b.position, quaternion, b.scale);
      body.setMatrixAt(i, matrix);
      const shade = new THREE.Color(palette.structurePrimary).multiplyScalar(b.shade);
      body.setColorAt(i, shade);
    });
    body.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
  }, [city, palette]);
  useLayoutEffect(() => {
    const cap = capRef.current;
    if (!cap) return;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    city.caps.forEach((c, i) => {
      matrix.compose(c.position, quaternion, c.scale);
      cap.setMatrixAt(i, matrix);
    });
    cap.instanceMatrix.needsUpdate = true;
  }, [city]);

  const beaconRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    const node = beaconRef.current;
    if (node) {
      const targetY = 10.4 + Math.sin(performance.now() * 0.0012 + x) * 0.35;
      node.position.y = THREE.MathUtils.damp(node.position.y, targetY, 3, delta);
      node.rotation.y += delta * (selected ? 1.6 : 0.8);
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(destination);
  };

  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "pointer";
  };
  const handleOut = () => {
    document.body.style.cursor = "auto";
  };

  return (
    <group position={[x, 0, z]}>
      {destination.id !== "nexus" ? (
        // district landmark — unique tall anchor at the neighborhood center
        <DistrictLandmark id={destination.id} palette={palette} quality={quality} />
      ) : null}

      {destination.id !== "nexus" ? (
        <>
          <instancedMesh
            ref={bodyRef}
            args={[undefined, undefined, city.bodies.length]}
            frustumCulled={false}
            castShadow={quality === "high"}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial
              map={facade}
              emissiveMap={facade}
              emissive="#ffffff"
              emissiveIntensity={selected ? 1.5 : 1.15}
              roughness={0.6}
              metalness={0.35}
            />
          </instancedMesh>
          {city.caps.length > 0 ? (
            <instancedMesh
              ref={capRef}
              args={[undefined, undefined, city.caps.length]}
              frustumCulled={false}
            >
              <boxGeometry args={[1, 1, 1]} />
              <meshBasicMaterial
                color={palette.structureEmissive}
                transparent
                opacity={0.9}
              />
            </instancedMesh>
          ) : null}
        </>
      ) : null}

      <mesh
        ref={beaconRef}
        position={[0, 10.4, 0]}
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <octahedronGeometry args={[selected ? 0.9 : 0.65]} />
        <meshStandardMaterial
          color={palette.structureEmissive}
          emissive={palette.structureEmissive}
          emissiveIntensity={selected ? 2.2 : 1.3}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>
    </group>
  );
}


const TECH_CATEGORY_COLORS: Record<string, string> = {
  frontend: "#38bdf8",
  backend: "#2dd4bf",
  database: "#fbbf24",
  infrastructure: "#a78bfa",
  tool: "#94a3b8",
  design: "#f472b6",
};

function TechNodeMesh({
  node,
  palette,
  selected,
  onSelect,
}: {
  node: TechNode;
  palette: WorldPalette;
  selected: boolean;
  onSelect: (node: TechNode) => void;
}) {
  const { technology, position, scale } = node;
  const color = TECH_CATEGORY_COLORS[technology.category] ?? palette.structureEmissive;
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      group.rotation.y += delta * (selected ? 1.4 : 0.7);
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(node);
  };
  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "pointer";
  };
  const handleOut = () => {
    document.body.style.cursor = "auto";
  };

  return (
    <group position={position}>
      <group ref={groupRef} position={[0, 2.6 * scale, 0]} scale={scale}>
        <mesh
          onClick={handleClick}
          onPointerOver={handleOver}
          onPointerOut={handleOut}
        >
          <octahedronGeometry args={[selected ? 0.85 : 0.6]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={selected ? 2.4 : 1.2}
            roughness={0.2}
            metalness={0.4}
          />
        </mesh>
        <mesh position={[0, -1.1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 1.4, 6]} />
          <meshStandardMaterial
            color={palette.structurePrimary}
            emissive={color}
            emissiveIntensity={0.3}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.85, 0]}>
          <ringGeometry args={[0.7, 0.85, 24]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={selected ? 0.9 : 0.4}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

function EnergyLinks({ palette, quality }: { palette: WorldPalette; quality: WorldQuality }) {
  const links = useMemo(() => {
    return WORLD_DESTINATIONS.filter((d) => d.id !== "nexus").map((d) => {
      const mid: [number, number, number] = [
        d.position[0] * 0.45,
        7 + Math.abs(d.position[0]) * 0.08,
        d.position[2] * 0.45,
      ];
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 6, 0),
        new THREE.Vector3(...mid),
        new THREE.Vector3(d.position[0], 1.5, d.position[2]),
      );
      return curve.getPoints(quality === "low" ? 20 : 40);
    });
  }, [quality]);

  return (
    <group>
      {links.map((points, index) => (
        <Line
          key={index}
          points={points}
          color={palette.linkColor}
          transparent
          opacity={0.4}
          lineWidth={1.5}
        />
      ))}
    </group>
  );
}

function ParticleField({ palette, quality }: { palette: WorldPalette; quality: WorldQuality }) {
  const points = useRef<THREE.Points>(null);
  const count = quality === "low" ? 250 : quality === "balanced" ? 600 : 1200;
  const geometry = useMemo(() => {
    const random = mulberry32(0x5eed);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (random() - 0.5) * 110;
      positions[i * 3 + 1] = random() * 22;
      positions[i * 3 + 2] = (random() - 0.5) * 110;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [count]);

  useFrame((_, delta) => {
    const node = points.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.rotation.y += delta * 0.012;
  });

  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial
        size={0.09}
        color={palette.particleColor}
        transparent
        opacity={0.55 * palette.particleIntensity}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export type WorldControlsRef = React.RefObject<OrbitControlsImpl | null>;

/** Keeps the orbit target inside the city so panning can't lose the world. */
function BoundsRig({ controlsRef }: { controlsRef: WorldControlsRef }) {
  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const target = controls.target;
    target.x = THREE.MathUtils.clamp(target.x, -58, 58);
    target.z = THREE.MathUtils.clamp(target.z, -58, 58);
    target.y = THREE.MathUtils.clamp(target.y, 0, 42);
  });
  return null;
}

function CameraRig({
  focus,
  controlsRef,
  flightRef,
}: {
  focus: WorldDestination | null;
  controlsRef: WorldControlsRef;
  flightRef?: React.RefObject<boolean>;
}) {
  const settled = useRef(false);
  const lastFocusId = useRef<string | null>(null);

  useFrame((state, delta) => {
    if (!focus || !controlsRef.current) {
      if (flightRef) flightRef.current = false;
      return;
    }
    if (lastFocusId.current !== focus.id) {
      lastFocusId.current = focus.id;
      settled.current = false;
    }
    if (settled.current) {
      if (flightRef) flightRef.current = false;
      return;
    }
    if (flightRef) flightRef.current = true;

    const isTall = focus.position[1] > 10;
    const target = new THREE.Vector3(
      focus.position[0],
      isTall ? focus.position[1] : 3.5,
      focus.position[2],
    );
    const desired = new THREE.Vector3(
      focus.position[0] + 10,
      isTall ? focus.position[1] + 8 : 12,
      focus.position[2] + 14,
    );
    controlsRef.current.target.lerp(target, 1 - Math.exp(-delta * 2.5));
    state.camera.position.lerp(desired, 1 - Math.exp(-delta * 2));
    controlsRef.current.update();

    const closeEnough =
      state.camera.position.distanceTo(desired) < 0.8 &&
      controlsRef.current.target.distanceTo(target) < 0.4;
    if (closeEnough) {
      settled.current = true;
    }
  });
  return null;
}

export default function NexusScene({
  palette,
  quality,
  particlesEnabled,
  starsEnabled,
  guideEnabled,
  environment = "auto",
  selectedId,
  islands,
  techNodes,
  pathMonoliths,
  ecoGraph,
  ecoSatellites,
  focus,
  onSelect,
  onSelectIsland,
  onSelectTech,
  onSelectPath,
  onSelectEcoNode,
  onSelectGuide,
  orbitEnabled,
  autoRotate,
  controlsRef,
  flightRef,
}: SceneProps & {
  focus: WorldDestination | null;
  controlsRef: WorldControlsRef;
  flightRef?: React.RefObject<boolean>;
}) {
  const ecoAnchor =
    WORLD_DESTINATIONS.find((d) => d.id === "ecosystem")?.position ??
    ([-28, 0, -16] as [number, number, number]);

  return (
    <>
      <EnvironmentRig
        palette={palette}
        quality={quality}
        starsEnabled={starsEnabled}
        environment={environment}
      />
      <NexusCore palette={palette} quality={quality} />
      {guideEnabled ? (
        <GrandGuide
          palette={palette}
          quality={quality}
          selected={selectedId === "guide:ultron"}
          onSelect={onSelectGuide}
        />
      ) : null}
      {WORLD_DESTINATIONS.map((destination) => (
        <DistrictPlatform
          key={destination.id}
          destination={destination}
          palette={palette}
          quality={quality}
          selected={destination.id === selectedId}
          onSelect={onSelect}
        />
      ))}
      <EnergyLinks palette={palette} quality={quality} />
      <CityGround
        palette={palette}
        quality={quality}
        selectedId={selectedId}
        onSelect={onSelect}
      />
      {islands.map((island) => (
        <ProjectBuildingMesh
          key={island.project.slug}
          island={island}
          palette={palette}
          quality={quality}
          selected={selectedId === `project:${island.project.slug}`}
          onSelect={onSelectIsland}
        />
      ))}
      {techNodes.map((node) => (
        <TechNodeMesh
          key={node.technology.name}
          node={node}
          palette={palette}
          selected={selectedId === `tech:${node.technology.name}`}
          onSelect={onSelectTech}
        />
      ))}
      <KnowledgeSanctum
        monoliths={pathMonoliths}
        palette={palette}
        selectedId={selectedId}
        onSelect={onSelectPath}
      />
      {ecoGraph ? (
        <>
          <EcosystemGrove
            position={ecoAnchor}
            palette={palette}
            quality={quality}
          />
          <EcosystemWeb
            graph={ecoGraph}
            satellites={ecoSatellites}
            palette={palette}
            quality={quality}
            selectedId={selectedId}
            onSelectNode={onSelectEcoNode}
          />
        </>
      ) : null}
      {particlesEnabled ? (
        <ParticleField palette={palette} quality={quality} />
      ) : null}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={orbitEnabled}
        autoRotate={autoRotate}
        autoRotateSpeed={0.5}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.75}
        minDistance={quality === "low" ? 14 : 9}
        maxDistance={110}
        maxPolarAngle={Math.PI / 2.15}
        target={[0, 8, 0]}
      />
      <BoundsRig controlsRef={controlsRef} />
      <CameraRig focus={focus} controlsRef={controlsRef} flightRef={flightRef} />
    </>
  );
}
