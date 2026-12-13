import Link from "next/link";
import { Reveal } from "@/components/animations/Reveal";
import { CompareCardButton } from "@/components/public/compare/CompareCardButton";
import { projectCategoryLabel, projectStatusLabel } from "@/lib/project-display";
import type { ProjectStatus, PublicProjectSummary } from "@/types/project";

const statusClasses: Record<ProjectStatus, string> = {
  idea: "border-border text-muted",
  planning: "border-border text-muted",
  development: "border-primary/50 text-primary",
  completed: "border-accent/40 text-accent",
  live: "border-accent/60 text-accent",
  maintaining: "border-primary/40 text-primary",
  archived: "border-border text-muted",
  discontinued: "border-border text-muted",
};

export function highlightParts(text: string, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return [{ text, match: false }];
  }
  const parts: { text: string; match: boolean }[] = [];
  const lower = text.toLowerCase();
  let index = 0;
  for (;;) {
    const found = lower.indexOf(needle, index);
    if (found === -1) {
      break;
    }
    if (found > index) {
      parts.push({ text: text.slice(index, found), match: false });
    }
    parts.push({
      text: text.slice(found, found + needle.length),
      match: true,
    });
    index = found + needle.length;
  }
  if (index < text.length) {
    parts.push({ text: text.slice(index), match: false });
  }
  return parts.length > 0 ? parts : [{ text, match: false }];
}

export function HighlightedText({
  text,
  query,
}: {
  text: string;
  query?: string;
}) {
  if (!query?.trim()) {
    return <>{text}</>;
  }
  return (
    <>
      {highlightParts(text, query).map((part, index) =>
        part.match ? (
          <mark
            key={index}
            className="rounded-sm bg-accent/25 px-0.5 text-inherit"
          >
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

export function ProjectListItem({
  project,
  index,
  featured = false,
  highlightQuery,
}: {
  project: PublicProjectSummary;
  index: number;
  featured?: boolean;
  highlightQuery?: string;
}) {
  const visibleTechnologies = project.technologies.slice(0, 4);
  const hiddenTechnologyCount = project.technologies.length - visibleTechnologies.length;

  return (
    <Reveal
      as="article"
      className={`group relative overflow-hidden border border-border bg-surface/80 transition-colors hover:border-accent/40 ${
        featured ? "p-6 sm:p-8" : "p-5"
      }`}
    >
      <div
        className="absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: project.accentColor }}
        aria-hidden="true"
      />
      <div className="flex flex-col gap-5 pl-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
            <span>{String(index).padStart(2, "0")}</span>
            <span className="h-px w-8 bg-border" aria-hidden="true" />
            <span>{projectCategoryLabel(project.category)}</span>
          </div>

          <h3
            className={`mt-4 ${
              featured
                ? "font-display text-3xl leading-tight text-foreground sm:text-4xl"
                : "text-xl font-semibold tracking-tight text-foreground"
            }`}
          >
            <Link
              href={`/projects/${project.slug}`}
              className="transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
            >
              <HighlightedText text={project.title} query={highlightQuery} />
            </Link>
          </h3>

          <p className={`mt-3 text-muted ${featured ? "text-base" : "text-sm"}`}>
            <HighlightedText text={project.tagline} query={highlightQuery} />
          </p>
          {featured ? (
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              <HighlightedText
                text={project.shortDescription}
                query={highlightQuery}
              />
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {visibleTechnologies.map((technology) => (
              <span
                key={`${project.id}-${technology.name}`}
                className="rounded-full border border-border bg-raised px-3 py-1 text-xs text-muted"
              >
                {technology.name}
              </span>
            ))}
            {hiddenTechnologyCount > 0 ? (
              <span className="rounded-full border border-border px-3 py-1 text-xs text-muted">
                +{hiddenTechnologyCount}
              </span>
            ) : null}
            <span
              className={`rounded-full border px-3 py-1 text-xs ${statusClasses[project.status]}`}
            >
              {projectStatusLabel(project.status)}
            </span>
          </div>
        </div>

        <div className="flex w-fit flex-col items-start gap-3">
          <Link
            href={`/projects/${project.slug}`}
            className="inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-accent"
          >
            View project
            <span aria-hidden="true">→</span>
          </Link>
          <CompareCardButton
            slug={project.slug}
            title={project.title}
            sourceComponent="project-list-item"
          />
        </div>
      </div>
    </Reveal>
  );
}
