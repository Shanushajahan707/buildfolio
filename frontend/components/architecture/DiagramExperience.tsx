"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { DiagramViewer, type DiagramHighlight } from "./DiagramViewer";
import { toViewerDiagram } from "./diagram-model";
import type { PublicArchitectureDiagram } from "@/types/architecture";

const STEP_INTERVAL_MS = 2600;

interface DiagramExperienceProps {
  diagram: PublicArchitectureDiagram;
  projectSlug: string;
}

export function DiagramExperience({ diagram, projectSlug }: DiagramExperienceProps) {
  const viewerDiagram = useMemo(() => toViewerDiagram(diagram), [diagram]);
  const flows = diagram.flows ?? [];
  const [flowId, setFlowId] = useState<string | null>(flows[0]?.id ?? null);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const startedRef = useRef<Set<string>>(new Set());
  const completedRef = useRef<Set<string>>(new Set());

  const flow = flows.find((entry) => entry.id === flowId) ?? null;
  const nodeById = useMemo(
    () => new Map(viewerDiagram.nodes.map((node) => [node.id, node])),
    [viewerDiagram.nodes],
  );

  const goToStep = useCallback(
    (index: number) => {
      if (!flow) return;
      const clamped = Math.max(0, Math.min(index, flow.steps.length - 1));
      setStepIndex(clamped);
      if (!startedRef.current.has(flow.id)) {
        startedRef.current.add(flow.id);
        trackEvent({
          eventType: "architecture_flow_started",
          projectSlug,
          pagePath: window.location.pathname,
          metadata: { diagram: diagram.id },
        });
      }
      if (clamped === flow.steps.length - 1 && !completedRef.current.has(flow.id)) {
        completedRef.current.add(flow.id);
        trackEvent({
          eventType: "architecture_flow_completed",
          projectSlug,
          pagePath: window.location.pathname,
          metadata: { diagram: diagram.id },
        });
      }
    },
    [flow, projectSlug, diagram.id],
  );

  const selectFlow = useCallback(
    (id: string) => {
      setFlowId(id);
      setStepIndex(0);
      setPlaying(false);
    },
    [],
  );

  // Auto-play advances until the last step, then stops.
  useEffect(() => {
    if (!playing || !flow) return;
    if (stepIndex >= flow.steps.length - 1) return;
    const timer = setTimeout(() => {
      const next = stepIndex + 1;
      goToStep(next);
      if (next >= flow.steps.length - 1) setPlaying(false);
    }, STEP_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [playing, stepIndex, flow, goToStep]);

  const highlight: DiagramHighlight | null = useMemo(() => {
    if (!flow) return null;
    const nodeIds = new Set<string>();
    const edgeIds = new Set<string>();
    for (let i = 0; i <= stepIndex && i < flow.steps.length; i += 1) {
      const step = flow.steps[i];
      if (!step) continue;
      nodeIds.add(step.nodeId);
      if (step.edgeId) edgeIds.add(step.edgeId);
    }
    const current = flow.steps[stepIndex];
    return {
      nodeIds,
      edgeIds,
      activeNodeId: current?.nodeId ?? null,
      activeEdgeId: current?.edgeId ?? null,
    };
  }, [flow, stepIndex]);

  const currentStep = flow?.steps[stepIndex] ?? null;

  return (
    <div className="space-y-4">
      {flows.length > 0 ? (
        <div className="rounded-2xl border border-border bg-surface/70 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-muted">
              Guided flow
              <select
                value={flowId ?? ""}
                onChange={(event) => selectFlow(event.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-accent"
              >
                {flows.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.title}
                  </option>
                ))}
              </select>
            </label>
            {flow ? (
              <div className="flex items-center gap-1.5" role="group" aria-label="Flow controls">
                <button
                  type="button"
                  onClick={() => goToStep(0)}
                  disabled={stepIndex === 0}
                  aria-label="Restart flow"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                >
                  <SkipBack size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(stepIndex - 1)}
                  disabled={stepIndex === 0}
                  aria-label="Previous step"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (stepIndex >= flow.steps.length - 1) {
                      goToStep(0);
                      setPlaying(true);
                    } else {
                      setPlaying((value) => !value);
                    }
                  }}
                  aria-label={playing ? "Pause flow" : "Play flow"}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-accent/50 bg-accent/10 text-accent transition-colors hover:bg-accent/20"
                >
                  {playing ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(stepIndex + 1)}
                  disabled={stepIndex >= flow.steps.length - 1}
                  aria-label="Next step"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                >
                  ›
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(flow.steps.length - 1)}
                  disabled={stepIndex >= flow.steps.length - 1}
                  aria-label="Jump to last step"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                >
                  <SkipForward size={14} />
                </button>
              </div>
            ) : null}
          </div>

          {flow ? (
            <div className="mt-3">
              <div className="flex items-center justify-between font-mono text-[11px] text-muted">
                <span>
                  Step {stepIndex + 1} of {flow.steps.length}
                </span>
                <span className="truncate pl-3">{flow.title}</span>
              </div>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={flow.steps.length}
                aria-valuenow={stepIndex + 1}
                aria-label="Flow progress"
              >
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{
                    width: `${((stepIndex + 1) / flow.steps.length) * 100}%`,
                  }}
                />
              </div>
              {currentStep ? (
                <div className="mt-3 rounded-xl border border-border/70 bg-background/60 p-3">
                  <p className="text-sm font-medium text-foreground">
                    {nodeById.get(currentStep.nodeId)?.label ?? currentStep.nodeId}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    {currentStep.explanation}
                  </p>
                </div>
              ) : null}
              {/* Full path overview */}
              <ol className="mt-3 flex flex-wrap gap-1.5">
                {flow.steps.map((step, index) => (
                  <li key={`${step.nodeId}-${index}`}>
                    <button
                      type="button"
                      onClick={() => goToStep(index)}
                      aria-label={`Go to step ${index + 1}: ${nodeById.get(step.nodeId)?.label ?? step.nodeId}`}
                      className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                        index === stepIndex
                          ? "border-accent bg-accent/10 text-accent"
                          : index < stepIndex
                            ? "border-accent/30 text-muted"
                            : "border-border text-muted hover:border-accent/50"
                      }`}
                    >
                      {index + 1}. {nodeById.get(step.nodeId)?.label ?? step.nodeId}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      ) : null}

      <DiagramViewer
        diagram={diagram}
        projectSlug={projectSlug}
        highlight={highlight}
      />
    </div>
  );
}
