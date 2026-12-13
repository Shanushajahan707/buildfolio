"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { DiscoveryFacets } from "@/types/project";

export function TechnologyExplorer({
  facets,
  activeTechnology,
  onSelect,
}: {
  facets: DiscoveryFacets | null;
  activeTechnology: string;
  onSelect: (name: string) => void;
}) {
  const technologies = [...(facets?.technologies ?? [])].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );

  if (!facets) {
    return (
      <p className="text-sm text-muted">Loading technologies…</p>
    );
  }

  if (technologies.length === 0) {
    return (
      <p className="text-sm text-muted">
        No technologies published yet.
      </p>
    );
  }

  return (
    <div>
      <ul className="flex flex-wrap gap-2">
        {technologies.map((tech) => {
          const active =
            activeTechnology.trim().toLowerCase() === tech.name.toLowerCase();
          return (
            <li key={tech.name}>
              <button
                type="button"
                onClick={() => onSelect(tech.name)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  active
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border text-foreground hover:border-accent/60 hover:text-accent"
                }`}
              >
                {tech.name}
                <span className="font-mono text-[10px] text-muted">
                  {tech.count}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {activeTechnology ? (
        <p className="mt-3 text-sm text-muted">
          Showing projects that use{" "}
          <span className="font-medium text-foreground">{activeTechnology}</span>{" "}
          in the graph.{" "}
          <Link
            href={`/projects/technology/${encodeURIComponent(activeTechnology)}`}
            className="inline-flex items-center gap-1 text-accent hover:underline"
          >
            View all projects using {activeTechnology}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </p>
      ) : (
        <p className="mt-3 text-sm text-muted">
          Select a technology to filter the ecosystem graph, or open its
          dedicated project list.
        </p>
      )}
    </div>
  );
}
