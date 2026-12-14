"use client";

import Link from "next/link";
import {
  trackRecommendationClick,
  useRecommendationImpression,
} from "@/lib/analytics/recommendations";
import {
  formatTourDuration,
  TOUR_DIFFICULTY_LABELS,
} from "@/components/tours/TourCards";
import type { RecommendedLearningPath } from "@/types/discovery";
import { ReasonChips } from "./ReasonChips";

export function RecommendedPathCard({
  path,
  position,
  recommendationType = "personalized",
  section = "learning-paths",
  sourceResourceType,
  sourceResourceSlug,
}: {
  path: RecommendedLearningPath;
  position: number;
  recommendationType?: "personalized" | "general" | "related" | "continue";
  section?: string;
  sourceResourceType?: string;
  sourceResourceSlug?: string;
}) {
  const impressionRef = useRecommendationImpression(
    "learning-path",
    path.slug,
    {
      recommendationType,
      section,
      position,
      reasonCode: path.reasons[0]?.code,
      sourceResourceType,
      sourceResourceSlug,
    },
  );
  const duration = formatTourDuration(path.estimatedDurationMinutes);

  return (
    <article
      ref={impressionRef}
      className="group rounded-2xl border border-border bg-surface/80 p-5 transition-colors hover:border-accent/40"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
            <span>{String(position).padStart(2, "0")}</span>
            <span>{TOUR_DIFFICULTY_LABELS[path.difficulty]}</span>
            {duration ? <span>· {duration}</span> : null}
            {path.category ? <span>· {path.category}</span> : null}
          </div>
          <h3 className="mt-2 text-lg font-semibold tracking-tight text-foreground">
            <Link
              href={path.href}
              onClick={() =>
                trackRecommendationClick("learning-path", path.slug, {
                  recommendationType,
                  section,
                  position,
                  reasonCode: path.reasons[0]?.code,
                  sourceResourceType,
                  sourceResourceSlug,
                })
              }
              className="transition-colors hover:text-accent"
            >
              {path.title}
            </Link>
          </h3>
          {path.subtitle ?? path.description ? (
            <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-muted">
              {path.subtitle ?? path.description}
            </p>
          ) : null}
        </div>
        {path.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={path.coverImage.url}
            alt={path.coverImage.alt}
            loading="lazy"
            decoding="async"
            className="hidden h-16 w-24 shrink-0 rounded-xl border border-border object-cover sm:block"
          />
        ) : null}
      </div>
      <div className="mt-3">
        <ReasonChips reasons={path.reasons} />
      </div>
      {path.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {path.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}
    </article>
  );
}
