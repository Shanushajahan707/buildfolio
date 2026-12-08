import Link from "next/link";
import type { PublicTourStepPreview } from "@/types/tour";
import type { ApiMethod } from "@/types/documentation";

const METHOD_STYLES: Record<ApiMethod, string> = {
  GET: "border-emerald-400/40 text-emerald-300",
  POST: "border-primary/40 text-primary",
  PUT: "border-amber-400/40 text-amber-300",
  PATCH: "border-amber-400/40 text-amber-300",
  DELETE: "border-red-400/40 text-red-300",
};

const STATUS_STYLES: Record<string, string> = {
  operational: "text-emerald-300",
  degraded: "text-amber-300",
  down: "text-red-300",
  maintenance: "text-primary",
  unknown: "text-muted",
};

function Shell({
  eyebrow,
  title,
  children,
  href,
  linkLabel = "Open",
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  href: string;
  linkLabel?: string;
}) {
  return (
    <aside
      aria-label="Related project resource"
      className="rounded-2xl border border-border bg-surface/70 p-5"
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
        {eyebrow}
      </p>
      <h4 className="mt-2 text-sm font-medium leading-6 text-foreground">
        {title}
      </h4>
      {children}
      {/^https?:\/\//.test(href) ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent transition-colors hover:text-foreground"
        >
          {linkLabel}
          <span aria-hidden="true">↗</span>
        </a>
      ) : (
        <Link
          href={href}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent transition-colors hover:text-foreground"
        >
          {linkLabel}
          <span aria-hidden="true">→</span>
        </Link>
      )}
    </aside>
  );
}

function safeExternalUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

export function StepPreview({
  preview,
  projectSlug,
}: {
  preview: PublicTourStepPreview;
  projectSlug: string;
}) {
  const projectHref = `/projects/${projectSlug}`;
  switch (preview.kind) {
    case "project-overview":
      return (
        <Shell eyebrow="Project overview" title="Project home" href={projectHref} linkLabel="Open project">
          <p className="mt-2 text-sm leading-6 text-muted">
            The project overview covers purpose, highlights, and technology.
          </p>
        </Shell>
      );
    case "story-section":
      return (
        <Shell
          eyebrow="Story section"
          title={preview.section.replace(/-/g, " ")}
          href={`${projectHref}#story-${preview.section}`}
          linkLabel="View section"
        >
          <p className="mt-2 text-sm leading-6 text-muted">
            Anchored section of the project&apos;s story.
          </p>
        </Shell>
      );
    case "story-block":
      return (
        <Shell
          eyebrow="Story block"
          title={preview.title ?? "Story block"}
          href={projectHref}
          linkLabel="View in story"
        >
          <p className="mt-2 text-sm leading-6 text-muted">
            A {preview.blockType.replace(/-/g, " ")} block from the project story.
          </p>
        </Shell>
      );
    case "documentation-page":
      return (
        <Shell
          eyebrow="Documentation"
          title={preview.pageTitle}
          href={`/projects/${projectSlug}/docs/${preview.pageSlug}`}
          linkLabel="Open documentation"
        >
          {preview.description ? (
            <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">
              {preview.description}
            </p>
          ) : null}
          {preview.excerpt ? (
            <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted/80">
              {preview.excerpt}
            </p>
          ) : null}
        </Shell>
      );
    case "documentation-block":
      return (
        <Shell
          eyebrow="Documentation block"
          title={preview.blockTitle ?? preview.pageTitle}
          href={`/projects/${projectSlug}/docs/${preview.pageSlug}`}
          linkLabel="Open documentation"
        >
          <p className="mt-2 text-sm leading-6 text-muted">
            {preview.blockType.replace(/-/g, " ")} block on “{preview.pageTitle}”.
          </p>
        </Shell>
      );
    case "architecture-diagram":
      return (
        <Shell
          eyebrow="Architecture"
          title={preview.title}
          href={`/projects/${projectSlug}/architecture/${preview.diagramSlug}`}
          linkLabel="Open diagram"
        >
          {preview.description ? (
            <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">
              {preview.description}
            </p>
          ) : null}
        </Shell>
      );
    case "architecture-node":
      return (
        <Shell
          eyebrow="Architecture node"
          title={preview.label}
          href={`/projects/${projectSlug}/architecture/${preview.diagramSlug}`}
          linkLabel="Open diagram"
        >
          <dl className="mt-2 space-y-1 text-sm text-muted">
            {preview.technology ? (
              <div className="flex gap-2">
                <dt className="shrink-0">Technology</dt>
                <dd className="text-foreground/80">{preview.technology}</dd>
              </div>
            ) : null}
            {preview.description ? (
              <dd className="line-clamp-2 text-sm leading-6">
                {preview.description}
              </dd>
            ) : null}
            <dd className="text-xs">
              {preview.relatedEdges.length} connection
              {preview.relatedEdges.length === 1 ? "" : "s"}
            </dd>
          </dl>
        </Shell>
      );
    case "architecture-flow":
      return (
        <Shell
          eyebrow="Guided data flow"
          title={preview.title}
          href={`/projects/${projectSlug}/architecture/${preview.diagramSlug}`}
          linkLabel="Open flow"
        >
          <p className="mt-2 text-sm leading-6 text-muted">
            {preview.stepCount} steps · {preview.description ?? "A guided sequence inside the diagram."}
          </p>
        </Shell>
      );
    case "api-endpoint":
      return (
        <Shell
          eyebrow="API endpoint"
          title={preview.name}
          href={`/projects/${projectSlug}/docs`}
          linkLabel="Open API explorer"
        >
          <p className="mt-2 font-mono text-sm text-foreground/90">
            <span
              className={`mr-2 rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${METHOD_STYLES[preview.method] ?? "border-border text-muted"}`}
            >
              {preview.method}
            </span>
            {preview.path}
          </p>
          {preview.description ? (
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
              {preview.description}
            </p>
          ) : null}
        </Shell>
      );
    case "monitoring-status":
      if (!preview.monitored) {
        return (
          <Shell eyebrow="Status" title="Not monitored" href={`${projectHref}/status`} linkLabel="Open status">
            <p className="mt-2 text-sm leading-6 text-muted">
              This project has no public monitoring resources configured.
            </p>
          </Shell>
        );
      }
      return (
        <Shell
          eyebrow="Live status"
          title={preview.overallStatus}
          href={`${projectHref}/status`}
          linkLabel="Open status page"
        >
          <p className={`mt-2 text-sm font-medium capitalize ${STATUS_STYLES[preview.overallStatus] ?? "text-muted"}`}>
            {preview.overallStatus}
          </p>
          <p className="mt-1 text-sm text-muted">
            {preview.resourceCount} public resource{preview.resourceCount === 1 ? "" : "s"} monitored
          </p>
        </Shell>
      );
    case "external-link": {
      const url = safeExternalUrl(preview.url);
      if (!url) return null;
      let host = url;
      try {
        host = new URL(url).hostname;
      } catch {
        /* keep raw */
      }
      return (
        <Shell eyebrow="External resource" title={host} href={url} linkLabel="Open link">
          <p className="mt-2 break-all font-mono text-xs leading-5 text-muted">{url}</p>
        </Shell>
      );
    }
    case "custom-content":
    default:
      return null;
  }
}
