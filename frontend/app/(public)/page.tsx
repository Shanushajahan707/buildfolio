import { Suspense } from "react";
import { ProjectExplorer } from "@/components/public/ProjectExplorer";
import { SectionHeading } from "@/components/public/SectionHeading";
import { Reveal } from "@/components/animations/Reveal";
import { WorldExperience } from "@/components/world/WorldExperience";
import { ProjectListItem } from "@/components/projects/ProjectListItem";
import { TrackProjectClick } from "@/components/analytics/TrackProjectClick";
import { getEcosystemGraph } from "@/lib/ecosystem-api";
import { getLearningPaths } from "@/lib/learning-paths-api";
import {
  getActiveTheme,
  getFeaturedProjects,
  getPublicProjectsPage,
} from "@/lib/projects";
import { getPublicTechnologies } from "@/lib/public-api";

function HomeProjectsFallback() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="h-4 w-32 animate-pulse rounded-full bg-surface" aria-hidden="true" />
        <div className="mt-4 h-10 w-2/3 animate-pulse rounded-2xl bg-surface" aria-hidden="true" />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <div className="h-64 animate-pulse rounded-3xl bg-surface" aria-hidden="true" />
          <div className="h-64 animate-pulse rounded-3xl bg-surface" aria-hidden="true" />
        </div>
      </section>
      <section className="border-y border-border bg-surface/40">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <div className="h-4 w-32 animate-pulse rounded-full bg-surface" aria-hidden="true" />
          <div className="mt-4 h-10 w-1/2 animate-pulse rounded-2xl bg-surface" aria-hidden="true" />
          <div className="mt-12 h-96 animate-pulse rounded-3xl bg-surface" aria-hidden="true" />
        </div>
      </section>
    </>
  );
}

async function WorldSection() {
  const [theme, firstPage, technologies, pathsResult, ecosystem] =
    await Promise.all([
      getActiveTheme(),
      getPublicProjectsPage(),
      getPublicTechnologies(),
      getLearningPaths({ limit: 12 }),
      getEcosystemGraph(""),
    ]);
  return (
    <WorldExperience
      theme={theme}
      projects={firstPage.items}
      technologies={technologies}
      learningPaths={pathsResult?.items ?? []}
      ecosystem={ecosystem}
    />
  );
}

export async function HomeProjects() {
  const [featuredProjects, projectsPage] = await Promise.all([
    getFeaturedProjects(4),
    getPublicProjectsPage(),
  ]);

  return (
    <>
      <section id="projects" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <SectionHeading
          eyebrow="Featured projects"
          title="Selected work"
          description="A short list of projects chosen for their product complexity, real usage, or interesting technical constraints."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {featuredProjects.map((project, index) => (
            <TrackProjectClick key={project.id} context="featured">
              <ProjectListItem
                project={project}
                index={index + 1}
                featured
              />
            </TrackProjectClick>
          ))}
        </div>
        <div className="mt-10">
          <a
            href="#discovery"
            className="inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-accent"
          >
            Browse the full archive
            <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>

      <section id="discovery" className="border-y border-border bg-surface/40">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <SectionHeading
            eyebrow="Discovery"
            title="Search the archive"
            description="Filter projects by topic, technology, category, and current state."
          />
          <div className="mt-12">
            <ProjectExplorer projects={projectsPage.items} nextCursor={projectsPage.nextCursor} />
          </div>
        </div>
      </section>

      <section id="closing" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal className="rounded-3xl border border-border bg-raised p-8 sm:p-12">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-primary">
            Still writing
          </p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl leading-tight text-foreground sm:text-5xl">
            The archive is alive, not finished.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted">
            Projects here range from production systems to experiments that taught
            something useful. New entries appear as they become publishable.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <a
              href="#projects"
              className="inline-flex w-fit items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5"
            >
              Back to featured work
            </a>
            <a
              href="#discovery"
              className="inline-flex w-fit items-center justify-center rounded-full border border-border px-6 py-3 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
            >
              Keep exploring
            </a>
          </div>
        </Reveal>
      </section>
    </>
  );
}

export default function Home() {
  return (
    <>
      <div className="sr-only">
        <h1>Project Universe — every project has a story.</h1>
        <p>
          An independent archive of software projects, experiments and
          real-world systems — explore the 3D development nexus or browse the
          archive below.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="flex h-[100svh] w-full items-center justify-center bg-background">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted">
              Initializing world…
            </p>
          </div>
        }
      >
        <WorldSection />
      </Suspense>
      <Suspense fallback={<HomeProjectsFallback />}>
        <HomeProjects />
      </Suspense>
    </>
  );
}
