"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PublicProjectSummary } from "@/types/project";
import type { PublicArchitectureIndex } from "@/types/architecture";

interface ArchitectureEntry {
  projectSlug: string;
  projectTitle: string;
  diagramSlug: string;
  title: string;
  nodeCount: number;
  edgeCount: number;
}

const MAX_PROJECTS = 12;

export function ArchitectureDirectory({
  projects,
}: {
  projects: PublicProjectSummary[];
}) {
  const [entries, setEntries] = useState<ArchitectureEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const slugs = projects.slice(0, MAX_PROJECTS);

    async function load() {
      const results = await Promise.all(
        slugs.map(async (project) => {
          try {
            const response = await fetch(
              `/api-proxy/public/projects/${encodeURIComponent(project.slug)}/architecture`,
              { signal: AbortSignal.timeout(8000) },
            );
            if (!response.ok) return null;
            return (await response.json()) as PublicArchitectureIndex;
          } catch {
            return null;
          }
        }),
      );
      if (!active) return;
      const collected: ArchitectureEntry[] = [];
      results.forEach((index, i) => {
        if (!index) return;
        for (const diagram of index.diagrams) {
          collected.push({
            projectSlug: index.projectSlug,
            projectTitle: index.projectTitle || slugs[i]?.title || index.projectSlug,
            diagramSlug: diagram.slug,
            title: diagram.title,
            nodeCount: diagram.nodeCount,
            edgeCount: diagram.edgeCount,
          });
        }
      });
      setEntries(collected);
      setFailed(results.every((r) => r === null));
    }

    void load();
    return () => {
      active = false;
    };
  }, [projects]);

  if (entries === null) {
    return (
      <p className="mt-3 text-xs text-muted">Scanning project architectures…</p>
    );
  }

  if (failed) {
    return (
      <p className="mt-3 text-xs text-muted">
        Architecture data is unavailable right now.
      </p>
    );
  }

  if (entries.length === 0) {
    return (
      <p className="mt-3 text-xs text-muted">
        No published architecture diagrams yet. Diagrams appear here as projects
        publish them.
      </p>
    );
  }

  return (
    <ul className="mt-3 max-h-44 space-y-1.5 overflow-y-auto pr-1">
      {entries.map((entry) => (
        <li key={`${entry.projectSlug}/${entry.diagramSlug}`}>
          <Link
            href={`/projects/${entry.projectSlug}/architecture/${entry.diagramSlug}`}
            className="block rounded-lg border border-border bg-background/60 px-3 py-2 transition-colors hover:border-accent"
          >
            <span className="block truncate text-xs font-medium text-foreground">
              {entry.title}
            </span>
            <span className="mt-0.5 block truncate text-[11px] text-muted">
              {entry.projectTitle} · {entry.nodeCount} nodes · {entry.edgeCount} edges
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
