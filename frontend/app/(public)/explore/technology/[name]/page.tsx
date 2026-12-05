import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionHeading } from "@/components/public/SectionHeading";
import { TechnologyProjectList } from "@/components/public/explore/TechnologyProjectList";
import { projectCategoryLabel } from "@/lib/project-display";
import { getTechnologyDetail } from "@/lib/public-api";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://shanubuildfolio.vercel.app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>;
}): Promise<Metadata> {
  const { name } = await params;
  const decoded = decodeURIComponent(name);
  const detail = await getTechnologyDetail(decoded);
  if (!detail) {
    return { title: "Technology not found" };
  }
  const canonical = `/explore/technology/${encodeURIComponent(detail.name)}`;
  return {
    title: `${detail.name} projects`,
    description: `Browse ${detail.count} ${detail.count === 1 ? "project" : "projects"} built with ${detail.name} in the Project Universe archive.`,
    alternates: { canonical },
    openGraph: {
      title: `${detail.name} projects — Project Universe`,
      description: `${detail.count} projects built with ${detail.name}.`,
      url: `${SITE_URL}${canonical}`,
    },
  };
}

async function TechnologyContent({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  const detail = await getTechnologyDetail(decodeURIComponent(name));
  if (!detail) {
    notFound();
  }

  const exploreHref = `/explore?technology=${encodeURIComponent(detail.name)}`;

  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <Link
        href="/explore"
        className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-accent"
      >
        <span aria-hidden="true">←</span>
        Back to explorer
      </Link>

      <div className="mt-10">
        <SectionHeading
          eyebrow="Technology"
          title={`${detail.name} projects`}
          description={`${detail.count} ${detail.count === 1 ? "project" : "projects"} in the archive use ${detail.name}.`}
        />
      </div>

      {detail.relatedTechnologies.length > 0 || detail.categories.length > 0 ? (
        <div className="mt-10 space-y-6 rounded-2xl border border-border bg-surface/70 p-5">
          {detail.relatedTechnologies.length > 0 ? (
            <div>
              <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
                Often used with
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {detail.relatedTechnologies.map((tech) => (
                  <Link
                    key={tech.name}
                    href={`/explore?technology=${encodeURIComponent(tech.name)}`}
                    className="rounded-full border border-border bg-raised px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    {tech.name}
                    <span className="ml-1.5 font-mono text-muted/70">
                      {tech.count}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
          {detail.categories.length > 0 ? (
            <div>
              <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
                Categories
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {detail.categories.map((entry) => (
                  <Link
                    key={entry.category}
                    href={`/explore?category=${entry.category}`}
                    className="rounded-full border border-border bg-raised px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    {projectCategoryLabel(entry.category)}
                    <span className="ml-1.5 font-mono text-muted/70">
                      {entry.count}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Projects
          </h2>
          <Link
            href={exploreHref}
            className="text-sm text-muted transition-colors hover:text-accent"
          >
            Open in explorer with filters →
          </Link>
        </div>
        <TechnologyProjectList name={detail.name} detail={detail} />
      </div>
    </section>
  );
}

export default function TechnologyPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  return (
    <Suspense
      fallback={
        <section
          className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8"
          aria-hidden="true"
        >
          <p className="sr-only" role="status">
            Loading technology…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 h-12 w-1/2 animate-pulse rounded-2xl bg-raised" />
          <div className="mt-6 space-y-4">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="h-24 animate-pulse rounded-2xl border border-border bg-surface/60"
              />
            ))}
          </div>
        </section>
      }
    >
      <TechnologyContent params={params} />
    </Suspense>
  );
}
