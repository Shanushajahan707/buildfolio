"use client";

import { Canvas } from "@react-three/fiber";
import Link from "next/link";
import { Component, useMemo, useRef, useState, type ReactNode } from "react";
import type { EcosystemGraph } from "@/types/ecosystem";
import type { PublicLearningPathSummary } from "@/types/learning-path";
import type {
  PublicProjectSummary,
  PublicProjectTechnologyCount,
  PublicTheme,
} from "@/types/project";
import { WORLD_DESTINATIONS, type WorldDestination } from "./destinations";
import NexusScene, { type WorldControlsRef } from "./NexusScene";
import { layoutProjectIslands, type ProjectIsland } from "./project-layout";
import { layoutTechNodes, type TechNode } from "./tech-layout";
import { layoutEcoSatellites, layoutPathMonoliths, type PathMonolith } from "./region-layout";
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

function WorldOverlay({
  quality,
  selected,
  projects,
  onSelect,
  onClear,
}: {
  quality: WorldQuality;
  selected: WorldSelection | null;
  projects: PublicProjectSummary[];
  onSelect: (destination: WorldSelection) => void;
  onClear: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-primary">
            Project Universe
          </p>
          <h1 className="mt-1 font-display text-2xl text-foreground sm:text-3xl">
            Development Nexus
          </h1>
          <p className="mt-1 hidden max-w-sm text-sm text-muted sm:block">
            Drag to orbit · scroll to zoom · click a beacon to visit a district.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="rounded-full border border-border bg-surface/80 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-muted backdrop-blur">
            God mode · {quality}
          </span>
          <Link
            href="/"
            className="pointer-events-auto rounded-full border border-border bg-surface/80 px-3 py-1 text-xs text-muted backdrop-blur transition-colors hover:text-accent"
          >
            ← Exit world
          </Link>
        </div>
      </div>

      {selected ? (
        <div className="pointer-events-auto mx-auto mb-24 w-full max-w-sm rounded-2xl border border-border bg-surface/90 p-5 shadow-2xl backdrop-blur-md sm:mb-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg text-foreground">{selected.label}</h2>
              <p className="mt-1 text-sm leading-6 text-muted">{selected.description}</p>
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
  const [quality] = useState<WorldQuality>(() => detectWorldQuality());
  const [selected, setSelected] = useState<WorldSelection | null>(null);
  const controlsRef = useRef<WorldControlsRef["current"]>(null);
  const palette = useMemo(() => resolveWorldPalette(theme?.tokens), [theme]);
  const particlesEnabled = theme?.tokens.world?.effects?.particles !== false;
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

  const focus = selected;

  return (
    <WorldErrorBoundary>
      <div className="relative h-[100svh] w-full overflow-hidden bg-background">
        <Canvas
          dpr={qualityDpr(quality)}
          camera={{ position: [26, 20, 34], fov: 50, near: 0.1, far: 400 }}
          gl={{ antialias: quality !== "low", alpha: false }}
          shadows={quality === "high"}
        >
          <NexusScene
            palette={palette}
            quality={quality}
            particlesEnabled={particlesEnabled}
            selectedId={selected?.id ?? null}
            islands={islands}
            techNodes={techNodes}
            pathMonoliths={pathMonoliths}
            ecoGraph={ecosystem}
            ecoSatellites={ecoSatellites}
            focus={focus}
            onSelect={setSelected}
            onSelectIsland={(island) => setSelected(islandToSelection(island))}
            onSelectTech={(node) => setSelected(techToSelection(node))}
            onSelectPath={(monolith) => setSelected(pathToSelection(monolith))}
            onSelectEcoNode={(slug) =>
              ecosystem && setSelected(ecoToSelection(slug, ecosystem, ecoSatellites))
            }
            controlsRef={controlsRef}
          />
        </Canvas>
        <WorldOverlay
          quality={quality}
          selected={selected}
          projects={projects}
          onSelect={setSelected}
          onClear={() => setSelected(null)}
        />
      </div>
    </WorldErrorBoundary>
  );
}
