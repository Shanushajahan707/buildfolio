"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Link from "next/link";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { EcosystemGraph } from "@/types/ecosystem";
import type { PublicLearningPathSummary } from "@/types/learning-path";
import type {
  PublicProjectSummary,
  PublicProjectTechnologyCount,
  PublicTheme,
} from "@/types/project";
import { WORLD_DESTINATIONS, type WorldDestination } from "./destinations";
import NexusScene, { type WorldControlsRef } from "./NexusScene";
import { shouldSkipHeavyEffects } from "@/components/animations/DeferredMount";
import { ExplorerRig, type ExplorerMode } from "./ExplorerRig";
import { WorldLiteMap } from "./WorldLiteMap";
import { layoutProjectIslands, type ProjectIsland } from "./project-layout";
import { layoutTechNodes, type TechNode } from "./tech-layout";
import { layoutEcoSatellites, layoutPathMonoliths, type PathMonolith } from "./region-layout";
import {
  buildGuideSuggestions,
  GUIDE_INTRO,
  GUIDE_NAME,
  GUIDE_WELCOME,
  type GuideSuggestion,
} from "./guide-data";
import { GuidePanel, type GuideMessage } from "./GuidePanel";
import { respond as guideRespond } from "./guide-brain";
import { ArchitectureDirectory } from "./ArchitectureDirectory";
import {
  detectWorldQuality,
  qualityDpr,
  resolveWorldPalette,
  type WorldQuality,
} from "./theme";

export interface WorldSelection extends WorldDestination {
  project?: PublicProjectSummary | undefined;
}

function islandToSelection(island: ProjectIsland): WorldSelection {
  return {
    id: `project:${island.project.slug}`,
    label: island.project.title,
    description: island.project.tagline || island.project.shortDescription,
    position: island.position,
    href: `/projects/${island.project.slug}`,
    project: island.project,
  };
}

function techToSelection(node: TechNode): WorldSelection {
  const { name, category, count } = node.technology;
  return {
    id: `tech:${name}`,
    label: name,
    description: `${category} technology used across ${count} project${count === 1 ? "" : "s"}.`,
    position: node.position,
    href: `/explore/technology/${encodeURIComponent(name)}`,
  };
}

function pathToSelection(monolith: PathMonolith): WorldSelection {
  const { path, position } = monolith;
  return {
    id: `path:${path.slug}`,
    label: path.title,
    description:
      path.subtitle ??
      `${path.itemCount} items${path.estimatedDurationMinutes ? ` · ~${path.estimatedDurationMinutes} min` : ""}`,
    position,
    href: `/learning-paths/${path.slug}`,
  };
}

function guideToSelection(): WorldSelection {
  return {
    id: "guide:ultron",
    label: `${GUIDE_NAME} — AI Exploration Guide`,
    description: GUIDE_WELCOME,
    position: [0, 36, 0],
    href: null,
  };
}

function ecoToSelection(
  slug: string,
  graph: EcosystemGraph,
  satellites: { node: EcosystemGraph["nodes"][number]; position: [number, number, number] }[],
): WorldSelection {
  const node = graph.nodes.find((n) => n.slug === slug);
  const position = satellites.find((s) => s.node.slug === slug)?.position ?? [0, 0, 0];
  return {
    id: `eco:${slug}`,
    label: node?.title ?? slug,
    description: node?.tagline ?? "Ecosystem project",
    position,
    href: `/ecosystem?project=${encodeURIComponent(slug)}`,
  };
}

function WorldSearch({
  projects,
  technologies,
  learningPaths,
  islands,
  techNodes,
  pathMonoliths,
  onPick,
  onClose,
}: {
  projects: PublicProjectSummary[];
  technologies: PublicProjectTechnologyCount[];
  learningPaths: PublicLearningPathSummary[];
  islands: ProjectIsland[];
  techNodes: TechNode[];
  pathMonoliths: PathMonolith[];
  onPick: (selection: WorldSelection) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const q = query.trim().toLowerCase();
  const results: { key: string; label: string; detail: string; pick: () => void }[] = [];

  if (q) {
    for (const destination of WORLD_DESTINATIONS) {
      if (destination.label.toLowerCase().includes(q)) {
        results.push({
          key: `d:${destination.id}`,
          label: destination.label,
          detail: "District",
          pick: () => onPick(destination),
        });
      }
    }
    for (const project of projects) {
      if (
        project.title.toLowerCase().includes(q) ||
        project.tagline?.toLowerCase().includes(q) ||
        project.category.toLowerCase().includes(q)
      ) {
        results.push({
          key: `p:${project.slug}`,
          label: project.title,
          detail: `Project · ${project.category}`,
          pick: () => {
            const island = islands.find((i) => i.project.slug === project.slug);
            if (island) onPick(islandToSelection(island));
            else
              onPick({
                id: `project:${project.slug}`,
                label: project.title,
                description: project.tagline || project.shortDescription,
                position: [0, 0, 0],
                href: `/projects/${project.slug}`,
                project,
              });
          },
        });
      }
    }
    for (const tech of technologies) {
      if (tech.name.toLowerCase().includes(q)) {
        results.push({
          key: `t:${tech.name}`,
          label: tech.name,
          detail: `Technology · ${tech.category}`,
          pick: () => {
            const node = techNodes.find((n) => n.technology.name === tech.name);
            if (node) onPick(techToSelection(node));
          },
        });
      }
    }
    for (const path of learningPaths) {
      if (path.title.toLowerCase().includes(q)) {
        results.push({
          key: `lp:${path.slug}`,
          label: path.title,
          detail: "Learning path",
          pick: () => {
            const monolith = pathMonoliths.find((m) => m.path.slug === path.slug);
            if (monolith) onPick(pathToSelection(monolith));
          },
        });
      }
    }
  }

  return (
    <div
      className="pointer-events-auto absolute inset-x-0 top-0 z-20 flex justify-center px-4 pt-20 sm:pt-24"
      role="dialog"
      aria-label="Search the world"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface/95 p-4 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") onClose();
              if (event.key === "Enter" && results[0]) {
                results[0].pick();
                onClose();
              }
            }}
            placeholder="Search projects, technologies, districts…"
            className="w-full rounded-full border border-border bg-background px-4 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:text-foreground"
            aria-label="Close search"
          >
            ✕
          </button>
        </div>
        {q ? (
          <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto">
            {results.length === 0 ? (
              <li className="px-3 py-2 text-xs text-muted">
                Nothing in the universe matches “{query}”.
              </li>
            ) : (
              results.slice(0, 12).map((result) => (
                <li key={result.key}>
                  <button
                    type="button"
                    onClick={() => {
                      result.pick();
                      onClose();
                    }}
                    className="block w-full rounded-lg px-3 py-2 text-left transition-colors hover:bg-raised"
                  >
                    <span className="block truncate text-sm font-medium text-foreground">
                      {result.label}
                    </span>
                    <span className="block text-[11px] text-muted">{result.detail}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : (
          <p className="mt-3 px-1 text-[11px] text-muted">
            Type to find a project building, technology node, learning path, or district.
          </p>
        )}
      </div>
    </div>
  );
}

class WorldErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="font-display text-2xl text-foreground">
            The world could not be rendered on this device.
          </p>
          <p className="max-w-md text-sm text-muted">
            Everything in the world is still available through the regular archive.
          </p>
          <div className="flex gap-3">
            <Link
              href="/projects"
              className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-background"
            >
              Browse projects
            </Link>
            <Link
              href="/"
              className="rounded-full border border-border px-5 py-2 text-sm text-foreground"
            >
              Back to home
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const INTRO_FROM = new THREE.Vector3(110, 70, 140);
const INTRO_TO = new THREE.Vector3(36, 28, 46);
const INTRO_MS = 2600;

function ZoomRig({
  zoom,
  controlsRef,
}: {
  zoom: number;
  controlsRef: WorldControlsRef;
}) {
  const applied = useRef(1);
  useFrame((state) => {
    if (Math.abs(zoom - applied.current) < 1e-4) return;
    const controls = controlsRef.current;
    if (!controls) {
      applied.current = zoom;
      return;
    }
    const offset = state.camera.position.clone().sub(controls.target);
    state.camera.position
      .copy(controls.target)
      .addScaledVector(offset, zoom / applied.current);
    controls.update();
    applied.current = zoom;
  });
  return null;
}

function IntroRig() {
  const done = useRef(false);
  const start = useRef<number | null>(null);
  useFrame((state, delta) => {
    if (done.current) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      done.current = true;
      state.camera.position.copy(INTRO_TO);
      return;
    }
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = Math.min(
      (state.clock.elapsedTime - start.current) * 1000,
      INTRO_MS,
    );
    const k = 1 - Math.pow(1 - t / INTRO_MS, 3);
    state.camera.position.lerpVectors(INTRO_FROM, INTRO_TO, k);
    state.camera.lookAt(0, 12, 0);
    if (t >= INTRO_MS) done.current = true;
    void delta;
  });
  return null;
}

type WorldMode = "god" | ExplorerMode;

function WorldOverlay({
  quality,
  mode,
  finePointer,
  selected,
  projects,
  onSelect,
  onModeChange,
  onClear,
  onGuidePick,
  onOpenGuide,
  onOpenSearch,
  onReturnCentre,
  onZoomIn,
  onZoomOut,
  canZoom,
  mapMode,
  onToggleMap,
  guideEnabled,
  guideMessages,
  guideSuggestions,
  onGuideSend,
}: {
  quality: WorldQuality;
  mode: WorldMode;
  finePointer: boolean;
  selected: WorldSelection | null;
  projects: PublicProjectSummary[];
  onSelect: (destination: WorldSelection) => void;
  onModeChange: (mode: WorldMode) => void;
  onClear: () => void;
  onGuidePick: (suggestion: GuideSuggestion) => void;
  onOpenGuide: () => void;
  onOpenSearch: () => void;
  onReturnCentre: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  canZoom: boolean;
  mapMode: boolean;
  onToggleMap: () => void;
  guideEnabled: boolean;
  guideMessages: GuideMessage[];
  guideSuggestions: GuideSuggestion[];
  onGuideSend: (text: string) => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary">
            Project Universe
          </p>
          <h1 className="font-display text-xl leading-tight text-foreground sm:text-2xl">
            Universe Hub
          </h1>
          <p className="mt-0.5 hidden max-w-sm truncate text-xs text-muted sm:block">
            {mode !== "god"
              ? "Click to capture mouse · WASD move · Shift sprint · Esc release."
              : finePointer
                ? "Drag to orbit · scroll to zoom · click a beacon."
                : "Drag to explore · pinch to zoom · tap a beacon."}
          </p>
        </div>
        <div className="flex max-w-[60%] flex-wrap items-center justify-end gap-1.5">
          {finePointer ? (
            <div className="flex rounded-full border border-border bg-surface/80 p-0.5 backdrop-blur">
              {(["god", "explore", "first"] as const).map((candidate) => (
                <button
                  key={candidate}
                  type="button"
                  onClick={() => onModeChange(candidate)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    mode === candidate
                      ? "bg-accent text-background"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {candidate === "god" ? "God" : candidate === "explore" ? "Explore" : "First"}
                </button>
              ))}
            </div>
          ) : null}
          <span className="rounded-full border border-border bg-surface/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-muted backdrop-blur">
            {mode === "god" ? "God" : mode === "explore" ? "3rd" : "1st"} · {quality}
          </span>
          {canZoom ? (
            <div className="pointer-events-auto flex items-center rounded-full border border-border bg-surface/80 backdrop-blur">
              <button
                type="button"
                onClick={onZoomOut}
                className="px-2.5 py-1 text-sm leading-none text-muted transition-colors hover:text-foreground"
                aria-label="Zoom out"
              >
                −
              </button>
              <span className="h-3 w-px bg-border" aria-hidden="true" />
              <button
                type="button"
                onClick={onZoomIn}
                className="px-2.5 py-1 text-sm leading-none text-muted transition-colors hover:text-foreground"
                aria-label="Zoom in"
              >
                +
              </button>
            </div>
          ) : null}
          <button
            type="button"
            onClick={onToggleMap}
            className="pointer-events-auto rounded-full border border-border bg-surface/80 px-2.5 py-1 text-[11px] text-muted backdrop-blur transition-colors hover:text-accent"
          >
            {mapMode ? "3D" : "Map"}
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            className="pointer-events-auto rounded-full border border-border bg-surface/80 px-2.5 py-1 text-[11px] text-muted backdrop-blur transition-colors hover:text-accent"
          >
            Search
          </button>
          <button
            type="button"
            onClick={onReturnCentre}
            className="pointer-events-auto rounded-full border border-border bg-surface/80 px-2.5 py-1 text-[11px] text-muted backdrop-blur transition-colors hover:text-accent"
          >
            ◎ Centre
          </button>
          {guideEnabled ? (
            <button
              type="button"
              onClick={onOpenGuide}
              className="pointer-events-auto rounded-full border border-accent/60 bg-accent/15 px-2.5 py-1 text-[11px] font-semibold text-accent backdrop-blur transition-colors hover:bg-accent/25"
            >
              ✦ {GUIDE_NAME}
            </button>
          ) : null}
          <Link
            href="/"
            className="pointer-events-auto rounded-full border border-border bg-surface/80 px-2.5 py-1 text-[11px] text-muted backdrop-blur transition-colors hover:text-accent"
          >
            ← Exit
          </Link>
        </div>
      </div>

      {selected ? (
        <div
          className={`pointer-events-auto mx-auto mb-24 w-full rounded-2xl border border-border bg-surface/90 p-5 shadow-2xl backdrop-blur-md sm:mb-6 ${
            selected.id === "guide:ultron"
              ? "flex max-h-[75svh] max-w-md flex-col"
              : "max-w-sm"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg text-foreground">{selected.label}</h2>
              {selected.id !== "guide:ultron" ? (
                <p className="mt-1 text-sm leading-6 text-muted">{selected.description}</p>
              ) : null}
              {selected.project ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted">
                    {selected.project.category}
                  </span>
                  <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted">
                    {selected.project.status}
                  </span>
                  {selected.project.isFeatured ? (
                    <span className="rounded-full border border-accent/50 px-2 py-0.5 text-[11px] text-accent">
                      featured
                    </span>
                  ) : null}
                  {selected.project.technologies.slice(0, 4).map((tech) => (
                    <span
                      key={tech.name}
                      className="rounded-full bg-surface px-2 py-0.5 text-[11px] text-muted"
                    >
                      {tech.name}
                    </span>
                  ))}
                </div>
              ) : null}
              {selected.id === "guide:ultron" ? (
                <GuidePanel
                  messages={guideMessages}
                  suggestions={guideSuggestions}
                  onSend={onGuideSend}
                  onPickSuggestion={onGuidePick}
                />
              ) : null}
              {selected.id === "architecture" ? (
                <ArchitectureDirectory projects={projects} />
              ) : null}
              {selected.id === "community" ? (
                <ul className="mt-3 max-h-44 space-y-1.5 overflow-y-auto pr-1">
                  {projects.slice(0, 8).map((project) => (
                    <li key={project.slug}>
                      <Link
                        href={`/projects/${project.slug}`}
                        className="block rounded-lg border border-border bg-background/60 px-3 py-2 transition-colors hover:border-accent"
                      >
                        <span className="block truncate text-xs font-medium text-foreground">
                          {project.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-muted">
                          Feedback &amp; discussions on the project page
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
              {selected.id === "nexus" ? (
                <div className="mt-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                    Explore from here
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {WORLD_DESTINATIONS.filter(
                      (d) => d.id !== "nexus" && d.id !== "community",
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onSelect(d)}
                        className="rounded-full border border-border bg-background/60 px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-accent hover:text-accent"
                      >
                        {d.label}
                      </button>
                    ))}
                    <Link
                      href="/projects"
                      className="rounded-full border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent transition-colors hover:bg-accent/20"
                    >
                      All projects →
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClear}
              className="rounded-full border border-border px-2.5 py-1 text-xs text-muted transition-colors hover:text-foreground"
              aria-label="Close panel"
            >
              ✕
            </button>
          </div>
          {selected.href ? (
            <Link
              href={selected.href}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5"
            >
              {selected.project ? "Open project" : "Enter destination"}
              <span aria-hidden="true">→</span>
            </Link>
          ) : selected.id !== "architecture" && selected.id !== "community" ? (
            <p className="mt-4 font-mono text-xs uppercase tracking-widest text-primary">
              You are here
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="pointer-events-auto flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {WORLD_DESTINATIONS.map((destination) => (
          <button
            key={destination.id}
            type="button"
            onClick={() => onSelect(destination)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
              selected?.id === destination.id
                ? "border-accent bg-accent/15 text-accent"
                : "border-border bg-surface/80 text-muted backdrop-blur hover:text-foreground"
            }`}
          >
            {destination.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function WorldCanvas({
  theme,
  projects,
  technologies,
  learningPaths,
  ecosystem,
}: {
  theme: PublicTheme | null;
  projects: PublicProjectSummary[];
  technologies: PublicProjectTechnologyCount[];
  learningPaths: PublicLearningPathSummary[];
  ecosystem: EcosystemGraph | null;
}) {
  const [liteMode] = useState(() => shouldSkipHeavyEffects());
  const [quality] = useState<WorldQuality>(() => detectWorldQuality());
  const [mode, setMode] = useState<WorldMode>("god");
  const [finePointer, setFinePointer] = useState(false);
  const [selected, setSelected] = useState<WorldSelection | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [guideMessages, setGuideMessages] = useState<GuideMessage[]>([]);
  const [guideSuggestions, setGuideSuggestions] = useState<GuideSuggestion[]>([]);
  const [zoom, setZoom] = useState(1);
  const [mapMode, setMapMode] = useState(false);
  const controlsRef = useRef<WorldControlsRef["current"]>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const palette = useMemo(() => resolveWorldPalette(theme?.tokens), [theme]);
  const particlesEnabled = theme?.tokens.world?.effects?.particles !== false;
  const starsEnabled = theme?.tokens.world?.effects?.stars !== false;
  const guideEnabled = theme?.tokens.world?.guide?.enabled !== false;
  const islands = useMemo(() => layoutProjectIslands(projects), [projects]);
  const techNodes = useMemo(() => layoutTechNodes(technologies), [technologies]);
  const pathMonoliths = useMemo(
    () => layoutPathMonoliths(learningPaths),
    [learningPaths],
  );
  const ecoSatellites = useMemo(
    () => (ecosystem ? layoutEcoSatellites(ecosystem.nodes) : []),
    [ecosystem],
  );
  const suggestions = useMemo(
    () => buildGuideSuggestions(projects, technologies, learningPaths),
    [projects, technologies, learningPaths],
  );

  const pickGuideSuggestion = (suggestion: GuideSuggestion) => {
    if (suggestion.kind === "project") {
      const island = islands.find((i) => i.project.slug === suggestion.ref);
      if (island) setSelected(islandToSelection(island));
      return;
    }
    if (suggestion.kind === "technology") {
      const node = techNodes.find((n) => n.technology.name === suggestion.ref);
      if (node) setSelected(techToSelection(node));
      return;
    }
    if (suggestion.kind === "path") {
      const monolith = pathMonoliths.find((m) => m.path.slug === suggestion.ref);
      if (monolith) setSelected(pathToSelection(monolith));
      return;
    }
    const destination = WORLD_DESTINATIONS.find((d) => d.id === suggestion.ref);
    if (destination) setSelected(destination);
  };

  const openGuide = () => {
    setSelected(guideToSelection());
    setGuideMessages((prev) =>
      prev.length
        ? prev
        : [{ role: "ultron", text: `${GUIDE_WELCOME} ${GUIDE_INTRO}` }],
    );
    setGuideSuggestions((prev) => (prev.length ? prev : suggestions));
  };

  const sendToGuide = (text: string) => {
    setGuideMessages((prev) => [...prev, { role: "user", text }]);
    const reply = guideRespond(text, {
      projects,
      technologies,
      learningPaths,
      destinations: WORLD_DESTINATIONS,
      suggestions,
    });
    setGuideMessages((prev) => [...prev, { role: "ultron", text: reply.text }]);
    setGuideSuggestions(reply.suggestions);
    if (reply.autoPick) {
      const target = reply.autoPick;
      window.setTimeout(() => pickGuideSuggestion(target), 900);
    }
  };

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(pointer: fine)");
    const update = () => setFinePointer(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const focus = selected;

  if (liteMode) {
    return <WorldLiteMap theme={theme} projects={projects} />;
  }

  if (mapMode) {
    return (
      <WorldLiteMap
        theme={theme}
        projects={projects}
        onToggleMap={() => setMapMode(false)}
      />
    );
  }

  return (
    <WorldErrorBoundary>
      <div
        ref={containerRef}
        className="relative h-[100svh] w-full overflow-hidden bg-background"
        onClick={(event) => {
          if (mode === "god") return;
          const target = event.target as HTMLElement;
          if (target.closest("button, a, input, select, textarea")) return;
          const canvas = containerRef.current?.querySelector("canvas");
          if (canvas && document.pointerLockElement !== canvas) {
            canvas.requestPointerLock();
          }
        }}
      >
        <Canvas
          dpr={qualityDpr(quality)}
          camera={{ position: [36, 28, 46], fov: 50, near: 0.1, far: 500 }}
          gl={{ antialias: quality !== "low", alpha: false }}
          shadows={quality === "high"}
        >
          <IntroRig />
          <ZoomRig zoom={zoom} controlsRef={controlsRef} />
          <NexusScene
            palette={palette}
            quality={quality}
            particlesEnabled={particlesEnabled}
            starsEnabled={starsEnabled}
            guideEnabled={guideEnabled}
            selectedId={selected?.id ?? null}
            islands={islands}
            techNodes={techNodes}
            pathMonoliths={pathMonoliths}
            ecoGraph={ecosystem}
            ecoSatellites={ecoSatellites}
            focus={mode === "god" ? focus : null}
            onSelect={setSelected}
            onSelectIsland={(island) => setSelected(islandToSelection(island))}
            onSelectTech={(node) => setSelected(techToSelection(node))}
            onSelectPath={(monolith) => setSelected(pathToSelection(monolith))}
            onSelectEcoNode={(slug) =>
              ecosystem && setSelected(ecoToSelection(slug, ecosystem, ecoSatellites))
            }
            onSelectGuide={openGuide}
            controlsRef={controlsRef}
            orbitEnabled={mode === "god"}
            autoRotate={mode === "god" && !finePointer && quality !== "low"}
          />
          {mode !== "god" ? (
            <ExplorerRig
              mode={mode}
              palette={palette}
            />
          ) : null}
        </Canvas>
        <WorldOverlay
          quality={quality}
          mode={mode}
          finePointer={finePointer}
          selected={selected}
          projects={projects}
          onSelect={setSelected}
          onModeChange={setMode}
          onClear={() => setSelected(null)}
          onGuidePick={pickGuideSuggestion}
          onOpenGuide={openGuide}
          guideMessages={guideMessages}
          guideSuggestions={guideSuggestions}
          onGuideSend={sendToGuide}
          onOpenSearch={() => setSearchOpen(true)}
          onReturnCentre={() =>
            setSelected(WORLD_DESTINATIONS.find((d) => d.id === "nexus") ?? null)
          }
          onZoomIn={() => setZoom((z) => Math.min(3, +(z * 1.3).toFixed(3)))}
          onZoomOut={() => setZoom((z) => Math.max(0.35, +(z / 1.3).toFixed(3)))}
          canZoom={mode === "god"}
          mapMode={mapMode}
          onToggleMap={() => setMapMode((m) => !m)}
          guideEnabled={guideEnabled}
        />
        {searchOpen ? (
          <WorldSearch
            projects={projects}
            technologies={technologies}
            learningPaths={learningPaths}
            islands={islands}
            techNodes={techNodes}
            pathMonoliths={pathMonoliths}
            onPick={setSelected}
            onClose={() => setSearchOpen(false)}
          />
        ) : null}
      </div>
    </WorldErrorBoundary>
  );
}
