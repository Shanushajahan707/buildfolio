import type { DocBlock, PublicApiEndpoint } from "@/types/documentation";
import type { PublicArchitectureDiagramSummary } from "@/types/architecture";
import type { ProjectGalleryItem } from "@/types/project";
import { CodeBlock } from "./CodeBlock";
import { HeadingAnchor } from "./HeadingAnchor";
import { headingAnchorId } from "@/lib/docs-utils";

const CALLOUT_STYLES: Record<string, string> = {
  info: "border-sky-400/40 bg-sky-400/5",
  success: "border-emerald-400/40 bg-emerald-400/5",
  warning: "border-amber-400/40 bg-amber-400/5",
  danger: "border-red-400/40 bg-red-400/5",
};

export const API_METHOD_STYLES: Record<string, string> = {
  GET: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  POST: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  PUT: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  PATCH: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  DELETE: "border-red-400/40 bg-red-400/10 text-red-300",
};

function safeHttpUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? url
      : null;
  } catch {
    return null;
  }
}

function GalleryGrid({ images }: { images: ProjectGalleryItem[] }) {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      {images.map((image, index) => (
        <figure key={`${image.publicId ?? image.url}-${index}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.url}
            alt={image.alt}
            loading="lazy" decoding="async"
            className="w-full rounded-2xl border border-border object-cover"
          />
          {image.caption ? (
            <figcaption className="mt-2 text-sm text-muted">
              {image.caption}
            </figcaption>
          ) : null}
        </figure>
      ))}
    </div>
  );
}

function EndpointReference({
  endpointId,
  endpoints,
}: {
  endpointId: string;
  endpoints: PublicApiEndpoint[];
}) {
  const endpoint = endpoints.find((entry) => entry.id === endpointId);
  if (!endpoint) {
    return (
      <p className="rounded-2xl border border-dashed border-border px-5 py-4 text-sm text-muted">
        API endpoint reference unavailable.
      </p>
    );
  }
  return (
    <a
      href={`#api-${endpoint.id}`}
      className="group flex flex-col gap-3 rounded-2xl border border-border bg-surface/70 p-5 transition-colors hover:border-accent"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${API_METHOD_STYLES[endpoint.method] ?? "border-border text-muted"}`}
        >
          {endpoint.method}
        </span>
        <code className="font-mono text-sm text-foreground">{endpoint.path}</code>
        {endpoint.deprecated ? (
          <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 font-mono text-xs text-amber-300">
            deprecated
          </span>
        ) : null}
      </div>
      <div>
        <p className="text-base font-medium text-foreground transition-colors group-hover:text-accent">
          {endpoint.name}
        </p>
        {endpoint.description ? (
          <p className="mt-1 text-sm leading-7 text-muted">{endpoint.description}</p>
        ) : null}
      </div>
      <span className="font-mono text-xs text-muted transition-colors group-hover:text-accent">
        Open in API explorer →
      </span>
    </a>
  );
}

function ArchitectureDiagramCard({
  diagramSlug,
  diagrams,
  projectSlug,
}: {
  diagramSlug: string;
  diagrams: PublicArchitectureDiagramSummary[];
  projectSlug: string;
}) {
  const diagram = diagrams.find((entry) => entry.slug === diagramSlug);
  if (!diagram) {
    return (
      <p className="rounded-2xl border border-dashed border-border px-5 py-4 text-sm text-muted">
        Architecture diagram reference unavailable.
      </p>
    );
  }
  return (
    <a
      href={`/projects/${projectSlug}/architecture/${diagram.slug}`}
      className="group flex flex-col gap-3 rounded-2xl border border-border bg-surface/70 p-5 transition-colors hover:border-accent"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-md border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-accent">
          diagram
        </span>
        <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
          {diagram.type.replace(/-/g, " ")}
        </span>
      </div>
      <div>
        <p className="text-base font-medium text-foreground transition-colors group-hover:text-accent">
          {diagram.title}
        </p>
        {diagram.description ? (
          <p className="mt-1 text-sm leading-7 text-muted">{diagram.description}</p>
        ) : null}
      </div>
      <span className="font-mono text-xs text-muted transition-colors group-hover:text-accent">
        {diagram.nodeCount} nodes · {diagram.edgeCount} edges →
      </span>
    </a>
  );
}

function DocBlockView({
  block,
  endpoints,
  diagrams,
  projectSlug,
}: {
  block: DocBlock;
  endpoints: PublicApiEndpoint[];
  diagrams: PublicArchitectureDiagramSummary[];
  projectSlug: string;
}) {
  switch (block.type) {
    case "heading": {
      const Tag = (`h${block.level ?? 2}`) as "h2" | "h3" | "h4";
      const id = headingAnchorId(block.text);
      return (
        <Tag
          id={id}
          className="group scroll-mt-28 font-display text-2xl text-foreground sm:text-3xl"
        >
          {block.text}{" "}
          <HeadingAnchor id={id} text={block.text} />
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p className="max-w-3xl text-base leading-8 text-muted whitespace-pre-line">
          {block.text}
        </p>
      );
    case "code":
      return (
        <CodeBlock
          code={block.code}
          language={block.language}
          caption={block.caption ?? block.title}
          projectSlug={projectSlug}
        />
      );
    case "image":
      return (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={block.image.url}
            alt={block.image.alt}
            loading="lazy" decoding="async"
            className="w-full rounded-2xl border border-border object-cover"
          />
          {block.image.caption || block.title ? (
            <figcaption className="mt-2 text-sm text-muted">
              {block.image.caption ?? block.title}
            </figcaption>
          ) : null}
        </figure>
      );
    case "gallery":
      return <GalleryGrid images={block.images} />;
    case "callout": {
      const tone = block.tone ?? "info";
      return (
        <div
          className={`rounded-2xl border px-5 py-4 ${CALLOUT_STYLES[tone] ?? CALLOUT_STYLES.info}`}
        >
          {block.title ? (
            <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              {block.title}
            </h4>
          ) : null}
          <p className="mt-2 text-base leading-8 text-foreground whitespace-pre-line">
            {block.text}
          </p>
        </div>
      );
    }
    case "list": {
      const items = block.items.map((item, index) => (
        <li key={index} className="text-base leading-8 text-muted">
          {item}
        </li>
      ));
      return block.ordered ? (
        <ol className="list-decimal space-y-2 pl-6">{items}</ol>
      ) : (
        <ul className="list-disc space-y-2 pl-6">{items}</ul>
      );
    }
    case "table":
      return (
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[28rem] border-collapse text-sm">
            <thead>
              <tr>
                {block.table.headers.map((header) => (
                  <th
                    key={header}
                    className="border-b border-border bg-surface/60 px-4 py-3 text-left font-mono text-xs uppercase tracking-[0.16em] text-primary"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.table.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {block.table.headers.map((header, cellIndex) => (
                    <td
                      key={`${header}-${cellIndex}`}
                      className="border-b border-border/60 px-4 py-3 align-top text-muted"
                    >
                      {row[cellIndex] ?? ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "quote":
      return (
        <blockquote className="border-l-2 border-accent/60 pl-6">
          <p className="max-w-3xl text-xl leading-8 text-foreground">
            “{block.text}”
          </p>
          {block.author || block.source ? (
            <footer className="mt-3 font-mono text-xs uppercase tracking-[0.16em] text-muted">
              {[block.author, block.source].filter(Boolean).join(" — ")}
            </footer>
          ) : null}
        </blockquote>
      );
    case "link": {
      const href = safeHttpUrl(block.url);
      if (!href) {
        return (
          <p className="text-sm text-muted">
            {block.label}
            {block.description ? ` — ${block.description}` : ""}
          </p>
        );
      }
      return (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface/70 px-5 py-4 transition-colors hover:border-accent"
        >
          <span>
            <span className="block text-base font-medium text-foreground transition-colors group-hover:text-accent">
              {block.label}
            </span>
            {block.description ? (
              <span className="mt-1 block text-sm text-muted">
                {block.description}
              </span>
            ) : null}
          </span>
          <span
            aria-hidden="true"
            className="text-muted transition-colors group-hover:text-accent"
          >
            ↗
          </span>
        </a>
      );
    }
    case "divider":
      return <hr className="border-border" />;
    case "endpoint-reference":
      return (
        <EndpointReference endpointId={block.endpointId} endpoints={endpoints} />
      );
    case "architecture-diagram":
      return (
        <ArchitectureDiagramCard
          diagramSlug={block.diagramSlug}
          diagrams={diagrams}
          projectSlug={projectSlug}
        />
      );
    default:
      return null;
  }
}

export function DocBlocks({
  blocks,
  endpoints = [],
  diagrams = [],
  projectSlug,
}: {
  blocks: DocBlock[];
  endpoints?: PublicApiEndpoint[];
  diagrams?: PublicArchitectureDiagramSummary[];
  projectSlug: string;
}) {
  return (
    <div className="space-y-8">
      {blocks.map((block) => (
        <DocBlockView
          key={block.id}
          block={block}
          endpoints={endpoints}
          diagrams={diagrams}
          projectSlug={projectSlug}
        />
      ))}
    </div>
  );
}
