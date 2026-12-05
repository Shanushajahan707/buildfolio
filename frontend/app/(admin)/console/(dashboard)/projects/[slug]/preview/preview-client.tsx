"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ApiError,
  getAdminProject,
  listProjectAnswers,
  listQuestionTemplates,
} from "@/lib/admin/client";
import { ProjectAnswers, ProjectSections } from "@/components/projects/ProjectSections";
import { ProjectStoryView } from "@/components/projects/story/ProjectStory";
import { projectCategoryLabel, projectStatusLabel } from "@/lib/project-display";
import type { AdminProject } from "@/types/admin";
import type { PublicProjectAnswer } from "@/types/project";

export default function ProjectPreviewPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params.slug === "string" ? params.slug : "";

  const [project, setProject] = useState<AdminProject | null>(null);
  const [answers, setAnswers] = useState<PublicProjectAnswer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [projectData, answerData, templates] = await Promise.all([
          getAdminProject(slug),
          listProjectAnswers(slug),
          listQuestionTemplates(),
        ]);
        if (!active) return;
        const labelByKey = new Map(templates.map((t) => [t.key, t.label]));
        setProject(projectData);
        setAnswers(
          answerData.map((answer) => ({
            questionKey: answer.templateKey,
            label: labelByKey.get(answer.templateKey) ?? answer.templateKey,
            value: answer.value,
          })),
        );
        setError(null);
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : "Failed to load preview.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <p className="font-mono text-sm text-muted">Loading preview…</p>;
  }

  if (error || !project) {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error ?? "Project not found."}
        </p>
        <Link href={`/console/projects/${slug}`} className="text-sm text-muted transition-colors hover:text-accent">
          ← Back to editor
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300/30 bg-amber-300/5 px-5 py-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-200">
            Draft preview
          </p>
          <p className="mt-1 text-sm text-muted">
            Saved content only — unsaved editor changes are not shown. Status:{" "}
            {project.publication} · Visibility: {project.visibility}
          </p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link
            href={`/console/projects/${project.slug}`}
            className="text-muted transition-colors hover:text-accent"
          >
            ← Editor
          </Link>
          <Link
            href={`/projects/${project.slug}`}
            target="_blank"
            className="text-accent transition-colors hover:underline"
          >
            Public page ↗
          </Link>
        </div>
      </div>

      <article className="mx-auto w-full max-w-4xl">
        <header>
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.18em] text-muted">
            <span>{projectCategoryLabel(project.category)}</span>
            <span className="h-px w-8 bg-border" aria-hidden="true" />
            <span>{projectStatusLabel(project.status)}</span>
            <span className="h-px w-8 bg-border" aria-hidden="true" />
            <span>
              {project.publishedAt
                ? `Published ${project.publishedAt.slice(0, 10)}`
                : "Unpublished"}
            </span>
          </div>
          <div
            className="mt-6 h-1 w-24"
            style={{ backgroundColor: project.accentColor }}
            aria-hidden="true"
          />
          <h1 className="mt-6 font-display text-4xl leading-[1.05] text-foreground sm:text-5xl">
            {project.title}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted">
            {project.tagline}
          </p>
        </header>

        <section className="mt-14">
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Overview
          </h2>
          <p className="mt-4 max-w-3xl text-base leading-8 text-muted whitespace-pre-line">
            {project.fullDescription}
          </p>
        </section>

        {project.technologies.length > 0 ? (
          <section className="mt-12">
            <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
              Technology
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {project.technologies.map((technology) => (
                <span
                  key={technology.name}
                  className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted"
                >
                  {technology.name}
                </span>
              ))}
            </div>
          </section>
        ) : null}

        <ProjectSections sections={project.sections} />

        {project.story ? <ProjectStoryView story={project.story} /> : null}

        <ProjectAnswers answers={answers} />

        {project.links.length > 0 ? (
          <section className="mt-16">
            <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
              Explore
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {project.links.map((link) => (
                <a
                  key={`${project.slug}-${link.url}`}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center rounded-full border border-border px-5 py-3 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </section>
        ) : null}
      </article>
    </div>
  );
}
