import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectDocsIndex } from "@/lib/docs-api";
import { docsIndexMetadata } from "@/lib/seo";
import { DocsShell } from "@/components/docs/DocsShell";
import { ApiExplorer } from "@/components/docs/ApiExplorer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const index = await getProjectDocsIndex(slug);
  if (!index) {
    return { title: "Documentation not found" };
  }
  return docsIndexMetadata(index);
}

async function DocsIndex({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const index = await getProjectDocsIndex(slug);
  if (!index) {
    notFound();
  }

  const totalPages = index.groups.reduce(
    (count, group) => count + group.pages.length,
    0,
  );

  return (
    <DocsShell index={index} activeSlug={null}>
      <div className="max-w-3xl">
        {index.introduction ? (
          <div className="rounded-3xl border border-border bg-surface/60 p-6 sm:p-8">
            <p className="text-base leading-8 text-muted whitespace-pre-line">
              {index.introduction}
            </p>
          </div>
        ) : null}

        <section className="mt-10" aria-label="Documentation pages">
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Contents
          </h2>
          <p className="mt-2 text-sm text-muted">
            {totalPages} {totalPages === 1 ? "page" : "pages"} across{" "}
            {index.groups.length}{" "}
            {index.groups.length === 1 ? "group" : "groups"}.
          </p>
          <div className="mt-6 space-y-8">
            {index.groups.map((group) => (
              <div key={group.id}>
                <h3 className="text-lg font-medium text-foreground">
                  {group.title}
                </h3>
                {group.description ? (
                  <p className="mt-1 text-sm text-muted">{group.description}</p>
                ) : null}
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {group.pages.map((page) => (
                    <li key={page.slug}>
                      <Link
                        href={`/projects/${index.projectSlug}/docs/${page.slug}`}
                        className="group flex h-full flex-col rounded-2xl border border-border bg-surface/60 p-5 transition-colors hover:border-accent"
                      >
                        <span className="text-base font-medium text-foreground transition-colors group-hover:text-accent">
                          {page.title}
                        </span>
                        {page.description ? (
                          <span className="mt-2 line-clamp-3 text-sm leading-6 text-muted">
                            {page.description}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>

      {index.api ? <ApiExplorer api={index.api} projectSlug={index.projectSlug} /> : null}
    </DocsShell>
  );
}

export default function ProjectDocsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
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
        </div>
      }
    >
      <DocsIndex params={params} />
    </Suspense>
  );
}
