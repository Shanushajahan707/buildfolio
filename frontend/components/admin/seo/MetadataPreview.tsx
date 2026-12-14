"use client";

import { useMemo } from "react";

export interface MetadataPreviewProps {
  title: string;
  description: string;
  canonical?: string;
  image?: string | null;
  siteName?: string;
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Approximate preview of how a page may appear in search results and social
 * feeds. Values are plain text — nothing here is rendered as HTML.
 */
export function MetadataPreview({
  title,
  description,
  canonical,
  image,
  siteName = "Project Universe",
}: MetadataPreviewProps) {
  const serpTitle = useMemo(() => truncate(title || "Page title", 60), [title]);
  const serpDescription = useMemo(
    () => truncate(description || "Page description", 160),
    [description],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <figure className="rounded-xl border border-border bg-background p-4">
        <figcaption className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          Search result preview
        </figcaption>
        <p className="mt-3 truncate text-sm text-green-300/90">
          {canonical?.replace(/^https?:\/\//, "") ?? "example.com/page"}
        </p>
        <p className="mt-0.5 text-lg leading-snug text-[#8ab4f8]">
          {serpTitle}
        </p>
        <p className="mt-1 text-sm leading-6 text-muted">{serpDescription}</p>
      </figure>

      <figure className="overflow-hidden rounded-xl border border-border bg-background">
        <figcaption className="border-b border-border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          Social share preview
        </figcaption>
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/15 font-mono text-xs text-accent">
            PU
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {truncate(title || "Page title", 70)}
            </p>
            <p className="truncate font-mono text-xs text-muted">{siteName}</p>
          </div>
        </div>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={title ? `Preview image for ${title}` : "Social preview image"}
            loading="lazy"
            decoding="async"
            className="aspect-[1.91/1] w-full border-t border-border object-cover"
          />
        ) : (
          <div className="grid aspect-[1.91/1] w-full place-items-center border-t border-border bg-raised font-mono text-xs text-muted">
            No image — add project media for a richer preview
          </div>
        )}
        <div className="px-4 py-3">
          <p className="truncate text-sm text-foreground">
            {truncate(title || "Page title", 70)}
          </p>
          <p className="mt-0.5 line-clamp-2 text-sm text-muted">
            {truncate(description || "Page description", 200)}
          </p>
        </div>
      </figure>
    </div>
  );
}
