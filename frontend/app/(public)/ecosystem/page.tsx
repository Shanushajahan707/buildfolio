import { Suspense } from "react";
import type { Metadata } from "next";
import { SectionHeading } from "@/components/public/SectionHeading";
import { EcosystemExplorer } from "@/components/public/ecosystem/EcosystemExplorer";
import {
  ecosystemStateToApiQuery,
  hasActiveEcosystemFilters,
  parseEcosystemState,
} from "@/lib/ecosystem-state";
import { getDiscoveryFacets } from "@/lib/public-api";
import { getEcosystemGraph } from "@/lib/ecosystem-api";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (Array.isArray(value)) {
      for (const entry of value) params.append(key, entry);
    } else if (value !== undefined) {
      params.set(key, value);
    }
  }
  const state = parseEcosystemState(params);
  // Filtered/searched combinations are thin doorway pages — keep them
  // crawlable but out of the index, canonicalized to the base explorer.
  const filtered = hasActiveEcosystemFilters(state) || state.project !== "";
  return pageMetadata({
    title: "Project ecosystem",
    description:
      "Explore how Project Universe projects connect — shared technologies, categories, development approaches, complexity, and architecture patterns in an interactive relationship graph.",
    path: "/ecosystem",
    noindex: filtered,
  });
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

async function EcosystemLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const state = parseEcosystemState(toURLSearchParams(await searchParams));
  const apiQuery = ecosystemStateToApiQuery(state);
  const [graph, facets] = await Promise.all([
    getEcosystemGraph(apiQuery),
    getDiscoveryFacets(),
  ]);
  return <EcosystemExplorer initialGraph={graph} facets={facets} />;
}

export default function EcosystemPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <SectionHeading
        eyebrow="Ecosystem"
        title="How projects connect"
        description="Every published project is a node; relationships — shared technologies, categories, development approaches, complexity, and architecture styles — are the edges. Select a node or edge to see the story."
      />
      <div className="mt-12">
        <Suspense
          fallback={
            <>
              <p className="sr-only" role="status">
                Loading ecosystem…
              </p>
              <div className="h-[380px] animate-pulse rounded-2xl border border-border bg-surface/40 sm:h-[540px]" />
            </>
          }
        >
          <EcosystemLoader searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
