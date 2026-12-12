"use client";

import { useEffect, useRef, useState } from "react";
import { fetchContinueExploring } from "@/lib/discovery-api-client";
import { getRecentProjectSlugs } from "@/lib/discovery/recent";
import type { DiscoveryRecommendations } from "@/types/discovery";
import { RecommendedPathCard } from "./RecommendedPathCard";
import { RecommendedProjectCard } from "./RecommendedProjectCard";
import { RecommendedResourceCard } from "./RecommendedResourceCard";

const MAX_ITEMS = 4;

/**
 * Lightweight "continue exploring" strip for resource detail pages
 * (tours, playgrounds). Uses the privacy-safe continue-exploring endpoint
 * with the owning project's slug — no personal data is sent.
 */
export function ContinueExploring({
  projectSlug,
  section = "continue-exploring",
}: {
  projectSlug: string;
  section?: string;
}) {
  const [result, setResult] = useState<DiscoveryRecommendations | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "empty">("loading");
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    let cancelled = false;
    void (async () => {
      const recent = getRecentProjectSlugs().filter((s) => s !== projectSlug);
      const data = await fetchContinueExploring({
        project: projectSlug,
        ...(recent.length > 0 ? { recent } : {}),
      });
      if (cancelled) return;
      setResult(data);
      const count =
        (data?.projects.length ?? 0) +
        (data?.learningPaths.length ?? 0) +
        (data?.resources.length ?? 0);
      setState(count > 0 ? "ready" : "empty");
    })();
    return () => {
      cancelled = true;
    };
  }, [projectSlug]);

  if (state !== "ready" || !result) return null;

  const projects = result.projects.slice(0, MAX_ITEMS);
  const paths = result.learningPaths.slice(0, 2);
  const resources = result.resources.slice(0, MAX_ITEMS);

  return (
    <section className="mt-16" aria-label="Continue exploring">
      <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
        Continue exploring
      </h2>
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        {projects.length > 0 ? (
          <ul className="space-y-3">
            {projects.map((project, index) => (
              <li key={project.id}>
                <RecommendedProjectCard
                  project={project}
                  position={index + 1}
                  recommendationType="continue"
                  section={section}
                  sourceResourceType="project"
                  sourceResourceSlug={projectSlug}
                />
              </li>
            ))}
          </ul>
        ) : null}
        <div className="space-y-6">
          {paths.length > 0 ? (
            <ul className="space-y-3">
              {paths.map((path, index) => (
                <li key={path.slug}>
                  <RecommendedPathCard
                    path={path}
                    position={index + 1}
                    recommendationType="continue"
                    section={section}
                    sourceResourceType="project"
                    sourceResourceSlug={projectSlug}
                  />
                </li>
              ))}
            </ul>
          ) : null}
          {resources.length > 0 ? (
            <ul className="space-y-3">
              {resources.map((resource, index) => (
                <RecommendedResourceCard
                  key={`${resource.type}-${resource.slug ?? resource.href}`}
                  resource={resource}
                  position={index + 1}
                  recommendationType="continue"
                  section={section}
                />
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
