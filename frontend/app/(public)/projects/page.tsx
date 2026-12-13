import { Suspense } from "react";
import type { Metadata } from "next";
import { SectionHeading } from "@/components/public/SectionHeading";
import { ProjectsGridSkeleton } from "@/components/public/ProjectListSkeleton";
import { ExploreBrowser } from "@/components/public/explore/ExploreBrowser";
import {
  exploreStateToApiQuery,
  hasActiveExploreFilters,
  parseExploreState,
} from "@/lib/explore-state";
import { getDiscoveryFacets, getExploreProjects } from "@/lib/public-api";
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
  const state = parseExploreState(params);
  // Filtered/sorted/paginated combinations are thin doorway pages — keep them
  // crawlable but out of the index and canonicalized to the base archive.
  const filtered =
    hasActiveExploreFilters(state) ||
    state.page > 1 ||
    state.cursor !== null ||
    state.sort !== "latest";
  return pageMetadata({
    title: "Projects",
    description:
      "Browse the Project Universe archive — search and filter projects by technology, category, status, and more.",
    path: "/projects",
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

async function ProjectsExplorer({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const state = parseExploreState(toURLSearchParams(await searchParams));
  const apiQuery = exploreStateToApiQuery(state).toString();
  const [result, facets] = await Promise.all([
    getExploreProjects(apiQuery),
    getDiscoveryFacets(),
  ]);
  return <ExploreBrowser initialResult={result} facets={facets} />;
}

export default function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <SectionHeading
        eyebrow="Archive"
        title="All projects"
        description="Search and filter the public project archive by technology, category, status, approach, and more. Every filter lives in the URL, so any view can be shared."
      />
      <div className="mt-12">
        <Suspense
          fallback={
            <>
              <p className="sr-only" role="status">
                Loading projects…
              </p>
              <ProjectsGridSkeleton count={6} />
            </>
          }
        >
          <ProjectsExplorer searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
