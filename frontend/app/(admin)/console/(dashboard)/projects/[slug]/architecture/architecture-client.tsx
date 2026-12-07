"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, getAdminProject } from "@/lib/admin/client";
import type { AdminProject } from "@/types/admin";
import { ProjectArchitectureEditor } from "@/components/admin/architecture/ProjectArchitectureEditor";

export default function ArchitectureClient() {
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
      <div className="flex flex-col gap-4">
        <p
          role="alert"
          className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </p>
        <Link
          href="/console"
          className="text-sm text-muted transition-colors hover:text-accent"
        >
          ← Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/console/projects/${slug}`}
        className="w-fit text-sm text-muted transition-colors hover:text-accent"
      >
        ← Edit project
      </Link>
      {project ? (
        <ProjectArchitectureEditor slug={slug} projectTitle={project.title} />
      ) : (
        <p className="font-mono text-sm text-muted">Loading architecture…</p>
      )}
    </div>
  );
}
