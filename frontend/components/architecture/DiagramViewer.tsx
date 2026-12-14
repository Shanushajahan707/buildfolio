"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Box,
  Cloud,
  Code2,
  CreditCard,
  Cpu,
  Database,
  FileText,
  Film,
  GitBranch,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  Maximize2,
  Minimize2,
  Monitor,
  Music,
  Search,
  Server,
  Settings,
  Shield,
  Smartphone,
  Store,
  Terminal,
  Users,
  Workflow,
  Zap,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import {
  buildAdjacency,
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  diagramBounds,
  edgeEndpoints,
  nodeHeight,
  nodeWidth,
  toViewerDiagram,
  type ViewerDiagram,
  type ViewerNode,
} from "./diagram-model";
import type {
  ArchitectureDiagram,
  PublicArchitectureDiagram,
} from "@/types/architecture";

const ICONS: Record<string, LucideIcon> = {
  globe: Globe,
  server: Server,
  database: Database,
  users: Users,
  cpu: Cpu,
  cloud: Cloud,
  shield: Shield,
  box: Box,
  "git-branch": GitBranch,
  zap: Zap,
  "hard-drive": HardDrive,
  "message-square": MessageSquare,
  "credit-card": CreditCard,
  film: Film,
  music: Music,
  search: Search,
  settings: Settings,
  layers: Layers,
  workflow: Workflow,
  monitor: Monitor,
  smartphone: Smartphone,
  terminal: Terminal,
  code: Code2,
  store: Store,
  key: KeyRound,
  "file-text": FileText,
};

function nodeIcon(node: ViewerNode): LucideIcon {
  if (node.icon && ICONS[node.icon]) {
    return ICONS[node.icon]!;
  }
  switch (node.category) {
    case "user":
      return Users;
    case "frontend":
    case "client":
      return Monitor;
    case "backend":
    case "service":
      return Server;
    case "database":
      return Database;
    case "queue":
      return Workflow;
    case "cache":
      return Zap;
    case "storage":
      return HardDrive;
    case "infrastructure":
      return Cloud;
    case "security":
      return Shield;
    case "external":
      return Globe;
    default:
      return Box;
  }
}

interface ViewState {
  tx: number;
  ty: number;
  k: number;
}

export interface DiagramHighlight {
  nodeIds?: ReadonlySet<string>;
  edgeIds?: ReadonlySet<string>;
  activeNodeId?: string | null;
  activeEdgeId?: string | null;
}

interface DiagramViewerProps {
  diagram: ArchitectureDiagram | PublicArchitectureDiagram;
  projectSlug?: string;
  highlight?: DiagramHighlight | null;
  onNodeSelect?: (node: ViewerNode | null) => void;
  embedded?: boolean;
}

export function DiagramViewer({
  diagram: diagramInput,
  projectSlug,
  highlight = null,
  onNodeSelect,
  embedded = false,
}: DiagramViewerProps) {
  const diagram = useMemo(() => toViewerDiagram(diagramInput), [diagramInput]);
  const bounds = useMemo(() => diagramBounds(diagram), [diagram]);
  const isDb = diagram.type === "database-relationship";
  const nodeById = useMemo(
    () => new Map(diagram.nodes.map((node) => [node.id, node])),
    [diagram.nodes],
  );
  const adjacency = useMemo(() => buildAdjacency(diagram.edges), [diagram.edges]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const [view, setView] = useState<ViewState>({ tx: 0, ty: 0, k: 1 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [legendOpen, setLegendOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const viewedRef = useRef(false);

  const fitView = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const k = Math.min(
      (rect.width - 32) / bounds.width,
      (rect.height - 32) / bounds.height,
      1.5,
    );
    const safeK = Math.max(k, 0.05);
    setView({
      k: safeK,
      tx: (rect.width - bounds.width * safeK) / 2,
      ty: (rect.height - bounds.height * safeK) / 2,
    });
  }, [bounds]);

  const resetView = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const k = 1;
    setView({
      k,
      tx: (rect.width - bounds.width * k) / 2,
      ty: (rect.height - bounds.height * k) / 2,
    });
  }, [bounds]);

  useEffect(() => {
    fitView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagram.id]);

  // Re-fit when the container resizes (fonts, layout shifts, fullscreen).
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => fitView());
    observer.observe(container);
    return () => observer.disconnect();
  }, [fitView]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (viewedRef.current || !projectSlug) return;
    viewedRef.current = true;
    trackEvent({
      eventType: "architecture_diagram_viewed",
      projectSlug,
      pagePath: window.location.pathname,
      metadata: { diagram: diagram.id },
    });
  }, [projectSlug, diagram.id]);

  const zoomBy = useCallback((factor: number) => {
    setView((current) => {
      const container = containerRef.current;
      const rect = container?.getBoundingClientRect();
      const cx = rect ? rect.width / 2 : 0;
      const cy = rect ? rect.height / 2 : 0;
      const k = Math.min(Math.max(current.k * factor, 0.05), 4);
      const worldX = (cx - current.tx) / current.k;
      const worldY = (cy - current.ty) / current.k;
      return { k, tx: cx - worldX * k, ty: cy - worldY * k };
    });
  }, []);

  // Wheel zoom needs a non-passive listener.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = container.getBoundingClientRect();
      const cx = event.clientX - rect.left;
      const cy = event.clientY - rect.top;
      setView((current) => {
        const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
        const k = Math.min(Math.max(current.k * factor, 0.05), 4);
        const worldX = (cx - current.tx) / current.k;
        const worldY = (cy - current.ty) / current.k;
        return { k, tx: cx - worldX * k, ty: cy - worldY * k };
      });
    };
    container.addEventListener("wheel", onWheel, { passive: false });
    return () => container.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      tx: view.tx,
      ty: view.ty,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setView((current) => ({
      ...current,
      tx: drag.tx + (event.clientX - drag.x),
      ty: drag.ty + (event.clientY - drag.y),
    }));
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const selected = selectedId ? nodeById.get(selectedId) ?? null : null;
  const neighbors = useMemo(() => {
    if (!selectedId) return new Set<string>();
    return adjacency.neighbors.get(selectedId) ?? new Set<string>();
  }, [selectedId, adjacency]);

  const queryLower = query.trim().toLowerCase();
  const matchIds = useMemo(() => {
    if (!queryLower) return null;
    const matches = new Set<string>();
    for (const node of diagram.nodes) {
      const haystack = [node.label, node.technology ?? "", CATEGORY_LABELS[node.category]]
        .join(" ")
        .toLowerCase();
      if (haystack.includes(queryLower)) matches.add(node.id);
    }
    return matches;
  }, [queryLower, diagram.nodes]);

  const highlightedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (highlight?.nodeIds) {
      for (const id of highlight.nodeIds) set.add(id);
    }
    if (selectedId) {
      set.add(selectedId);
      for (const id of neighbors) set.add(id);
    }
    return set;
  }, [highlight, selectedId, neighbors]);

  const highlightedEdgeIds = useMemo(() => {
    const set = new Set<string>();
    if (highlight?.edgeIds) {
      for (const id of highlight.edgeIds) set.add(id);
    }
    if (highlight?.activeEdgeId) set.add(highlight.activeEdgeId);
    if (selectedId) {
      for (const edgeId of adjacency.edgesByNode.get(selectedId) ?? []) {
        set.add(edgeId);
      }
    }
    if (highlight?.activeNodeId) {
      for (const edgeId of adjacency.edgesByNode.get(highlight.activeNodeId) ?? []) {
        set.add(edgeId);
      }
    }
    return set;
  }, [highlight, selectedId, adjacency]);

  const selectNode = useCallback(
    (node: ViewerNode | null) => {
      setSelectedId(node?.id ?? null);
      onNodeSelect?.(node);
      if (node && projectSlug) {
        trackEvent({
          eventType: "architecture_node_selected",
          projectSlug,
          pagePath: window.location.pathname,
          metadata: { diagram: diagram.id, nodeCategory: node.category },
        });
      }
    },
    [onNodeSelect, projectSlug, diagram.id],
  );

  const legendItems = useMemo(() => {
    if (diagram.legend.length > 0) return diagram.legend;
    const seen = new Map<string, ViewerDiagram["legend"][number]>();
    for (const node of diagram.nodes) {
      if (!seen.has(node.category)) {
        seen.set(node.category, {
          id: node.category,
          label: CATEGORY_LABELS[node.category],
          color: CATEGORY_COLORS[node.category],
          description: null,
        });
      }
    }
    return [...seen.values()];
  }, [diagram]);

  const annotationsByNode = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const annotation of diagram.annotations) {
      if (!annotation.nodeId) continue;
      const list = map.get(annotation.nodeId) ?? [];
      list.push(annotation.text);
      map.set(annotation.nodeId, list);
    }
    return map;
  }, [diagram.annotations]);

  const diagramAnnotations = diagram.annotations.filter((a) => !a.nodeId);

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void container.requestFullscreen();
    }
  }, []);

  const hasHighlight = highlightedEdgeIds.size > 0 || highlightedNodeIds.size > 0;

  return (
    <div
      ref={containerRef}
      className="relative h-[70vh] min-h-[480px] overflow-hidden rounded-2xl border border-border bg-[#0b1020] select-none"
      style={{ touchAction: "none", height: isFullscreen ? "100vh" : undefined }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClick={(event) => {
        if (event.target === event.currentTarget) selectNode(null);
      }}
      role="application"
      aria-label={`Interactive diagram: ${diagram.title}`}
    >
      {/* Canvas */}
      <div
        className="absolute left-0 top-0"
        style={{
          width: bounds.width,
          height: bounds.height,
          transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.k})`,
          transformOrigin: "0 0",
        }}
      >
        <svg
          width={bounds.width}
          height={bounds.height}
          viewBox={`0 0 ${bounds.width} ${bounds.height}`}
          className="absolute inset-0"
          aria-hidden="true"
        >
          <defs>
            <marker
              id={`arch-arrow-${diagram.id}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#64748b" />
            </marker>
            <marker
              id={`arch-arrow-lit-${diagram.id}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#2dd4bf" />
            </marker>
          </defs>
          {diagram.edges.map((edge) => {
            const ends = edgeEndpoints(edge, nodeById, isDb);
            if (!ends) return null;
            const lit = highlightedEdgeIds.has(edge.id);
            const dimmed = hasHighlight && !lit;
            const active = highlight?.activeEdgeId === edge.id;
            const x1 = ends.x1 - bounds.x;
            const y1 = ends.y1 - bounds.y;
            const x2 = ends.x2 - bounds.x;
            const y2 = ends.y2 - bounds.y;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            const stroke = active || lit ? "#2dd4bf" : "#475569";
            const strokeWidth = active ? 3 : lit ? 2.25 : 1.5;
            const dash = edge.animated ? "6 6" : undefined;
            const markerId = lit || active ? `arch-arrow-lit-${diagram.id}` : `arch-arrow-${diagram.id}`;
            return (
              <g key={edge.id} opacity={dimmed ? 0.25 : 1}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dash}
                  markerEnd={`url(#${markerId})`}
                  markerStart={
                    edge.direction === "bidirectional"
                      ? `url(#${markerId})`
                      : undefined
                  }
                />
                {edge.label ? (
                  <text
                    x={mx}
                    y={my - 6}
                    textAnchor="middle"
                    className="fill-slate-400"
                    fontSize={11}
                    style={{ paintOrder: "stroke", stroke: "#0b1020", strokeWidth: 4 }}
                  >
                    {edge.label}
                  </text>
                ) : null}
                {edge.cardinality ? (
                  <text
                    x={mx}
                    y={my + 14}
                    textAnchor="middle"
                    className="fill-teal-300/80"
                    fontSize={10}
                    fontFamily="monospace"
                  >
                    {edge.cardinality}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>

        {/* Nodes */}
        {diagram.nodes.map((node) => {
          const w = nodeWidth(node, isDb);
          const h = nodeHeight(node, isDb);
          const Icon = nodeIcon(node);
          const color = CATEGORY_COLORS[node.category];
          const isSelected = selectedId === node.id;
          const isNeighbor = neighbors.has(node.id);
          const isActiveFlow = highlight?.activeNodeId === node.id;
          const dimmedBySearch = matchIds !== null && !matchIds.has(node.id);
          const dimmedByHighlight =
            highlightedNodeIds.size > 0 &&
            !highlightedNodeIds.has(node.id) &&
            !isNeighbor;
          const annotations = annotationsByNode.get(node.id) ?? [];
          const left = node.x - bounds.x - w / 2;
          const top = node.y - bounds.y;

          return (
            <div key={node.id}>
              <div
                role="button"
                tabIndex={0}
                aria-label={`${node.label} — ${CATEGORY_LABELS[node.category]}`}
                aria-pressed={isSelected}
                onClick={(event) => {
                  event.stopPropagation();
                  selectNode(isSelected ? null : node);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    selectNode(isSelected ? null : node);
                  }
                }}
                className={`absolute cursor-pointer rounded-xl border bg-surface/95 shadow-lg backdrop-blur transition-opacity ${
                  isSelected || isActiveFlow
                    ? "border-accent ring-2 ring-accent/50"
                    : isNeighbor || highlightedNodeIds.has(node.id)
                      ? "border-accent/50"
                      : "border-border hover:border-accent/60"
                } ${dimmedBySearch || dimmedByHighlight ? "opacity-30" : "opacity-100"}`}
                style={{
                  left,
                  top,
                  width: w,
                  minHeight: h,
                  outline: "none",
                }}
              >
                {isDb ? (
                  <div className="flex h-full flex-col">
                    <div className="flex items-center gap-2 border-b border-border/70 px-3 py-1.5">
                      <Icon size={14} style={{ color }} aria-hidden="true" />
                      <span className="truncate text-xs font-semibold text-foreground">
                        {node.label}
                      </span>
                    </div>
                    <ul className="px-2 py-1 font-mono text-[10px] leading-5 text-muted">
                      {(node.fields ?? []).slice(0, 8).map((field) => (
                        <li key={field.name} className="flex items-center gap-1.5">
                          <span className="truncate">{field.name}</span>
                          <span className="text-muted/60">{field.type}</span>
                          {field.primaryKey ? (
                            <span className="rounded bg-amber-400/15 px-1 text-[9px] text-amber-300">
                              PK
                            </span>
                          ) : null}
                          {field.references ? (
                            <span className="rounded bg-sky-400/15 px-1 text-[9px] text-sky-300">
                              FK
                            </span>
                          ) : null}
                        </li>
                      ))}
                      {(node.fields?.length ?? 0) > 8 ? (
                        <li className="text-muted/60">
                          +{(node.fields?.length ?? 0) - 8} more
                        </li>
                      ) : null}
                    </ul>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 px-3 py-2.5">
                    {node.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={node.imageUrl}
                        alt={node.imageAlt ?? ""}
                        loading="lazy"
                        decoding="async"
                        className="h-8 w-8 shrink-0 rounded-lg border border-border object-cover"
                      />
                    ) : (
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border"
                        style={{
                          borderColor: `${color}55`,
                          backgroundColor: `${color}14`,
                          color,
                        }}
                      >
                        <Icon size={15} aria-hidden="true" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-foreground">
                        {node.label}
                      </span>
                      {node.technology ? (
                        <span className="block truncate text-[10px] text-muted">
                          {node.technology}
                        </span>
                      ) : null}
                    </span>
                  </div>
                )}
              </div>
              {annotations.map((text, index) => (
                <div
                  key={`${node.id}-ann-${index}`}
                  className="absolute -bottom-7 left-1/2 w-48 -translate-x-1/2 rounded-lg border border-dashed border-amber-400/40 bg-amber-400/5 px-2 py-1 text-center text-[10px] leading-4 text-amber-200/90"
                >
                  {text}
                </div>
              ))}
            </div>
          );
        })}

        {/* Diagram-level annotations */}
        {diagramAnnotations.map((annotation, index) => (
          <div
            key={annotation.id}
            className="absolute max-w-56 rounded-lg border border-dashed border-amber-400/40 bg-amber-400/5 px-2.5 py-1.5 text-[11px] leading-4 text-amber-200/90"
            style={{
              left: 24 + (index % 3) * 240,
              top: bounds.height - 100 + Math.floor(index / 3) * 36,
            }}
          >
            {annotation.text}
          </div>
        ))}
      </div>

      {/* Toolbar */}
      {!embedded ? (
        <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
          <ToolbarButton label="Zoom in" onClick={() => zoomBy(1.25)}>
            +
          </ToolbarButton>
          <ToolbarButton label="Zoom out" onClick={() => zoomBy(1 / 1.25)}>
            −
          </ToolbarButton>
          <ToolbarButton label="Fit to screen" onClick={fitView}>
            ⤢
          </ToolbarButton>
          <ToolbarButton label="Reset view" onClick={resetView}>
            ⟲
          </ToolbarButton>
          <ToolbarButton
            label={isFullscreen ? "Exit full screen" : "Full screen"}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </ToolbarButton>
          <ToolbarButton
            label={legendOpen ? "Hide legend" : "Show legend"}
            onClick={() => setLegendOpen((open) => !open)}
            active={legendOpen}
          >
            Legend
          </ToolbarButton>
        </div>
      ) : null}

      {/* Search */}
      {!embedded ? (
        <div className="absolute right-3 top-3 z-10 w-44 sm:w-56">
          <label className="flex items-center gap-2 rounded-xl border border-border bg-surface/90 px-3 py-2 backdrop-blur">
            <Search size={13} className="shrink-0 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search nodes…"
              aria-label="Search diagram nodes"
              className="w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted"
            />
          </label>
          {matchIds ? (
            <p className="mt-1 text-right font-mono text-[10px] text-muted">
              {matchIds.size} match{matchIds.size === 1 ? "" : "es"}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Legend */}
      {legendOpen && !embedded ? (
        <div className="absolute bottom-3 left-3 z-10 max-w-64 rounded-xl border border-border bg-surface/95 p-3 backdrop-blur">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
            Legend
          </p>
          <ul className="mt-2 space-y-1.5">
            {legendItems.map((item) => (
              <li key={item.id} className="flex items-center gap-2 text-xs text-muted">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: item.color ?? "#94a3b8" }}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
          {diagram.type === "database-relationship" ? (
            <p className="mt-2 border-t border-border/60 pt-2 text-[10px] leading-4 text-muted">
              Illustrates the documented design — it may not reflect the live
              production database.
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Node detail panel */}
      {selected && !embedded ? (
        <aside
          className="absolute inset-x-3 bottom-3 z-10 rounded-2xl border border-border bg-surface/95 p-4 shadow-xl backdrop-blur sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-14 sm:w-80"
          aria-label={`Details for ${selected.label}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
                {CATEGORY_LABELS[selected.category]}
              </p>
              <h3 className="mt-1 text-base font-semibold text-foreground">
                {selected.label}
              </h3>
              {selected.technology ? (
                <p className="mt-0.5 text-xs text-muted">{selected.technology}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => selectNode(null)}
              aria-label="Close node details"
              className="rounded-full border border-border px-2 py-0.5 text-xs text-muted hover:text-foreground"
            >
              ✕
            </button>
          </div>
          {selected.description ? (
            <p className="mt-2 text-sm leading-6 text-muted">{selected.description}</p>
          ) : null}
          {selected.fields && selected.fields.length > 0 ? (
            <ul className="mt-3 max-h-36 space-y-1 overflow-y-auto rounded-lg border border-border/60 bg-background/60 p-2 font-mono text-[10px] text-muted">
              {selected.fields.map((field) => (
                <li key={field.name} className="flex gap-2">
                  <span className="text-foreground">{field.name}</span>
                  <span>{field.type}</span>
                  {field.primaryKey ? <span className="text-amber-300">PK</span> : null}
                  {field.references ? (
                    <span className="text-sky-300">→ {field.references}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          {neighbors.size > 0 ? (
            <div className="mt-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                Connections
              </p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {[...neighbors].map((id) => {
                  const neighbor = nodeById.get(id);
                  if (!neighbor) return null;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => selectNode(neighbor)}
                        className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-accent hover:text-accent"
                      >
                        {neighbor.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          {projectSlug && (selected.docPageSlug || selected.apiEndpointId) ? (
            <div className="mt-3 flex flex-wrap gap-2 border-t border-border/60 pt-3">
              {selected.docPageSlug ? (
                <a
                  href={`/projects/${projectSlug}/docs/${selected.docPageSlug}`}
                  onClick={() =>
                    trackEvent({
                      eventType: "architecture_documentation_clicked",
                      projectSlug,
                      pagePath: window.location.pathname,
                      metadata: { diagram: diagram.id },
                    })
                  }
                  className="rounded-full border border-accent/40 px-3 py-1.5 text-xs text-accent transition-colors hover:bg-accent/10"
                >
                  Related docs →
                </a>
              ) : null}
              {selected.apiEndpointId ? (
                <a
                  href={`/projects/${projectSlug}/docs#api-${selected.apiEndpointId}`}
                  onClick={() =>
                    trackEvent({
                      eventType: "api_endpoint_viewed",
                      projectSlug,
                      pagePath: window.location.pathname,
                      metadata: { diagram: diagram.id },
                    })
                  }
                  className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                >
                  API endpoint →
                </a>
              ) : null}
            </div>
          ) : null}
        </aside>
      ) : null}

      {diagram.nodes.length === 0 ? (
        <div className="absolute inset-0 grid place-items-center">
          <p className="text-sm text-muted">This diagram has no nodes yet.</p>
        </div>
      ) : null}
    </div>
  );
}

function ToolbarButton({
  label,
  onClick,
  children,
  active,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      onPointerDown={(event) => event.stopPropagation()}
      className={`grid h-8 min-w-8 place-items-center rounded-lg border px-2 text-xs backdrop-blur transition-colors ${
        active
          ? "border-accent/60 bg-accent/10 text-accent"
          : "border-border bg-surface/90 text-muted hover:border-accent/60 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
