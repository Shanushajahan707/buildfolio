import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectArchitectureIndex } from "@/lib/architecture-api";
import { architectureIndexMetadata } from "@/lib/seo";
import { AnalyticsSectionView } from "@/components/analytics/AnalyticsSectionView";
import {
  ARCHITECTURE_DIAGRAM_TYPE_OPTIONS,
  ARCHITECTURE_STYLE_OPTIONS,
} from "@/types/architecture";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const index = await getProjectArchitectureIndex(slug);
  if (!index) {
    return { title: "Architecture not found" };
  }
  return architectureIndexMetadata(index);
}

const TYPE_LABELS = new Map(
  ARCHITECTURE_DIAGRAM_TYPE_OPTIONS.map((option) => [option.value, option.label]),
);
const STYLE_LABELS = new Map(
  ARCHITECTURE_STYLE_OPTIONS.map((option) => [option.value, option.label]),
);

async function ArchitectureIndex({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const index = await getProjectArchitectureIndex(slug);
  if (!index) {
    notFound();
  }

  const { overview } = index;

  return (
    <article className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <Link
        href={`/projects/${index.projectSlug}`}
        className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-accent"
      >
        <span aria-hidden="true">←</span>
        {index.projectTitle}
      </Link>

      <header className="mt-8 max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
          Architecture
        </p>
        <h1 className="mt-3 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl">
          {overview.title ?? `${index.projectTitle} architecture`}
        </h1>
        {overview.summary ? (
          <p className="mt-4 text-lg leading-8 text-muted">{overview.summary}</p>
        ) : null}
        {overview.description ? (
          <p className="mt-4 text-base leading-8 text-muted whitespace-pre-line">
            {overview.description}
          </p>
        ) : null}
        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
          {overview.style ? (
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                Style
              </dt>
              <dd className="mt-1 text-foreground">
                {STYLE_LABELS.get(overview.style) ?? overview.style}
              </dd>
            </div>
          ) : null}
          {overview.complexity ? (
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                Complexity
              </dt>
              <dd className="mt-1 capitalize text-foreground">{overview.complexity}</dd>
            </div>
          ) : null}
          {overview.lastUpdated ? (
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                Last updated
              </dt>
              <dd className="mt-1 text-foreground">{overview.lastUpdated.slice(0, 10)}</dd>
            </div>
          ) : null}
        </dl>
      </header>

      <AnalyticsSectionView
        eventType="architecture_opened"
        projectSlug={index.projectSlug}
        metadata={{ context: "index" }}
      >
        <section className="mt-12" aria-label="Architecture diagrams">
          {index.diagrams.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted">
              No diagrams have been published yet.
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {index.diagrams.map((diagram) => (
                <li key={diagram.id}>
                  <Link
                    href={`/projects/${index.projectSlug}/architecture/${diagram.slug}`}
                    className="group flex h-full flex-col rounded-2xl border border-border bg-surface/60 p-5 transition-colors hover:border-accent"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
                        {TYPE_LABELS.get(diagram.type) ?? diagram.type}
                      </span>
                      {diagram.visibility === "unlisted" ? (
                        <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted">
                          unlisted
                        </span>
                      ) : null}
                    </div>
                    <span className="mt-2 text-lg font-medium text-foreground transition-colors group-hover:text-accent">
                      {diagram.title}
                    </span>
                    {diagram.description ? (
                      <span className="mt-2 line-clamp-3 text-sm leading-6 text-muted">
                        {diagram.description}
                      </span>
                    ) : null}
                    <span className="mt-4 font-mono text-[11px] text-muted">
                      {diagram.nodeCount} nodes · {diagram.edgeCount} connections
                      {diagram.flowCount > 0
                        ? ` · ${diagram.flowCount} guided ${diagram.flowCount === 1 ? "flow" : "flows"}`
                        : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </AnalyticsSectionView>
    </article>
  );
}

export default function ProjectArchitecturePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8" aria-hidden="true">
          <p className="sr-only" role="status">
            Loading architecture…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 h-12 w-2/3 animate-pulse rounded-2xl bg-raised" />
          <div className="mt-6 h-5 w-1/2 animate-pulse rounded bg-raised" />
        </div>
      }
    >
      <ArchitectureIndex params={params} />
    </Suspense>
  );
}
