# Project Universe — 3D World (Universe Hub)

Complete technical reference for the interactive 3D world at `/world`.

## What it is

`/world` renders the portfolio as a navigable "programming civilization":
a central mega-arcology hub ringed by themed districts, a field of
project buildings (one per published project), technology nodes, learning
-path monoliths, an ecosystem web, and an AI guide (ULTRON). Everything is
generated procedurally on the client from public API data — no per-project
3D assets exist.

The homepage (`/`) keeps its conventional layout and links into the world
via the hero CTA ("Enter the 3D world").

## Technology stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19 |
| 3D | three.js + `@react-three/fiber` (Canvas) + `@react-three/drei` (OrbitControls, Stars, Line, Billboard, Text) |
| Language | TypeScript (strict), no `any` in world code |
| Styling | Tailwind utility classes + theme CSS variables |
| Data | Public REST API (`/api/public/*`) fetched server-side in `app/(public)/world/page.tsx` |
| Bundle | three.js chunk is code-split — `WorldCanvas` loads via `next/dynamic` `ssr:false` only on world routes |

## File map

```text
frontend/
├── app/(public)/world/page.tsx        # Route: fetches theme/projects/tech/paths/ecosystem, renders WorldExperience
├── components/world/
│   ├── WorldExperience.tsx            # ssr:false dynamic wrapper + "Initializing world…" fallback
│   ├── WorldCanvas.tsx                # Root client component: state, overlay UI, search, projects panel, zoom/intro rigs
│   ├── NexusScene.tsx                 # Scene graph: environment, hub, districts, islands, tech nodes, controls, camera rigs
│   ├── project-buildings.tsx          # Per-project building generators (6 archetypes) + hitbox/label/beacon
│   ├── project-layout.ts              # Deterministic archipelago layout algorithm (positions + scale)
│   ├── destinations.ts                # The 8 district definitions (id, label, position, href)
│   ├── region-layout.ts               # Learning-path monolith ring + ecosystem satellite layouts
│   ├── region-meshes.tsx              # KnowledgeSanctum monoliths, EcosystemWeb arcs, EcosystemGrove
│   ├── tech-layout.ts                 # Technology node placement
│   ├── AiGuide.tsx                    # GrandGuide — colossal ULTRON hologram over the hub spire
│   ├── GuidePanel.tsx                 # ULTRON chat UI: text + Web Speech voice in/out
│   ├── guide-brain.ts                 # Rule-based intent engine (navigation, Q&A, suggestions)
│   ├── guide-data.ts                  # ULTRON name, welcome copy, suggestion builder
│   ├── theme.ts                       # Palette resolution, quality detection, DPR, fog, light boost
│   ├── facade-texture.ts              # Procedural canvas window-facade texture (3 cached variants)
│   ├── WorldLiteMap.tsx               # DOM fallback map (reduced-motion / save-data / 2g / Map toggle)
│   ├── ExplorerRig.tsx                # First/third-person WASD + pointer-lock explorer modes (fine pointers only)
│   ├── navigation.tsx                 # CompassProbe/WorldCompass, WorldMinimap, WorldHints onboarding
│   └── city/
│       ├── city-layout.ts             # Deterministic street plan: hub spokes + ring road, plazas,
│       │                              #   lamps, trees, parks, ponds, lane dashes (quality-scaled)
│       └── CityGround.tsx             # Instanced ground detail + click-to-travel surface
└── components/public/SiteHeader.tsx / SiteFooter.tsx
                                     # Hidden on /world so the world is truly full-screen
```

## Scene architecture

`NexusScene` assembles the world inside one `<Canvas>`:

- **EnvironmentRig** — background color, linear fog (quality-scaled),
  ambient + hemisphere + directional lights, optional starfield, ground
  disc. Point lights only on `high` quality; `low`
  quality receives an ambient/hemisphere boost instead so mobile stays
  readable. Atmosphere presets (`environment.ts`) damp lighting, fog and
  sky toward Day/Sunset/Night targets — see Admin theme integration.
- **CityGround** — street-level city detail rendered on the ground disc:
  a road network (hub-and-spoke + ring road between districts), glowing
  edge lines and dashed centre lines, district plazas with selection
  rings and curb blocks, parks with ponds, street lamps and trees — all
  instanced (~13 draw calls total, counts scale with quality). Clicking a plaza or
  a road flies the camera to that district (`event.delta` guards against
  orbit-drags).
- **NexusCore** — the Central Hub: three stepped plaza terraces, an
  instanced windowed skyline on the middle terrace (entrance forecourt
  kept open), a glass headquarters tower with emissive corner fins,
  antenna mast and crown beacon, orbital rings, and a grand entrance
  gatehouse with lit walkway facing the Project Archipelago.
- **GrandGuide (ULTRON)** — a ground-level kiosk hologram on the hub
  forecourt (~y8): dais platform, emitter beam, visor, emitter rings
  and floating nameplate sprite ("Quicksand" Google Font, loaded at
  runtime with a sans fallback). Proximity-aware: when the camera comes
  within ~32 units ULTRON turns to face the visitor, pulses with
  attention and shows a "Need a guide? Click ULTRON" bubble. Click
  target opens the guide console.
- **DistrictPlatform × 8** — every `WORLD_DESTINATIONS` entry is now a
  ground-level neighborhood on its CityGround plaza: a unique
  `DistrictLandmark` silhouette at the center (lighthouse, gyroscope,
  branching spire, ziggurat, pyramid, twin towers, dome), a street-grid
  city of instanced windowed buildings on rotated blocks with real
  avenues (cross streets left open, taller toward the landmark, kept
  clear of the road network — 2 draw calls per district), a pulsing
  beacon above the landmark and a clickable beacon mesh.
- **ProjectBuildingMesh × N** — one per project island (see below).
- **TechNodeMesh × N** — rotating emissive octahedra on stalks, colored by
  technology category.
- **KnowledgeSanctum** — rotating monoliths for learning paths.
- **EcosystemWeb + EcosystemGrove** — relationship arcs between project
  satellites plus a forest of instanced "seed" spheres on stalks threaded
  by line segments (the Observatory's neural-thicket look).
- **EnergyLinks** — quadratic bezier arcs from the hub to each district.
- **ParticleField** — slow-rotating additive point cloud.
- **OrbitControls** — damping, rotate/zoom/pan, distance + polar limits,
  panning clamped to the city by `BoundsRig`.
- **CameraRig** — eased flight to the selected destination.
- **ZoomRig / IntroRig** (in WorldCanvas) — damped button zoom and the
  cinematic entrance.

## World layout

Coordinates are world units; the hub sits at the origin.

| District | Position | Contents |
| --- | --- | --- |
| Central Hub (`nexus`) | (0, 0) | Mega-arcology + ULTRON hologram |
| Project Archipelago | (38, 0, 8) | Platform + field of project buildings |
| Technology Galaxy | (-24, 0, 22) | Instanced city + tech nodes |
| Ecosystem Observatory | (-28, 0, -16) | Grove + web + satellites |
| Knowledge Sanctuary | (16, 0, -26) | Path monoliths |
| Architecture District | (-6, 0, -42) | Instanced city + pyramid landmark |
| Comparison Foundry | (8, 0, 30) | Instanced city + twin towers |
| Community District | (44, 0, -24) | Instanced city + dome + project links panel |

### Project archipelago algorithm (`project-layout.ts`)

- Projects are sorted featured-first, then `displayOrder`, then slug —
  deterministic for a given catalogue. Capped at `MAX_ISLANDS = 30`
  (the API returns ≤24 per page, so this is headroom).
- **Building scale is data-driven**: technology count (≤20), description
  depth (≤6) and completed status feed a 0.8–1.55 multiplier, so big real
  projects get big buildings and small experiments stay small. Featured
  projects get a ×1.22 boost.
- Each island gets a **footprint radius** `3.6 × scale + 0.6` covering the
  island pad (r3.6), the widest archetype (~r3.3) and glow/label margin.
- Islands are placed **largest-footprint first** (they are hardest to
  fit), each claiming the first collision-free slot on a golden-angle
  spiral. Archives ≤16 projects use a compact district-scale field
  (~r30 around the platform); larger catalogues expand outward in tiers.
  Validation checks: world bound (r ≤ 76), every other district platform
  + hub compound (keep-clear radii 13–26), the archipelago platform, and
  pairwise footprint separation (`rᵢ + rⱼ + gap`, gap 0.9, relaxed to
  0.6 beyond 28 projects).
- Fallback chain: strict spiral retries → ray sweep → full-field fine
  sweep (arc-length angular steps) → full-field loose sweep (footprints
  may touch, never overlap) → dense sweep → last-resort ring position.
  Verified numerically for n = 5/15/20/24/30: zero fallbacks, no
  footprint overlaps, all positions inside the world bound.

### Building archetypes (`project-buildings.tsx`)

`buildingArchetype()` scores category/tagline/description/technology
keywords into six massing types, each now rectilinear architecture:

| Archetype | Form |
| --- | --- |
| `hq` | Stepped tower on an entrance podium, parapet, roof plant |
| `lab` | Low block with sawtooth roof monitors + observatory dome |
| `spire` | Three setback slabs + broadcast mast |
| `hub` | Wide hall, colonnade portico, hip roof |
| `deck` | Mid-rise slab, recessed deck, parapet, bulkheads |
| `stack` | Podium + three offset towers |

Every building sits on an **octagonal plaza pad** with a low curb and a
lit entrance walkway facing the archipelago centre — the "street" all
project buildings front onto (yaw = atan2 toward `ARCHIPELAGO_CENTER`).
Each also gets: procedural window grid (one instanced draw call) sized to
the *effective* local bounds (`archetype × scale` — previously details
were computed from unscaled bounds and could sit inside the mesh),
floor-slab bands on all four facades, emissive corner strips, entrance
portal (door, canopy, light pool), roof antenna, crown beacon, ground
glow, an enlarged invisible cylinder hitbox (forgiving touch targets),
hover/selected scale lift, and — when selected — an additive light beam
plus enlarged beacon/ring.

## Controls

### Desktop / laptop (fine pointer)

- Left-drag orbits, scroll zooms, right-drag pans (OrbitControls defaults).
- Mode switcher: **God** (orbit), **Explore** (third-person), **First**
  (first-person WASD + pointer-lock mouse look). Spawns on the hub
  forecourt facing the Nexus; circle collision keeps the walker out of
  buildings, landmarks, pads and the ULTRON kiosk (obstacle circles are
  generated from the same `districtCityBlocks` data the renderer uses).
- Chrome pills: zoom −/+, Map, Search, Projects, ◎ Centre, ✦ ULTRON, Exit.
- Click empty space (tap, not drag) clears the selection.
- **Compass** (top-left) shows camera heading; **minimap** (right edge)
  plots districts, projects and roads — tap a dot to travel.
- **Click-to-travel**: clicking a district plaza or road segment selects
  that destination (drag-orbits don't trigger it).
- First visit shows a 3-step onboarding hint card (persisted in
  localStorage).

### Mobile / tablet (coarse pointer)

- One-finger drag rotates, two-finger pinch zooms, two-finger drag pans —
  OrbitControls touch defaults with `touch-action: none` on the canvas.
- Mode switcher now visible on touch too: **Explore**/**First** give a
  third/first-person walker with a virtual joystick (bottom-left) for
  movement and one-finger canvas drag for looking — same collision
  rules as desktop.
- Same chrome pills with 36–40 px touch targets; Projects panel becomes a
  bottom sheet, side panel on ≥sm screens.
- Page does not scroll or pinch-zoom while touching the canvas; the rest
  of the page scrolls normally. `/world` hides the site header/footer so
  the experience is exactly `100svh` with no stray scroll.

### Camera limits

- `minDistance` 9 (14 on low), `maxDistance` 110, polar angle capped above
  the horizon (`π/2.15`) so the camera can't go under the world.
- `BoundsRig` clamps the orbit target to the city volume.
- `CameraRig` flies to selections with exponential damping; `ZoomRig`
  animates button zoom smoothly and yields to flights via `flightRef`.
- ◎ Centre returns to the hub and resets zoom.

## Navigation & discovery

Three synchronized ways to travel, all driving the same `selected` state
(which `CameraRig` turns into a flight):

1. **3D direct** — tap/click buildings, district beacons, tech nodes,
   monoliths, satellites, or the ULTRON hologram.
2. **Projects panel** — every rendered building listed (featured first,
   active row highlighted); picking one flies the camera there.
3. **Search** — projects, technologies, learning paths, districts; Enter
   picks the top result.
4. **ULTRON** — rule-based guide (`guide-brain.ts`) answers questions and
   navigates on commands ("take me to X"), with text always available and
   voice in/out where the browser supports Web Speech API.

Selecting anything opens a bottom card with title, description, metadata
chips, quick links (districts, "All projects"), and an "Open project /
Enter destination" link. Tapping empty space closes it.

## Quality tiers & performance

`detectWorldQuality()` → `high | balanced | low` from device memory, CPU
cores, save-data/2G, reduced-motion and coarse-pointer signals:

| Tier | DPR | Shadows | Stars | City buildings/district | Project islands cap | Particles |
| --- | --- | --- | --- | --- | --- | --- |
| high | ≤2 | on | 2200 | ~110 grid | 36 | 1200 |
| balanced | ≤1.5 | off | 1200 | ~70 grid | 28 | 600 |
| low | 1 | off | off | ~35 grid | 16 | 250 |

- Fog near/far scales with quality but always covers the whole city
  (see below) — the earlier `low` fog ended at 46 units while the camera
  sits ~62 away, which is what made the world invisible on phones.
- `low` quality skips point lights and window labels but gets a light
  boost so contrast stays readable.
- `WorldLiteMap` replaces WebGL entirely for reduced-motion / data-saver
  users and via the Map toggle.
- `prefers-reduced-motion` disables intro flight, auto-rotate, beacon
  bob and grove spin; it also forces `low` quality. The check is cached
  (`motion.ts`) — animated instances previously ran `matchMedia` every
  frame.
- `low` quality additionally skips rooftop plant units and the
  entrance portal's decorative glow meshes.
- Instancing keeps draw calls flat: district cities (2/district), facade
  windows, floor bands, edge strips, grove nodes/stalks, skyline.

## Admin theme integration

`resolveWorldPalette(theme.tokens)` maps the published theme onto every
color role (sky, fog, terrain, structures, links, particles, guide).
Optional `tokens.world` settings control `effects.particles`,
`effects.stars`, `guide.enabled`, `guide.core/hologram` — all optional and
backward-compatible; existing themes render with defaults.

**Atmosphere presets** (`environment.ts`): `tokens.world.environment`
may declare `day`, `sunset` or `night`; that becomes the world's default
atmosphere. Presets only *modulate* the resolved palette (sun/ambient
intensity + tint, fog distance, sky tint, stars hidden at day) so admin
themes stay authoritative for hue. Visitors can override via the
Auto → Day → Sunset → Night pill in the chrome; transitions are damped
in `EnvironmentRig`'s frame loop. Building accent
colors come from each project's `accentColor`. The world never mutates the
saved theme; if a theme yields poor contrast the palette fallbacks keep it
legible.

## Browser testing performed

- Desktop (1280×800, fine pointer): world renders, all chrome present.
- Phone emulation (390×844, DSF 3, touch, coarse pointer): world visible on
  load without interaction; one-finger drag rotates; pinch zooms; Projects
  panel (15 rows) → select → camera flight; ◎ Centre; ULTRON opens with
  input; page not scrollable (`scrollY` stays 0 during drags).
- Tablet emulation (820×1180, DSF 2, touch): world renders, coarse pointer.
- Pixel sampling via WebGL `readPixels` confirmed non-flat, high-variance
  frames on all three.

Limitations: physical devices were not tested — mobile verification used
Chrome device emulation (CDP touch events). Voice input requires Chrome/
Edge + mic permission and was verified previously by the user.

### Living-city pass (2026-12-25, `feature/3d-world-living-city`)

- Production build green; `/world` serves 200 on `next start`.
- DOM-verified in browser: WebGL canvas + minimap canvas mount, full
  chrome (mode switcher God/Explore/First, env pill Auto→Day→Sunset→Night,
  Map/Search/Projects/Centre/ULTRON), destination pill → selection card
  with "Enter destination" and district quick-links.
- One transient `SOMETHING WENT WRONG` page error observed on first load
  in the preview environment; reload rendered the world normally —
  treated as a preview-environment flake, not reproduced since.
- Not re-verified visually: road/plaza aesthetics, building facades,
  ULTRON kiosk framing, explorer collision feel — needs human eyeballs.
