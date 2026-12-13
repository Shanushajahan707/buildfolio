"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DiscoveryFacets } from "@/types/project";
import type {
  EcosystemGraph,
  EcosystemNode,
  EcosystemProjectDetail,
  EcosystemRelationship,
} from "@/types/ecosystem";
import {
  ecosystemStateToApiQuery,
  ecosystemStateToQueryString,
  hasActiveEcosystemFilters,
  parseEcosystemState,
  type EcosystemState,
} from "@/lib/ecosystem-state";
import {
  fetchEcosystemGraph,
  fetchEcosystemProject,
} from "@/lib/ecosystem-api-client";
import { trackEvent } from "@/lib/analytics";
import { EcosystemFilters } from "./EcosystemFilters";
import { EcosystemLegend } from "./EcosystemLegend";
import { ProjectGraph } from "./ProjectGraph";
import { ProjectRelationshipPanel } from "./ProjectRelationshipPanel";
import { TechnologyExplorer } from "./TechnologyExplorer";

interface ExplorerData {
  apiQuery: string;
  graph: EcosystemGraph;
}

export function EcosystemExplorer({
  initialGraph,
  facets,
}: {
  initialGraph: EcosystemGraph | null;
  facets: DiscoveryFacets | null;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlState = useMemo(
    () => parseEcosystemState(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );
  const apiQuery = useMemo(
    () => ecosystemStateToApiQuery(urlState),
    [urlState],
  );

  const [data, setData] = useState<ExplorerData | null>(() =>
    initialGraph ? { apiQuery, graph: initialGraph } : null,
  );
  const [failedQuery, setFailedQuery] = useState<string | null>(null);
  const [selectedRelationshipId, setSelectedRelationshipId] = useState<
    string | null
  >(null);
  const [detailState, setDetailState] = useState<{
    slug: string;
    data: EcosystemProjectDetail | null;
  } | null>(null);
  const viewedRef = useRef(false);

  const graph = data?.graph ?? null;
  const graphMatchesQuery = data?.apiQuery === apiQuery;
  const effectiveGraph = graphMatchesQuery ? graph : null;
  const loading = !graphMatchesQuery;
  const loadError = failedQuery !== null && failedQuery === apiQuery;

  // Track the page view once.
  useEffect(() => {
    if (viewedRef.current) return;
    viewedRef.current = true;
    trackEvent({
      eventType: "ecosystem_viewed",
      pagePath: pathname,
    });
  }, [pathname]);

  // Fetch whenever the API query diverges from the loaded data. Loading and
  // error states are derived — setState only happens inside the async
  // callback once the request settles.
  useEffect(() => {
    if (data?.apiQuery === apiQuery) {
      return;
    }
    let cancelled = false;
    void fetchEcosystemGraph(apiQuery).then((result) => {
      if (cancelled) return;
      if (result) {
        setData({ apiQuery, graph: result });
        setFailedQuery(null);
      } else {
        setFailedQuery(apiQuery);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [apiQuery, data?.apiQuery]);

  const nodeBySlug = useMemo(
    () => new Map((effectiveGraph?.nodes ?? []).map((n) => [n.slug, n])),
    [effectiveGraph],
  );
  const selectedSlug = urlState.project || null;
  const selectedNode: EcosystemNode | null = selectedSlug
    ? (nodeBySlug.get(selectedSlug) ?? null)
    : null;
  const selectedRelationship: EcosystemRelationship | null =
    selectedRelationshipId !== null
      ? ((effectiveGraph?.relationships ?? []).find(
          (rel) => rel.id === selectedRelationshipId,
        ) ?? null)
      : null;

  // When the selected project is not part of the current graph (e.g. a shared
  // link with filters applied), fall back to the per-project endpoint.
  useEffect(() => {
    if (!selectedSlug || selectedNode || !effectiveGraph) {
      return;
    }
    let cancelled = false;
    void fetchEcosystemProject(selectedSlug).then((result) => {
      if (!cancelled) {
        setDetailState({ slug: selectedSlug, data: result });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedSlug, selectedNode, effectiveGraph]);

  const detail =
    detailState && detailState.slug === selectedSlug ? detailState.data : null;

  const navigate = useCallback(
    (patch: Partial<EcosystemState>, mode: "push" | "replace") => {
      const next: EcosystemState = { ...urlState, ...patch };
      const query = ecosystemStateToQueryString(next);
      const url = `${pathname}${query}`;
      if (mode === "push") {
        window.history.pushState(null, "", url);
      } else {
        window.history.replaceState(null, "", url);
      }
    },
    [pathname, urlState],
  );

  const handleFiltersChange = useCallback(
    (patch: Partial<EcosystemState>) => {
      const changedKey = (
        Object.keys(patch) as (keyof EcosystemState)[]
      ).find((key) => patch[key] !== urlState[key]);
      navigate({ ...patch, project: "" }, "push");
      setSelectedRelationshipId(null);
      if (changedKey && changedKey !== "project") {
        const value = patch[changedKey];
        trackEvent({
          eventType: "ecosystem_filter_changed",
          pagePath: pathname,
          metadata: {
            filter: changedKey,
            value: typeof value === "string" ? value : String(value ?? ""),
            sourceComponent: "ecosystem",
          },
        });
      }
    },
    [navigate, pathname, urlState],
  );

  const handleNodeSelect = useCallback(
    (slug: string | null) => {
      navigate({ project: slug ?? "" }, "replace");
      setSelectedRelationshipId(null);
      if (slug) {
        const node = nodeBySlug.get(slug);
        trackEvent({
          eventType: "ecosystem_node_selected",
          projectSlug: slug,
          pagePath: pathname,
          metadata: {
            count: node?.degree ?? 0,
            sourceComponent: "ecosystem-graph",
          },
        });
      }
    },
    [navigate, nodeBySlug, pathname],
  );

  const handleRelationshipSelect = useCallback(
    (id: string | null) => {
      setSelectedRelationshipId(id);
      if (!id) return;
      const rel = (effectiveGraph?.relationships ?? []).find(
        (entry) => entry.id === id,
      );
      if (rel) {
        trackEvent({
          eventType: "ecosystem_relationship_selected",
          pagePath: pathname,
          metadata: {
            relationshipType: rel.type,
            sourceSlug: rel.sourceSlug,
            targetSlug: rel.targetSlug,
            sourceComponent: "ecosystem-graph",
          },
        });
      }
    },
    [effectiveGraph, pathname],
  );

  const handleTechnologySelect = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      navigate({ technology: trimmed, project: "" }, "push");
      trackEvent({
        eventType: "ecosystem_technology_selected",
        pagePath: pathname,
        metadata: { technology: trimmed, sourceComponent: "ecosystem" },
      });
    },
    [navigate, pathname],
  );

  const handleClearFilters = useCallback(() => {
    navigate(
      {
        category: "",
        technology: "",
        approach: "",
        complexity: "",
        relationship: "",
        project: "",
      },
      "push",
    );
    setSelectedRelationshipId(null);
  }, [navigate]);

  const incidentRelationships = useMemo(() => {
    if (!effectiveGraph || !selectedSlug) return [];
    return effectiveGraph.relationships.filter(
      (rel) => rel.sourceSlug === selectedSlug || rel.targetSlug === selectedSlug,
    );
  }, [effectiveGraph, selectedSlug]);

  const filtered = hasActiveEcosystemFilters(urlState);

  return (
    <div className="space-y-8">
      <EcosystemFilters
        facets={facets}
        state={urlState}
        onChange={handleFiltersChange}
        onClear={handleClearFilters}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {loading && !effectiveGraph ? (
            <div
              className="grid h-[380px] place-items-center rounded-2xl border border-border bg-[#0b1020] sm:h-[540px]"
              role="status"
            >
              <p className="text-sm text-muted">Loading ecosystem…</p>
            </div>
          ) : loadError && !effectiveGraph ? (
            <div
              className="grid h-[380px] place-items-center rounded-2xl border border-border bg-[#0b1020] p-6 text-center sm:h-[540px]"
              role="alert"
            >
              <div>
                <p className="text-sm font-medium text-foreground">
                  Could not load the ecosystem graph.
                </p>
                <p className="mt-1 text-xs text-muted">
                  Check your connection and try again.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFailedQuery(null);
                    void fetchEcosystemGraph(apiQuery).then((result) => {
                      if (result) {
                        setData({ apiQuery, graph: result });
                      } else {
                        setFailedQuery(apiQuery);
                      }
                    });
                  }}
                  className="mt-4 rounded-full border border-border px-4 py-2 text-xs text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : effectiveGraph ? (
            <>
              <ProjectGraph
                nodes={effectiveGraph.nodes}
                relationships={effectiveGraph.relationships}
                selectedSlug={selectedSlug}
                selectedRelationshipId={selectedRelationshipId}
                onNodeSelect={handleNodeSelect}
                onRelationshipSelect={handleRelationshipSelect}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <EcosystemLegend />
                <p className="font-mono text-[11px] text-muted">
                  {effectiveGraph.meta.nodeCount} project
                  {effectiveGraph.meta.nodeCount === 1 ? "" : "s"} ·{" "}
                  {effectiveGraph.meta.relationshipCount} relationship
                  {effectiveGraph.meta.relationshipCount === 1 ? "" : "s"}
                  {effectiveGraph.meta.truncated
                    ? ` · showing first ${effectiveGraph.meta.maxNodes} of ${effectiveGraph.meta.totalProjects}`
                    : ""}
                </p>
              </div>
              {effectiveGraph.meta.truncated ? (
                <p className="rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm text-muted">
                  The ecosystem is large — refine the filters above to explore a
                  smaller, more focused graph.
                </p>
              ) : null}
              <details className="rounded-2xl border border-border bg-surface/40">
                <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-foreground">
                  Browse all relationships as a list
                </summary>
                <ul className="max-h-80 space-y-2 overflow-y-auto px-4 pb-4">
                  {effectiveGraph.relationships.map((rel) => {
                    const source = nodeBySlug.get(rel.sourceSlug);
                    const target = nodeBySlug.get(rel.targetSlug);
                    return (
                      <li key={rel.id}>
                        <button
                          type="button"
                          onClick={() =>
                            handleRelationshipSelect(
                              selectedRelationshipId === rel.id ? null : rel.id,
                            )
                          }
                          className="w-full rounded-xl border border-border bg-background/60 px-3 py-2 text-left text-sm transition-colors hover:border-accent/60"
                        >
                          <span className="font-medium text-foreground">
                            {source?.title ?? rel.sourceSlug} ↔{" "}
                            {target?.title ?? rel.targetSlug}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {rel.explanation}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  {effectiveGraph.relationships.length === 0 ? (
                    <li className="py-2 text-sm text-muted">
                      No relationships match the current filters.
                    </li>
                  ) : null}
                </ul>
              </details>
            </>
          ) : null}
        </div>

        <aside className="space-y-4">
          <ProjectRelationshipPanel
            node={selectedNode}
            relationships={incidentRelationships}
            nodeBySlug={nodeBySlug}
            selectedRelationship={selectedRelationship}
            detail={detail}
            onClear={() => {
              handleNodeSelect(null);
              setSelectedRelationshipId(null);
            }}
            onSelectRelationship={handleRelationshipSelect}
            onTechnologySelect={handleTechnologySelect}
          />
          <div className="rounded-2xl border border-border bg-surface/60 p-5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
              Technologies
            </h3>
            <div className="mt-3">
              <TechnologyExplorer
                facets={facets}
                activeTechnology={urlState.technology}
                onSelect={(name) =>
                  handleTechnologySelect(name)
                }
              />
            </div>
          </div>
        </aside>
      </div>

      {filtered && effectiveGraph && effectiveGraph.meta.nodeCount === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/40 p-8 text-center">
          <p className="text-sm font-medium text-foreground">
            No projects match these filters
          </p>
          <p className="mt-1 text-sm text-muted">
            Try removing a filter or two — the ecosystem is still growing.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-4 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Clear all filters
          </button>
        </div>
      ) : null}
    </div>
  );
}
