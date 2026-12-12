"use client";

import Link from "next/link";
import type {
  LearningAssessmentResult,
  PublicLearningPathItem,
} from "@/types/learning-path";
import { TourStepContentBlocks } from "@/components/tours/StepContent";
import { KnowledgeCheck } from "./KnowledgeCheck";
import { ExercisePanel } from "./ExercisePanel";

function safeExternalUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function ResourceLinkCard({
  item,
  onOpen,
}: {
  item: PublicLearningPathItem;
  onOpen?: (() => void) | undefined;
}) {
  const resource = item.resource;
  if (resource.kind !== "link" || !resource.href) return null;
  const external = resource.external;
  const href = external ? safeExternalUrl(resource.href) : resource.href;
  if (!href) return null;
  const title = resource.resourceTitle ?? item.title;
  const subtitle = resource.projectTitle;
  const className =
    "group mt-6 flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface/60 px-5 py-4 transition-colors hover:border-accent";
  const inner = (
    <>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-foreground">
          {title}
        </span>
        {subtitle ? (
          <span className="mt-0.5 block truncate text-xs text-muted">
            {subtitle}
          </span>
        ) : null}
        {external ? (
          <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
            External resource ↗
          </span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        className="shrink-0 text-lg text-muted transition-colors group-hover:text-accent"
      >
        {external ? "↗" : "→"}
      </span>
    </>
  );
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onOpen}
        className={className}
      >
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} onClick={onOpen} className={className}>
      {inner}
    </Link>
  );
}

export function LearningItemContent({
  pathSlug,
  item,
  completed,
  onComplete,
  onAssessmentResult,
  onResourceOpen,
}: {
  pathSlug: string;
  item: PublicLearningPathItem;
  completed: boolean;
  onComplete: () => void;
  onAssessmentResult?: ((result: LearningAssessmentResult) => void) | undefined;
  onResourceOpen?: (() => void) | undefined;
}) {
  const resource = item.resource;

  return (
    <div>
      {item.description ? (
        <p className="text-base leading-7 text-muted">{item.description}</p>
      ) : null}

      {item.instructions ? (
        <div className="mt-5 rounded-2xl border border-border bg-surface/50 px-5 py-4">
          <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            Instructions
          </h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-foreground/90">
            {item.instructions}
          </p>
        </div>
      ) : null}

      {resource.kind === "custom-content" && resource.content ? (
        <div className="mt-6">
          <TourStepContentBlocks
            step={{ content: resource.content }}
            projectSlug={resource.projectSlug ?? ""}
          />
        </div>
      ) : null}

      {resource.kind === "knowledge-check" ? (
        <div className="mt-6">
          <KnowledgeCheck
            pathSlug={pathSlug}
            item={item}
            onResult={onAssessmentResult}
          />
        </div>
      ) : null}

      {resource.kind === "practical-exercise" ? (
        <div className="mt-6">
          <ExercisePanel
            pathSlug={pathSlug}
            item={item}
            completed={completed}
            onComplete={onComplete}
          />
        </div>
      ) : null}

      {resource.kind === "link" ? (
        <ResourceLinkCard item={item} onOpen={onResourceOpen} />
      ) : null}

      {item.completionCriteria.length > 0 ? (
        <div className="mt-6 rounded-2xl border border-border bg-surface/40 px-5 py-4">
          <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            Completion criteria
          </h3>
          <ul className="mt-2 space-y-1.5">
            {item.completionCriteria.map((criterion, index) => (
              <li
                key={index}
                className="flex items-start gap-2 text-sm leading-6 text-foreground/90"
              >
                <span aria-hidden="true" className="text-muted">
                  •
                </span>
                {criterion}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
