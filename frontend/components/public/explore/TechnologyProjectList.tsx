"use client";

import { useState } from "react";
import Link from "next/link";
import { ProjectListItem } from "@/components/projects/ProjectListItem";
import { TrackProjectClick } from "@/components/analytics/TrackProjectClick";
import { trackEvent } from "@/lib/analytics";
import type { PublicProjectSummary, TechnologyDetail } from "@/types/project";

const REQUEST_TIMEOUT_MS = 8000;

async function fetchTechnologyPage(
  name: string,
  page: number,
): Promise<{ items: PublicProjectSummary[]; totalPages: number } | null> {
  try {
    const params = new URLSearchParams({ page: String(page), limit: "12" });
    const response = await fetch(
      `/api-proxy/public/projects/technology/${encodeURIComponent(name)}?${params}`,
      { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    );
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as {
      projects: PublicProjectSummary[];
      totalPages: number;
    };
    return {
      items: data.projects.map((item) => ({
        ...item,
        publishedAt: item.publishedAt ?? "",
      })),
      totalPages: data.totalPages,
    };
  } catch {
    return null;
  }
}

export function TechnologyProjectList({
  name,
  detail,
}: {
  name: string;
  detail: TechnologyDetail;
}) {
  const [items, setItems] = useState<PublicProjectSummary[]>(detail.projects);
  const [page, setPage] = useState(detail.page);
  const [totalPages, setTotalPages] = useState(detail.totalPages);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function loadMore() {
    if (loading || page >= totalPages) {
      return;
    }
    setLoading(true);
    setError(false);
    const next = await fetchTechnologyPage(name, page + 1);
    setLoading(false);
    if (!next) {
      setError(true);
      return;
    }
    setItems((current) => [...current, ...next.items]);
    setPage(page + 1);
    setTotalPages(next.totalPages);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4">
        {items.map((project, index) => (
          <TrackProjectClick key={project.id} context="technology">
            <ProjectListItem
              project={project}
              index={(page - 1) * 12 + index + 1}
              featured={project.isFeatured}
            />
          </TrackProjectClick>
        ))}
      </div>

      {page < totalPages ? (
        <div className="flex flex-col items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              trackEvent({
                eventType: "pagination",
                metadata: { direction: "more", context: "technology", technology: name },
              });
              void loadMore();
            }}
            disabled={loading}
            className="rounded-full border border-border px-6 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
          >
            {loading ? "Loading…" : "Load more projects"}
          </button>
          {error ? (
            <p className="text-xs text-muted">
              Could not load more right now — try again in a moment.
            </p>
          ) : null}
        </div>
      ) : null}

      {items.length === 0 && !loading ? (
        <p className="text-sm text-muted">
          No projects to show yet.{" "}
          <Link href="/explore" className="text-accent hover:underline">
            Browse the full archive
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
