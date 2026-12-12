import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLearningPath } from "@/lib/learning-paths-api";
import { LearningPathPlayer } from "@/components/learning-paths/LearningPathPlayer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const path = await getLearningPath(slug);
  if (!path) {
    return { title: "Learning path not found", robots: { index: false } };
  }
  return {
    title: `${path.title} — Learn`,
    description: path.description ?? `Learn: ${path.title}`,
    robots: { index: false, follow: false },
  };
}

async function LearnPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const path = await getLearningPath(slug);
  if (!path || path.itemCount === 0) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li>
            <Link href="/learning-paths" className="transition-colors hover:text-foreground">
              Learning paths
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/learning-paths/${path.slug}`}
              className="transition-colors hover:text-foreground"
            >
              {path.title}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            Learn
          </li>
        </ol>
      </nav>
      <div className="mt-8">
        <LearningPathPlayer path={path} />
      </div>
    </div>
  );
}

export default function LearningPathLearnPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8" aria-hidden="true">
          <p className="sr-only" role="status">
            Loading learning experience…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            <div className="hidden h-96 animate-pulse rounded-2xl bg-raised lg:block" />
            <div className="h-96 animate-pulse rounded-2xl bg-raised" />
          </div>
        </div>
      }
    >
      <LearnPage params={params} />
    </Suspense>
  );
}
