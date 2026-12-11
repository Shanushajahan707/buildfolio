import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectPlaygrounds } from "@/lib/playgrounds-api";
import { SITE_URL } from "@/lib/seo";
import { PlaygroundCard } from "@/components/playgrounds/PlaygroundCards";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProjectPlaygrounds(slug);
  if (!data || data.playgrounds.length === 0) {
    return { title: "Playgrounds not found" };
  }
  return {
    title: { absolute: `Playgrounds — ${data.projectTitle}` },
    description: `Interactive demos and playgrounds for ${data.projectTitle}.`,
    alternates: {
      canonical: `${SITE_URL}/projects/${data.projectSlug}/playgrounds`,
    },
  };
}

async function PlaygroundsIndex({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getProjectPlaygrounds(slug);
  if (!data) {
    notFound();
  }
  const projectHref = `/projects/${data.projectSlug}`;

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li>
            <Link
              href={projectHref}
              className="transition-colors hover:text-foreground"
            >
              {data.projectTitle}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            Playgrounds
          </li>
        </ol>
      </nav>

      <header className="mt-8 max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
          Interactive playgrounds
        </p>
        <h1 className="mt-3 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl">
          Playgrounds
        </h1>
        <p className="mt-4 text-lg leading-8 text-muted">
          Hands-on demos for {data.projectTitle}. Everything runs on simulated
          data — no real payments, messages, or production systems are touched.
        </p>
      </header>

      {data.playgrounds.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted">
          No public playgrounds are available for this project yet.
        </p>
      ) : (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.playgrounds.map((playground) => (
            <li key={playground.slug} className="h-full">
              <PlaygroundCard
                projectSlug={data.projectSlug}
                playground={playground}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ProjectPlaygroundsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8" aria-hidden="true">
          <p className="sr-only" role="status">
            Loading playgrounds…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 h-12 w-2/3 animate-pulse rounded-2xl bg-raised" />
          <div className="mt-6 h-5 w-1/2 animate-pulse rounded bg-raised" />
        </div>
      }
    >
      <PlaygroundsIndex params={params} />
    </Suspense>
  );
}
