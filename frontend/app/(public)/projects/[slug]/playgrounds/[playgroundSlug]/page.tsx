import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectPlayground } from "@/lib/playgrounds-api";
import { playgroundJsonLd, playgroundMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { PlaygroundPlayer } from "@/components/playgrounds/PlaygroundPlayer";
import { ContinueExploring } from "@/components/discovery/ContinueExploring";
import {
  formatTourDuration,
  TOUR_AUDIENCE_LABELS,
  TOUR_DIFFICULTY_LABELS,
} from "@/components/tours/TourCards";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; playgroundSlug: string }>;
}): Promise<Metadata> {
  const { slug, playgroundSlug } = await params;
  const playground = await getProjectPlayground(slug, playgroundSlug);
  if (!playground || playground.moduleCount === 0) {
    return { title: "Playground not found" };
  }
  return playgroundMetadata(playground);
}

async function PlaygroundPage({
  params,
}: {
  params: Promise<{ slug: string; playgroundSlug: string }>;
}) {
  const { slug, playgroundSlug } = await params;
  const playground = await getProjectPlayground(slug, playgroundSlug);
  if (!playground || playground.modules.length === 0) {
    notFound();
  }

  const projectHref = `/projects/${playground.projectSlug}`;
  const listHref = `${projectHref}/playgrounds`;
  const duration = formatTourDuration(playground.estimatedDurationMinutes);
  const audienceLabel =
    playground.audience === "custom" && playground.audienceLabel
      ? playground.audienceLabel
      : TOUR_AUDIENCE_LABELS[playground.audience];

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <JsonLd
        data={{ "@context": "https://schema.org", "@graph": playgroundJsonLd(playground) }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li>
            <Link
              href={projectHref}
              className="transition-colors hover:text-foreground"
            >
              {playground.projectTitle}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={listHref} className="transition-colors hover:text-foreground">
              Playgrounds
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            {playground.title}
          </li>
        </ol>
      </nav>

      <header className="mt-8 max-w-3xl">
        {playground.subtitle ? (
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
            {playground.subtitle}
          </p>
        ) : null}
        <h1 className="mt-3 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl">
          {playground.title}
        </h1>
        {playground.description ? (
          <p className="mt-4 text-lg leading-8 text-muted">
            {playground.description}
          </p>
        ) : null}
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          <span>{TOUR_DIFFICULTY_LABELS[playground.difficulty]}</span>
          <span aria-hidden="true">·</span>
          <span>{audienceLabel}</span>
          {duration ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{duration}</span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span>
            {playground.moduleCount}{" "}
            {playground.moduleCount === 1 ? "module" : "modules"}
          </span>
        </p>
        {playground.visibility === "unlisted" ? (
          <p className="mt-4 inline-flex rounded-full border border-border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
            Unlisted — shared by direct link only
          </p>
        ) : null}
      </header>

      {playground.coverImage ? (
        <figure className="mt-8 overflow-hidden rounded-2xl border border-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={playground.coverImage.url}
            alt={playground.coverImage.alt}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="h-52 w-full object-cover sm:h-72"
          />
          {playground.coverImage.caption ? (
            <figcaption className="border-t border-border bg-surface/60 px-4 py-2.5 text-xs text-muted">
              {playground.coverImage.caption}
            </figcaption>
          ) : null}
        </figure>
      ) : null}

      <div className="mt-10">
        <PlaygroundPlayer projectSlug={playground.projectSlug} playground={playground} />
      </div>

      <ContinueExploring
        projectSlug={playground.projectSlug}
        section="playground-related"
      />
    </div>
  );
}

export default function ProjectPlaygroundPage({
  params,
}: {
  params: Promise<{ slug: string; playgroundSlug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8" aria-hidden="true">
          <p className="sr-only" role="status">
            Loading playground…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 h-12 w-2/3 animate-pulse rounded-2xl bg-raised" />
          <div className="mt-6 h-5 w-1/2 animate-pulse rounded bg-raised" />
        </div>
      }
    >
      <PlaygroundPage params={params} />
    </Suspense>
  );
}
