import { Hero } from "@/components/public/Hero";
import { ProjectExplorer } from "@/components/public/ProjectExplorer";
import { SectionHeading } from "@/components/public/SectionHeading";
import { ProjectListItem } from "@/components/projects/ProjectListItem";
import { getFeaturedProjects, getPublicProjectsPage } from "@/lib/projects";

export default async function Home() {
  const [featuredProjects, firstPage] = await Promise.all([
    getFeaturedProjects(4),
    getPublicProjectsPage(),
  ]);

  return (
    <>
      <Hero />

      <section id="projects" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <SectionHeading
          eyebrow="Featured projects"
          title="Selected work"
          description="A short list of projects chosen for their product complexity, real usage, or interesting technical constraints."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {featuredProjects.map((project, index) => (
            <ProjectListItem
              key={project.id}
              project={project}
              index={index + 1}
              featured
            />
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
            <ProjectExplorer projects={firstPage.items} nextCursor={firstPage.nextCursor} />
          </div>
        </div>
      </section>

      <section id="closing" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div
          data-reveal
          className="rounded-3xl border border-border bg-raised p-8 sm:p-12"
        >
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
        </div>
      </section>
    </>
  );
}
