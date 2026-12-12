import { Suspense } from "react";
import type { Metadata } from "next";
import { SectionHeading } from "@/components/public/SectionHeading";
import { LearningPathBrowser } from "@/components/learning-paths/LearningPathBrowser";
import { getLearningPaths } from "@/lib/learning-paths-api";
import { learningPathsIndexMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return learningPathsIndexMetadata();
}

function toURLSearchParams(
  searchParams: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (Array.isArray(value)) {
      for (const entry of value) {
        params.append(key, entry);
      }
    } else if (value !== undefined) {
      params.set(key, value);
    }
  }
  return params;
}

const SORTS = new Set(["featured", "latest", "title"]);
const DIFFICULTIES = new Set(["beginner", "intermediate", "advanced"]);

async function LearningPathsLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = toURLSearchParams(await searchParams);
  const query = {
    ...(params.get("q") ? { q: params.get("q")! } : {}),
    ...(params.get("category") ? { category: params.get("category")! } : {}),
    ...(params.get("difficulty") && DIFFICULTIES.has(params.get("difficulty")!)
      ? { difficulty: params.get("difficulty")! }
      : {}),
    ...(params.get("sort") && SORTS.has(params.get("sort")!)
      ? { sort: params.get("sort")! }
      : {}),
    page: Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1),
    limit: 12,
  };
  const result = await getLearningPaths(query);
  return <LearningPathBrowser initialResult={result} />;
}

export default function LearningPathsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <SectionHeading
        eyebrow="Learn"
        title="Learning paths"
        description="Curated journeys that connect projects, stories, documentation, architecture, guided tours, playgrounds, and knowledge checks into structured learning experiences."
      />
      <div className="mt-12">
        <Suspense
          fallback={
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  className="h-64 animate-pulse rounded-2xl border border-border bg-surface/60"
                />
              ))}
            </div>
          }
        >
          <LearningPathsLoader searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
