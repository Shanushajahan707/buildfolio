import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectBySlug, getRelatedProjects } from "@/lib/projects";
import { projectCategoryLabel, projectStatusLabel } from "@/lib/project-display";
import { ProjectAnswers, ProjectSections } from "@/components/projects/ProjectSections";
import { ProjectCommunity } from "@/components/community/ProjectCommunity";
import { ProjectStoryView } from "@/components/projects/story/ProjectStory";
import { AnalyticsSectionView } from "@/components/analytics/AnalyticsSectionView";
import { TrackedExternalLink } from "@/components/analytics/TrackedExternalLink";
import { RelatedProjects } from "@/components/public/RelatedProjects";
import { ProjectKeepExploring } from "@/components/discovery/ProjectKeepExploring";
import { RecentProjectTracker } from "@/components/discovery/RecentProjectTracker";
import { AddToCompareButton } from "@/components/public/compare/AddToCompareButton";
import { ThemeStyle } from "@/components/public/ThemeStyle";
import { JsonLd } from "@/components/seo/JsonLd";
import { projectJsonLd, projectMetadata } from "@/lib/seo";
import { getProjectTours } from "@/lib/tours-api";
import {
  FeaturedTourCard,
  ToursSection,
} from "@/components/tours/TourCards";
import type { PublicTourSummary } from "@/types/tour";
import { getProjectPlaygrounds } from "@/lib/playgrounds-api";
import {
  FeaturedPlaygroundCard,
  PlaygroundsSection,
} from "@/components/playgrounds/PlaygroundCards";
import type { PublicPlaygroundSummary } from "@/types/playground";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    return { title: "Project not found" };
  }

  return projectMetadata(project);
}

async function ProjectDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const relatedProjects = (await getRelatedProjects(project.slug)) ?? [];
  const toursResponse = await getProjectTours(project.slug);
  const tours: PublicTourSummary[] = toursResponse?.tours ?? [];
  const featuredTour = tours.find((tour) => tour.featured) ?? null;
  const playgroundsResponse = await getProjectPlaygrounds(project.slug);
  const playgrounds: PublicPlaygroundSummary[] =
    playgroundsResponse?.playgrounds ?? [];
  const featuredPlayground =
    playgrounds.find((playground) => playground.featured) ?? null;
  const jsonLd = projectJsonLd(project);

  return (
    <article className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      {jsonLd.length > 0 ? <JsonLd data={{ "@context": "https://schema.org", "@graph": jsonLd }} /> : null}
      <ThemeStyle theme={project.theme} />
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-accent"
      >
        <span aria-hidden="true">←</span>
        Back to archive
      </Link>

      <header className="mt-10 max-w-4xl">
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.18em] text-muted">
          <span>{projectCategoryLabel(project.category)}</span>
          <span className="h-px w-8 bg-border" aria-hidden="true" />
          <span>{projectStatusLabel(project.status)}</span>
          <span className="h-px w-8 bg-border" aria-hidden="true" />
          <span>
            {project.publishedAt
              ? `Published ${project.publishedAt.slice(0, 10)}`
              : "Published"}
          </span>
        </div>

        <div
          className="mt-6 h-1 w-24"
          style={{ backgroundColor: project.accentColor }}
          aria-hidden="true"
        />

        <h1 className="mt-6 font-display text-5xl leading-[1.05] text-foreground sm:text-6xl">
          {project.title}
        </h1>
        <p className="mt-6 max-w-2xl text-xl leading-8 text-muted">
          {project.tagline}
        </p>
      </header>

      <section className="mt-16 grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-10">
          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
              Overview
            </h2>
            <p className="mt-4 max-w-3xl text-base leading-8 text-muted">
              {project.fullDescription}
            </p>
          </div>

          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
              Technology
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {project.technologies.map((technology) => (
                <span
                  key={technology.name}
                  className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted"
                >
                  {technology.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        <aside className="h-fit rounded-3xl border border-border bg-surface/70 p-6">
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Project state
          </h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div>
              <dt className="text-muted">Status</dt>
              <dd className="mt-1 text-foreground">{projectStatusLabel(project.status)}</dd>
            </div>
            <div>
              <dt className="text-muted">Category</dt>
              <dd className="mt-1 capitalize text-foreground">
                {projectCategoryLabel(project.category)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Published</dt>
              <dd className="mt-1 text-foreground">
                {project.publishedAt ? project.publishedAt.slice(0, 10) : "—"}
              </dd>
            </div>
          </dl>
        </aside>
      </section>

      {featuredTour ? (
        <FeaturedTourCard projectSlug={project.slug} tour={featuredTour} />
      ) : null}

      {featuredPlayground ? (
        <FeaturedPlaygroundCard
          projectSlug={project.slug}
          playground={featuredPlayground}
        />
      ) : null}

      <AnalyticsSectionView
        eventType="project_details_opened"
        projectSlug={project.slug}
        metadata={{ section: "details" }}
      >
        <ProjectSections sections={project.sections} />
      </AnalyticsSectionView>

      {project.story ? (
        <AnalyticsSectionView
          eventType="story_section_viewed"
          projectSlug={project.slug}
          metadata={{ section: "story" }}
        >
          <ProjectStoryView story={project.story} />
        </AnalyticsSectionView>
      ) : null}

      <ProjectAnswers answers={project.answers} />

      <ProjectCommunity slug={project.slug} />

      {project.architecture ? (
        <section className="mt-16">
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Architecture
          </h2>
          <Link
            href={`/projects/${project.slug}/architecture`}
            className="group mt-4 inline-flex items-center gap-3 rounded-2xl border border-border bg-surface/70 px-6 py-4 transition-colors hover:border-accent"
          >
            <span>
              <span className="block text-base font-medium text-foreground transition-colors group-hover:text-accent">
                {project.architecture.title ?? "System architecture"}
              </span>
              <span className="mt-1 block text-sm text-muted">
                Interactive diagrams, data flows, and system relationships.
              </span>
            </span>
            <span aria-hidden="true" className="text-muted transition-colors group-hover:text-accent">
              →
            </span>
          </Link>
        </section>
      ) : null}

      {project.documentation ? (
        <section className="mt-16">
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Documentation
          </h2>
          <Link
            href={`/projects/${project.slug}/docs`}
            className="group mt-4 inline-flex items-center gap-3 rounded-2xl border border-border bg-surface/70 px-6 py-4 transition-colors hover:border-accent"
          >
            <span>
              <span className="block text-base font-medium text-foreground transition-colors group-hover:text-accent">
                {project.documentation.title ?? "Project documentation"}
              </span>
              <span className="mt-1 block text-sm text-muted">
                Guides, references, and an interactive API explorer.
              </span>
            </span>
            <span aria-hidden="true" className="text-muted transition-colors group-hover:text-accent">
              →
            </span>
          </Link>
        </section>
      ) : null}

      {tours.length > 0 ? (
        <AnalyticsSectionView
          eventType="tour_list_viewed"
          projectSlug={project.slug}
          metadata={{ section: "tours", count: tours.length }}
        >
          <ToursSection
            projectSlug={project.slug}
            tours={tours}
            featuredTour={featuredTour ?? undefined}
          />
        </AnalyticsSectionView>
      ) : null}

      {playgrounds.length > 0 ? (
        <AnalyticsSectionView
          eventType="playground_list_viewed"
          projectSlug={project.slug}
          metadata={{ section: "playgrounds", count: playgrounds.length }}
        >
          <PlaygroundsSection
            projectSlug={project.slug}
            playgrounds={playgrounds}
            featuredPlayground={featuredPlayground ?? undefined}
          />
        </AnalyticsSectionView>
      ) : null}

      <RecentProjectTracker slug={project.slug} />
      <RelatedProjects items={relatedProjects} sourceSlug={project.slug} />
      <ProjectKeepExploring slug={project.slug} />

      <div className="mt-10">
        <AddToCompareButton slug={project.slug} />
      </div>

      {project.links.length > 0 ? (
        <section className="mt-16">
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Explore
          </h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {project.links.map((link) => (
              <TrackedExternalLink
                key={`${project.id}-${link.url}`}
                href={link.url}
                kind={link.kind}
                projectSlug={project.slug}
                className="inline-flex items-center justify-center rounded-full border border-border px-5 py-3 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
              >
                {link.label}
              </TrackedExternalLink>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}

export default function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8" aria-hidden="true">
          <p className="sr-only" role="status">
            Loading project…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 h-3 w-56 animate-pulse rounded bg-raised" />
          <div className="mt-6 h-16 w-3/4 animate-pulse rounded-2xl bg-raised" />
          <div className="mt-6 h-6 w-1/2 animate-pulse rounded-full bg-raised" />
          <div className="mt-16 grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
            <div className="space-y-4">
              <div className="h-4 w-24 animate-pulse rounded bg-raised" />
              <div className="h-4 w-full animate-pulse rounded bg-raised" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-raised" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-raised" />
            </div>
            <div className="h-48 animate-pulse rounded-3xl border border-border bg-surface/70" />
          </div>
        </div>
      }
    >
      <ProjectDetail params={params} />
    </Suspense>
  );
}
