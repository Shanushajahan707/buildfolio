import { Suspense } from "react";
import type { Metadata } from "next";
import { WorldExperience } from "@/components/world/WorldExperience";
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
  const [theme, firstPage, technologies] = await Promise.all([
    getActiveTheme(),
    getPublicProjectsPage(),
    getPublicTechnologies(),
  ]);
  return (
    <WorldExperience
      theme={theme}
      projects={firstPage.items}
      technologies={technologies}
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
