"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, getAdminProject } from "@/lib/admin/client";
import type { AdminProject } from "@/types/admin";
import { MonitoringDashboard } from "@/components/admin/monitoring/MonitoringDashboard";

export default function ProjectMonitoringClient() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const [project, setProject] = useState<AdminProject | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const data = await getAdminProject(slug);
        if (active) setProject(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError ? err.message : "Failed to load project.",
          );
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"
      >
        {error}
      </p>
    );
  }

  if (!project) {
    return (
      <p className="text-sm text-muted" aria-hidden="true">
        Loading…
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/console/projects/${project.slug}/edit`}
          className="text-sm text-muted transition-colors hover:text-accent"
        >
          ← {project.title}
        </Link>
        <h1 className="mt-2 font-display text-3xl text-foreground">
          Monitoring — {project.title}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Configure health checks for this project&apos;s public services.
        </p>
      </div>
      <MonitoringDashboard projectSlug={project.slug} />
    </div>
  );
}
