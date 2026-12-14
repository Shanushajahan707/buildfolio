"use client";

import dynamic from "next/dynamic";
import type {
  PublicProjectSummary,
  PublicProjectTechnologyCount,
  PublicTheme,
} from "@/types/project";

const WorldCanvas = dynamic(() => import("./WorldCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[100svh] w-full items-center justify-center bg-background">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted">
        Initializing world…
      </p>
    </div>
  ),
});

export function WorldExperience({
  theme,
  projects,
  technologies,
}: {
  theme: PublicTheme | null;
  projects: PublicProjectSummary[];
  technologies: PublicProjectTechnologyCount[];
}) {
  return (
    <WorldCanvas theme={theme} projects={projects} technologies={technologies} />
  );
}
