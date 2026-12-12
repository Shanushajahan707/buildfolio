"use client";

import Link from "next/link";
import {
  trackRecommendationClick,
  useRecommendationImpression,
  type RecommendationResourceType,
} from "@/lib/analytics/recommendations";
import type { RecommendedResource } from "@/types/discovery";
import { ReasonChips } from "./ReasonChips";

const RESOURCE_LABELS: Record<RecommendedResource["type"], string> = {
  "guided-tour": "Guided tour",
  playground: "Playground",
  documentation: "Documentation",
  architecture: "Architecture",
};

function resourceType(resource: RecommendedResource): RecommendationResourceType {
  if (resource.type === "guided-tour") return "guided-tour";
  if (resource.type === "playground") return "playground";
  if (resource.type === "documentation") return "documentation";
  return "architecture";
}

export function RecommendedResourceCard({
  resource,
  position,
  recommendationType = "personalized",
  section = "resources",
}: {
  resource: RecommendedResource;
  position: number;
  recommendationType?: "personalized" | "general" | "related" | "continue";
  section?: string;
}) {
  const type = resourceType(resource);
  const key = resource.slug ?? resource.href;
  const impressionRef = useRecommendationImpression<HTMLLIElement>(type, key, {
    recommendationType,
    section,
    position,
    reasonCode: resource.reasons[0]?.code,
  });

  return (
    <li
      ref={impressionRef}
      className="flex items-start justify-between gap-4 rounded-xl border border-border/70 bg-surface/60 px-4 py-3 transition-colors hover:border-accent/40"
    >
      <div className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
          {RESOURCE_LABELS[resource.type]} · {resource.projectTitle}
        </p>
        <Link
          href={resource.href}
          onClick={() =>
            trackRecommendationClick(type, key, {
              recommendationType,
              section,
              position,
              reasonCode: resource.reasons[0]?.code,
            })
          }
          className="mt-1 block truncate text-sm font-medium text-foreground transition-colors hover:text-accent"
        >
          {resource.title}
        </Link>
        <div className="mt-1.5">
          <ReasonChips reasons={resource.reasons} max={1} />
        </div>
      </div>
      <Link
        href={resource.href}
        aria-label={`Open ${resource.title}`}
        className="shrink-0 text-muted transition-colors hover:text-accent"
      >
        →
      </Link>
    </li>
  );
}
