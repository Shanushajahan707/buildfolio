import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLearningPath } from "@/lib/learning-paths-api";
import { learningPathJsonLd, learningPathMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  formatTourDuration,
  TOUR_AUDIENCE_LABELS,
  TOUR_DIFFICULTY_LABELS,
} from "@/components/tours/TourCards";
import type { PublicLearningPathDetail } from "@/types/learning-path";
import { LearningPathRelatedSection } from "@/components/discovery/LearningPathRelatedSection";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const path = await getLearningPath(slug);
  if (!path || path.itemCount === 0) {
    return { title: "Learning path not found" };
  }
  return learningPathMetadata(path);
}

const ITEM_TYPE_LABELS: Record<string, string> = {
  project: "Project",
  "project-story": "Story",
  documentation: "Documentation",
  architecture: "Architecture",
  "guided-tour": "Guided tour",
  playground: "Playground",
  "external-link": "External link",
  "custom-content": "Reading",
  "knowledge-check": "Knowledge check",
  "practical-exercise": "Exercise",
};

function audienceLabel(path: PublicLearningPathDetail): string {
  if (path.audience === "custom" && path.audienceLabel) {
    return path.audienceLabel;
  }
  return TOUR_AUDIENCE_LABELS[path.audience];
}

async function LearningPathPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const path = await getLearningPath(slug);
  if (!path || path.itemCount === 0) {
    notFound();
  }

  const duration = formatTourDuration(path.estimatedDurationMinutes);
  const learnHref = `/learning-paths/${path.slug}/learn`;

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-32 sm:px-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": learningPathJsonLd(path),
        }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li>
            <Link href="/" className="transition-colors hover:text-foreground">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/learning-paths"
              className="transition-colors hover:text-foreground"
            >
              Learning paths
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            {path.title}
          </li>
        </ol>
      </nav>

      <header className="mt-8">
        {path.subtitle ? (
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
            {path.subtitle}
          </p>
        ) : null}
        <h1 className="mt-3 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl">
          {path.title}
        </h1>
        {path.description ? (
          <p className="mt-4 max-w-3xl text-lg leading-8 text-muted">
            {path.description}
          </p>
        ) : null}
        {path.visibility === "unlisted" ? (
          <p className="mt-4 inline-flex rounded-full border border-border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
            Unlisted — shared by direct link only
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          <span>{TOUR_DIFFICULTY_LABELS[path.difficulty]}</span>
          <span aria-hidden="true">·</span>
          <span>{audienceLabel(path)}</span>
          {duration ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{duration}</span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span>
            {path.sectionCount} sections · {path.itemCount} items
          </span>
          {path.category ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{path.category}</span>
            </>
          ) : null}
        </div>
        {path.tags.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tags">
            {path.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-border px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted"
              >
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-10">
          {path.objectives.length > 0 ? (
            <section aria-labelledby="lp-objectives">
              <h2
                id="lp-objectives"
                className="font-mono text-xs uppercase tracking-[0.2em] text-muted"
              >
                What you will learn
              </h2>
              <ul className="mt-4 space-y-2">
                {path.objectives.map((objective, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-sm leading-6 text-foreground/90"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                    />
                    {objective}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {path.prerequisites.length > 0 ? (
            <section aria-labelledby="lp-prerequisites">
              <h2
                id="lp-prerequisites"
                className="font-mono text-xs uppercase tracking-[0.2em] text-muted"
              >
                Prerequisites
              </h2>
              <ul className="mt-4 space-y-2">
                {path.prerequisites.map((item, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-sm leading-6 text-foreground/90"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-border"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="lp-curriculum">
            <h2
              id="lp-curriculum"
              className="font-mono text-xs uppercase tracking-[0.2em] text-muted"
            >
              Curriculum
            </h2>
            <ol className="mt-4 space-y-6">
              {path.sections.map((section, sectionIndex) => (
                <li key={section.id}>
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-muted">
                      {String(sectionIndex + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="text-lg font-medium text-foreground">
                        {section.title}
                      </h3>
                      {section.description ? (
                        <p className="mt-1 text-sm leading-6 text-muted">
                          {section.description}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <ul className="mt-3 space-y-2 pl-9">
                    {section.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start gap-3 rounded-xl border border-border/60 bg-surface/40 px-4 py-3"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 rounded-full border border-border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted"
                        >
                          {ITEM_TYPE_LABELS[item.type] ?? item.type}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {item.title}
                            {!item.required ? (
                              <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-muted">
                                Optional
                              </span>
                            ) : null}
                          </p>
                          {item.description ? (
                            <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted">
                              {item.description}
                            </p>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-surface/70 p-6">
            <h2 className="font-display text-xl text-foreground">
              Start learning
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Work through {path.itemCount} items across {path.sectionCount}{" "}
              sections at your own pace. Your progress is saved in this browser.
            </p>
            <Link
              href={learnHref}
              className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-accent px-5 py-3 text-sm font-medium text-background transition-opacity hover:opacity-90"
            >
              Begin the path →
            </Link>
            {path.outcomes.length > 0 ? (
              <div className="mt-6 border-t border-border pt-5">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                  Outcomes
                </h3>
                <ul className="mt-3 space-y-2">
                  {path.outcomes.map((outcome, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-sm leading-6 text-foreground/90"
                    >
                      <span aria-hidden="true" className="text-accent">
                        ✓
                      </span>
                      {outcome}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </aside>
      </div>

      <LearningPathRelatedSection slug={path.slug} />
    </div>
  );
}

export default function LearningPathDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-5 pb-24 pt-32 sm:px-8" aria-hidden="true">
          <p className="sr-only" role="status">
            Loading learning path…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 h-12 w-2/3 animate-pulse rounded-2xl bg-raised" />
        </div>
      }
    >
      <LearningPathPage params={params} />
    </Suspense>
  );
}
