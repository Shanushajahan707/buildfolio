import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProjectDocsIndex, getProjectDocsPage } from "@/lib/docs-api";
import { getProjectArchitectureIndex } from "@/lib/architecture-api";
import { extractToc } from "@/lib/docs-utils";
import { docsJsonLd, docsPageMetadata } from "@/lib/seo";
import { DocsShell } from "@/components/docs/DocsShell";
import { DocBlocks } from "@/components/docs/DocBlocks";
import { ApiExplorer } from "@/components/docs/ApiExplorer";
import { JsonLd } from "@/components/seo/JsonLd";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; pageSlug: string }>;
}): Promise<Metadata> {
  const { slug, pageSlug } = await params;
  const page = await getProjectDocsPage(slug, pageSlug);
  if (!page) {
    return { title: "Documentation page not found" };
  }
  return docsPageMetadata(page);
}

async function DocsPage({
  params,
}: {
  params: Promise<{ slug: string; pageSlug: string }>;
}) {
  const { slug, pageSlug } = await params;
  const [index, page] = await Promise.all([
    getProjectDocsIndex(slug),
    getProjectDocsPage(slug, pageSlug),
  ]);

  if (!index || !page) {
    notFound();
  }

  const architectureIndex = page.content.some(
    (block) => block.type === "architecture-diagram",
  )
    ? await getProjectArchitectureIndex(slug)
    : null;
  const diagrams = architectureIndex?.diagrams ?? [];

  const toc = extractToc(page.content).map(({ id, label }) => ({ id, label }));
  const jsonLd = docsJsonLd({
    projectSlug: page.projectSlug,
    projectTitle: page.projectTitle,
    slug: page.slug,
    title: page.title,
    description: page.description,
    groupTitle: page.groupTitle,
    docsTitle: page.docs.title,
  });

  return (
    <DocsShell
      index={index}
      activeSlug={page.slug}
      previous={page.previous}
      next={page.next}
      toc={toc}
    >
      <JsonLd
        data={{ "@context": "https://schema.org", "@graph": jsonLd }}
      />
      <header className="max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
          {page.groupTitle}
        </p>
        <h1 className="mt-3 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl">
          {page.title}
        </h1>
        {page.description ? (
          <p className="mt-4 text-lg leading-8 text-muted">{page.description}</p>
        ) : null}
      </header>

      <div className="mt-10 max-w-3xl">
        {page.content.length > 0 ? (
          <DocBlocks
            blocks={page.content}
            endpoints={page.api?.endpoints ?? []}
            diagrams={diagrams}
            projectSlug={page.projectSlug}
          />
        ) : (
          <p className="text-base leading-8 text-muted">
            This page has no content yet.
          </p>
        )}
      </div>

      {page.api ? (
        <ApiExplorer api={page.api} projectSlug={page.projectSlug} />
      ) : null}
    </DocsShell>
  );
}

export default function ProjectDocsPageRoute({
  params,
}: {
  params: Promise<{ slug: string; pageSlug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8" aria-hidden="true">
          <p className="sr-only" role="status">
            Loading documentation…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 h-12 w-2/3 animate-pulse rounded-2xl bg-raised" />
          <div className="mt-6 h-5 w-1/2 animate-pulse rounded bg-raised" />
          <div className="mt-16 space-y-4">
            <div className="h-4 w-full animate-pulse rounded bg-raised" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-raised" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-raised" />
          </div>
        </div>
      }
    >
      <DocsPage params={params} />
    </Suspense>
  );
}
