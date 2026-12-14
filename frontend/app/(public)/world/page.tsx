import { Suspense } from "react";
import type { Metadata } from "next";
import { WorldExperience } from "@/components/world/WorldExperience";
import { getEcosystemGraph } from "@/lib/ecosystem-api";
import { getLearningPaths } from "@/lib/learning-paths-api";
import {
  getActiveTheme,
  getPublicProjectsPage,
  getPublicTechnologies,
} from "@/lib/public-api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Development Nexus — Project Universe",
  description:
    "Explore Project Universe as a living 3D programming civilization — projects, technologies and architecture as destinations in a navigable world.",
  path: "/world",
});

function WorldFallback() {
  return (
    <div className="flex h-[100svh] w-full items-center justify-center bg-background">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted">
        Initializing world…
      </p>
    </div>
  );
}

async function WorldLoader() {
  const [theme, firstPage, technologies, pathsResult, ecosystem] =
    await Promise.all([
      getActiveTheme(),
      getPublicProjectsPage(),
      getPublicTechnologies(),
      getLearningPaths({ limit: 12 }),
      getEcosystemGraph(""),
    ]);
  return (
    <WorldExperience
      theme={theme}
      projects={firstPage.items}
      technologies={technologies}
      learningPaths={pathsResult?.items ?? []}
      ecosystem={ecosystem}
    />
  );
}

export default function WorldPage() {
  return (
    <Suspense fallback={<WorldFallback />}>
      <WorldLoader />
    </Suspense>
  );
}
