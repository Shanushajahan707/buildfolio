import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectArchitectureDiagram } from "@/lib/architecture-api";
import { architectureDiagramMetadata, architectureJsonLd } from "@/lib/seo";
import { DiagramExperience } from "@/components/architecture/DiagramExperience";
import { JsonLd } from "@/components/seo/JsonLd";
import { ARCHITECTURE_DIAGRAM_TYPE_OPTIONS } from "@/types/architecture";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; diagramSlug: string }>;
}): Promise<Metadata> {
  const { slug, diagramSlug } = await params;
  const page = await getProjectArchitectureDiagram(slug, diagramSlug);
  if (!page) {
    return { title: "Diagram not found" };
  }
  return architectureDiagramMetadata(page);
}

const TYPE_LABELS = new Map(
  ARCHITECTURE_DIAGRAM_TYPE_OPTIONS.map((option) => [option.value, option.label]),
);

async function ArchitectureDiagramPage({
  params,
}: {
  params: Promise<{ slug: string; diagramSlug: string }>;
}) {
  const { slug, diagramSlug } = await params;
  const page = await getProjectArchitectureDiagram(slug, diagramSlug);
  if (!page) {
    notFound();
  }

  const { diagram, overview } = page;
  const jsonLd = architectureJsonLd({
    kind: "diagram",
    projectSlug: page.projectSlug,
    projectTitle: page.projectTitle,
    diagramSlug: diagram.slug,
    diagramTitle: diagram.title,
    description: diagram.description,
    overviewTitle: overview.title,
  });

  return (
    <article className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": jsonLd }} />
      <nav className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Link
          href={`/projects/${page.projectSlug}`}
          className="transition-colors hover:text-accent"
        >
          {page.projectTitle}
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/projects/${page.projectSlug}/architecture`}
          className="transition-colors hover:text-accent"
        >
          Architecture
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">{diagram.title}</span>
      </nav>

      <header className="mt-8 max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
          {TYPE_LABELS.get(diagram.type) ?? diagram.type}
        </p>
        <h1 className="mt-3 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl">
          {diagram.title}
        </h1>
        {diagram.description ? (
          <p className="mt-4 text-lg leading-8 text-muted">{diagram.description}</p>
        ) : null}
        {diagram.type === "database-relationship" ? (
          <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/5 px-4 py-3 text-sm leading-6 text-amber-200/90">
            This diagram describes the documented database design. It may not
            reflect the live production database.
          </p>
        ) : null}
        {overview.title && overview.title !== diagram.title ? (
          <p className="mt-3 text-sm text-muted">
            Part of{" "}
            <Link
              href={`/projects/${page.projectSlug}/architecture`}
              className="text-accent transition-colors hover:underline"
            >
              {overview.title}
            </Link>
          </p>
        ) : null}
      </header>

      <div className="mt-8">
        <DiagramExperience diagram={diagram} projectSlug={page.projectSlug} />
      </div>

      {diagram.annotations.some((a) => !a.nodeId) ? (
        <section className="mt-8 max-w-3xl" aria-label="Diagram notes">
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Notes
          </h2>
          <ul className="mt-3 space-y-2">
            {diagram.annotations
              .filter((a) => !a.nodeId)
              .map((a) => (
                <li
                  key={a.id}
                  className="rounded-xl border border-dashed border-amber-400/30 bg-amber-400/5 px-4 py-3 text-sm leading-6 text-amber-100/90"
                >
                  {a.text}
                </li>
              ))}
          </ul>
        </section>
      ) : null}

      <nav
        className="mt-10 flex items-center justify-between gap-4 border-t border-border pt-6"
        aria-label="Diagram navigation"
      >
        {page.previous ? (
          <Link
            href={`/projects/${page.projectSlug}/architecture/${page.previous.slug}`}
            className="group text-sm text-muted transition-colors hover:text-accent"
          >
            <span aria-hidden="true">← </span>
            {page.previous.title}
          </Link>
        ) : (
          <span />
        )}
        {page.next ? (
          <Link
            href={`/projects/${page.projectSlug}/architecture/${page.next.slug}`}
            className="group text-right text-sm text-muted transition-colors hover:text-accent"
          >
            {page.next.title}
            <span aria-hidden="true"> →</span>
          </Link>
        ) : null}
      </nav>
    </article>
  );
}

export default function ProjectArchitectureDiagramRoute({
  params,
}: {
  params: Promise<{ slug: string; diagramSlug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8" aria-hidden="true">
          <p className="sr-only" role="status">
            Loading diagram…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 h-12 w-2/3 animate-pulse rounded-2xl bg-raised" />
          <div className="mt-6 h-96 animate-pulse rounded-2xl border border-border bg-surface/60" />
        </div>
      }
    >
      <ArchitectureDiagramPage params={params} />
    </Suspense>
  );
}
