"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { AdminProject } from "@/types/admin";
import { ApiError, getAdminProject } from "@/lib/admin/client";
import { ProjectEditorForm } from "@/components/admin/ProjectEditorForm";

export function NewProjectLoader() {
  const searchParams = useSearchParams();
  const from = searchParams.get("from");
  const [source, setSource] = useState<AdminProject | null>(null);
  const [loading, setLoading] = useState(Boolean(from));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!from) return;
    let active = true;
    const run = async () => {
      try {
        const project = await getAdminProject(from);
        if (active) setSource(project);
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : "Failed to load source project.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [from]);

  if (loading) {
    return <p className="font-mono text-sm text-muted">Loading source project…</p>;
  }

  if (error) {
    return (
      <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
        {error}
      </p>
    );
  }

  const duplicate = source
    ? { ...source, slug: `${source.slug}-copy`, isFeatured: false, publication: "draft" as const }
    : undefined;

  return <ProjectEditorForm mode="create" project={duplicate} />;
}
