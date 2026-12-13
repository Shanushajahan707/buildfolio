import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectTour } from "@/lib/tours-api";
import { tourJsonLd, tourMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { TourPlayer } from "@/components/tours/TourPlayer";
import { ContinueExploring } from "@/components/discovery/ContinueExploring";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; tourSlug: string }>;
}): Promise<Metadata> {
  const { slug, tourSlug } = await params;
  const tour = await getProjectTour(slug, tourSlug);
  if (!tour || tour.stepCount === 0) {
    return { title: "Tour not found" };
  }
  return tourMetadata(tour);
}

async function TourPage({
  params,
}: {
  params: Promise<{ slug: string; tourSlug: string }>;
}) {
  const { slug, tourSlug } = await params;
  const tour = await getProjectTour(slug, tourSlug);
  if (!tour || tour.steps.length === 0) {
    notFound();
  }

  const projectHref = `/projects/${tour.projectSlug}`;

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <JsonLd
        data={{ "@context": "https://schema.org", "@graph": tourJsonLd(tour) }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li>
            <Link href={projectHref} className="transition-colors hover:text-foreground">
              {tour.projectTitle}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`${projectHref}#guided-tours-heading`} className="transition-colors hover:text-foreground">
              Guided tours
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            {tour.title}
          </li>
        </ol>
      </nav>

      <header className="mt-8 max-w-3xl">
        {tour.subtitle ? (
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
            {tour.subtitle}
          </p>
        ) : null}
        <h1 className="mt-3 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl">
          {tour.title}
        </h1>
        {tour.description ? (
          <p className="mt-4 text-lg leading-8 text-muted">{tour.description}</p>
        ) : null}
        {tour.visibility === "unlisted" ? (
          <p className="mt-4 inline-flex rounded-full border border-border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
            Unlisted — shared by direct link only
          </p>
        ) : null}
      </header>

      <div className="mt-10">
        <TourPlayer projectSlug={tour.projectSlug} tour={tour} />
      </div>

      <ContinueExploring
        projectSlug={tour.projectSlug}
        section="tour-related"
      />
    </div>
  );
}

export default function ProjectTourPage({
  params,
}: {
  params: Promise<{ slug: string; tourSlug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8" aria-hidden="true">
          <p className="sr-only" role="status">
            Loading tour…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 h-12 w-2/3 animate-pulse rounded-2xl bg-raised" />
          <div className="mt-6 h-5 w-1/2 animate-pulse rounded bg-raised" />
        </div>
      }
    >
      <TourPage params={params} />
    </Suspense>
  );
}
