"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Maximize2, Minus, Plus, RotateCcw } from "lucide-react";
import type {
  EcosystemNode,
  EcosystemRelationship,
} from "@/types/ecosystem";
import {
  layoutEcosystemGraph,
  layoutOrigin,
  type GraphLayout,
} from "@/lib/ecosystem-layout";
import { relationshipColor } from "./EcosystemLegend";

const NODE_W = 168;
const NODE_H = 58;
const MIN_ZOOM = 0.15;
const MAX_ZOOM = 2.5;

interface ViewState {
  tx: number;
  ty: number;
  k: number;
}

interface ProjectGraphProps {
  nodes: EcosystemNode[];
  relationships: EcosystemRelationship[];
  selectedSlug: string | null;
  selectedRelationshipId: string | null;
  onNodeSelect: (slug: string | null) => void;
  onRelationshipSelect: (id: string | null) => void;
}

function edgeStrokeWidth(strength: number): number {
  return 1 + (strength / 100) * 2.5;
}

export function ProjectGraph({
  nodes,
  relationships,
  selectedSlug,
  selectedRelationshipId,
  onNodeSelect,
  onRelationshipSelect,
}: ProjectGraphProps) {
  const layout: GraphLayout = useMemo(
    () => layoutEcosystemGraph(nodes, relationships),
    [nodes, relationships],
  );
  const origin = useMemo(() => layoutOrigin(layout), [layout]);

  const nodeBySlug = useMemo(
    () => new Map(nodes.map((node) => [node.slug, node])),
    [nodes],
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(
    null,
  );
  const [view, setView] = useState<ViewState>({ tx: 0, ty: 0, k: 1 });
  const fittedKey = useRef("");

  const fitView = useCallback(() => {
    const container = containerRef.current;
    if (!container || layout.width === 0) return;
    const rect = container.getBoundingClientRect();
    const k = Math.min(
      (rect.width - 24) / layout.width,
      (rect.height - 24) / layout.height,
      1.4,
    );
    const safeK = Math.max(k, MIN_ZOOM);
    setView({
      k: safeK,
      tx: (rect.width - layout.width * safeK) / 2,
      ty: (rect.height - layout.height * safeK) / 2,
    });
  }, [layout]);

  const resetView = useCallback(() => {
    fitView();
  }, [fitView]);

  // Fit whenever the graph data changes.
  useEffect(() => {
    const key = `${nodes.length}:${relationships.length}`;
    if (fittedKey.current === key) return;
    fittedKey.current = key;
    // Wait a tick so the container has its final size.
    const id = setTimeout(fitView, 30);
    return () => clearTimeout(id);
  }, [nodes.length, relationships.length, fitView]);

  // Re-fit on container resize.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => fitView());
    observer.observe(container);
    return () => observer.disconnect();
  }, [fitView]);

  const zoomBy = useCallback((factor: number) => {
    setView((current) => {
      const container = containerRef.current;
      const rect = container?.getBoundingClientRect();
      const cx = rect ? rect.width / 2 : 0;
      const cy = rect ? rect.height / 2 : 0;
      const k = Math.min(Math.max(current.k * factor, MIN_ZOOM), MAX_ZOOM);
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
        const k = Math.min(Math.max(current.k * factor, MIN_ZOOM), MAX_ZOOM);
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

  // ----- highlight sets -----
  const selectedNeighbors = useMemo(() => {
    const set = new Set<string>();
    if (!selectedSlug) return set;
    for (const rel of relationships) {
      if (rel.sourceSlug === selectedSlug) set.add(rel.targetSlug);
      if (rel.targetSlug === selectedSlug) set.add(rel.sourceSlug);
    }
    return set;
  }, [selectedSlug, relationships]);

  const hasHighlight = selectedSlug !== null || selectedRelationshipId !== null;

  const edgeDimmed = useCallback(
    (rel: EcosystemRelationship): boolean => {
      if (selectedRelationshipId) {
        return rel.id !== selectedRelationshipId;
      }
      if (selectedSlug) {
        return rel.sourceSlug !== selectedSlug && rel.targetSlug !== selectedSlug;
      }
      return false;
    },
    [selectedSlug, selectedRelationshipId],
  );

  const nodeDimmed = useCallback(
    (slug: string): boolean => {
      if (selectedRelationshipId) {
        const rel = relationships.find((r) => r.id === selectedRelationshipId);
        return !rel || (rel.sourceSlug !== slug && rel.targetSlug !== slug);
      }
      if (selectedSlug) {
        return slug !== selectedSlug && !selectedNeighbors.has(slug);
      }
      return false;
    },
    [selectedSlug, selectedNeighbors, selectedRelationshipId, relationships],
  );

  const pointFor = useCallback(
    (slug: string) => {
      const p = layout.positions.get(slug);
      if (!p) return null;
      return { x: p.x + origin.offsetX, y: p.y + origin.offsetY };
    },
    [layout, origin],
  );

  return (
    <div
      ref={containerRef}
      className="relative h-[380px] overflow-hidden rounded-2xl border border-border bg-[#0b1020] select-none sm:h-[540px]"
      style={{ touchAction: "none" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onNodeSelect(null);
          onRelationshipSelect(null);
        }
      }}
      role="application"
      aria-label="Interactive project ecosystem graph. Use the relationship list below for a text equivalent."
    >
      {/* World layer */}
      <div
        className="absolute left-0 top-0"
        style={{
          width: layout.width,
          height: layout.height,
          transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.k})`,
          transformOrigin: "0 0",
        }}
      >
        <svg
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className="absolute inset-0"
          aria-hidden="true"
        >
          <defs>
            <marker
              id="eco-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#64748b" />
            </marker>
          </defs>
          {relationships.map((rel) => {
            const a = pointFor(rel.sourceSlug);
            const b = pointFor(rel.targetSlug);
            if (!a || !b) return null;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.max(Math.hypot(dx, dy), 1);
            const trim = NODE_W / 2 + 8;
            const x1 = a.x + (dx / dist) * trim;
            const y1 = a.y + (dy / dist) * trim;
            const x2 = b.x - (dx / dist) * trim;
            const y2 = b.y - (dy / dist) * trim;
            const dimmed = hasHighlight && edgeDimmed(rel);
            const active =
              selectedRelationshipId === rel.id ||
              (!selectedRelationshipId &&
                selectedSlug !== null &&
                (rel.sourceSlug === selectedSlug ||
                  rel.targetSlug === selectedSlug));
            const color = relationshipColor(rel.type);
            return (
              <g key={rel.id} opacity={dimmed ? 0.12 : active ? 0.95 : 0.55}>
                <title>{rel.explanation}</title>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={color}
                  strokeWidth={
                    selectedRelationshipId === rel.id
                      ? edgeStrokeWidth(rel.strength) + 1
                      : edgeStrokeWidth(rel.strength)
                  }
                  strokeLinecap="round"
                  style={{ cursor: "pointer" }}
                  onClick={(event) => {
                    event.stopPropagation();
                    onRelationshipSelect(
                      selectedRelationshipId === rel.id ? null : rel.id,
                    );
                  }}
                />
              </g>
            );
          })}
        </svg>

        {/* Nodes */}
        {nodes.map((node) => {
          const point = pointFor(node.slug);
          if (!point) return null;
          const isSelected = selectedSlug === node.slug;
          const dimmed = hasHighlight && nodeDimmed(node.slug);
          return (
            <button
              key={node.slug}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onNodeSelect(isSelected ? null : node.slug);
                onRelationshipSelect(null);
              }}
              className={`absolute flex items-center gap-2 rounded-xl border bg-surface/95 px-3 py-2 text-left shadow-lg backdrop-blur transition-opacity ${
                isSelected
                  ? "border-accent ring-2 ring-accent/50"
                  : "border-border hover:border-accent/60"
              } ${dimmed ? "opacity-30" : "opacity-100"}`}
              style={{
                left: point.x - NODE_W / 2,
                top: point.y - NODE_H / 2,
                width: NODE_W,
                minHeight: NODE_H,
                outline: "none",
              }}
              aria-label={`${node.title} — ${node.category} project with ${node.degree} relationship${node.degree === 1 ? "" : "s"}. Activate to view details.`}
              aria-pressed={isSelected}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: node.accentColor || "#2dd4bf" }}
              />
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-foreground">
                  {node.title}
                </span>
                <span className="block truncate font-mono text-[10px] text-muted">
                  {node.technologies.length} tech
                  {node.degree > 0 ? ` · ${node.degree} links` : ""}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Controls */}
      <div className="absolute right-3 top-3 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => zoomBy(1.2)}
          aria-label="Zoom in"
          className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-background/90 text-foreground backdrop-blur transition-colors hover:border-accent hover:text-accent"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1 / 1.2)}
          aria-label="Zoom out"
          className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-background/90 text-foreground backdrop-blur transition-colors hover:border-accent hover:text-accent"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={resetView}
          aria-label="Fit graph to view"
          className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-background/90 text-foreground backdrop-blur transition-colors hover:border-accent hover:text-accent"
        >
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={fitView}
          aria-label="Reset zoom"
          className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-background/90 text-foreground backdrop-blur transition-colors hover:border-accent hover:text-accent"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {nodeBySlug.size === 0 ? (
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <p className="text-sm text-muted">
            No projects match the current filters.
          </p>
        </div>
      ) : null}
    </div>
  );
}
