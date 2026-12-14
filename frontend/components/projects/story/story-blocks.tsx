import type {
  ProjectGalleryItem,
  StoryArchitectureItem,
  StoryBlock,
  StoryComparisonColumn,
  StoryTimelineItem,
} from "@/types/project";

function BlockHeading({ title }: { title?: string }) {
  if (!title) return null;
  return (
    <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
      {title}
    </h4>
  );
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

function VideoEmbed({ url, caption }: { url: string; caption?: string }) {
  const youtubeMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/,
  );
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);

  let embedUrl: string | null = null;
  if (youtubeMatch?.[1]) {
    embedUrl = `https://www.youtube.com/embed/${youtubeMatch[1]}`;
  } else if (vimeoMatch?.[1]) {
    embedUrl = `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }

  return (
    <figure>
      {embedUrl ? (
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-border">
          <iframe
            src={embedUrl}
            title={caption ?? "Project video"}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <video
          src={url}
          controls
          preload="metadata"
          className="w-full rounded-2xl border border-border"
        />
      )}
      {caption ? <figcaption className="mt-2 text-sm text-muted">{caption}</figcaption> : null}
    </figure>
  );
}

const CALLOUT_STYLES: Record<string, string> = {
  info: "border-sky-400/40 bg-sky-400/5",
  success: "border-emerald-400/40 bg-emerald-400/5",
  warning: "border-amber-400/40 bg-amber-400/5",
  danger: "border-red-400/40 bg-red-400/5",
};

function MiniTimeline({ items }: { items: StoryTimelineItem[] }) {
  return (
    <ol className="mt-4 space-y-4 border-l border-border pl-6">
      {items.map((item, index) => (
        <li key={item.id ?? `${item.title}-${index}`} className="relative">
          <span
            className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full border border-accent bg-background"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">{item.title}</p>
          {item.date ? (
            <p className="font-mono text-xs text-muted">{item.date.slice(0, 10)}</p>
          ) : null}
          {item.description ? (
            <p className="mt-1 text-sm leading-7 text-muted">{item.description}</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function ArchitectureItems({ items }: { items: StoryArchitectureItem[] }) {
  return (
    <dl className="mt-4 grid gap-4 sm:grid-cols-2">
      {items.map((item, index) => (
        <div
          key={item.id ?? `${item.label}-${index}`}
          className="rounded-2xl border border-border bg-background/60 p-4"
        >
          <dt className="text-sm font-medium text-foreground">{item.label}</dt>
          {item.description ? (
            <dd className="mt-1 text-sm leading-7 text-muted">{item.description}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

function ComparisonTable({ columns }: { columns: StoryComparisonColumn[] }) {
  const rowCount = Math.max(...columns.map((column) => column.items.length));
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[28rem] border-collapse text-sm">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.title}
                className="border-b border-border px-4 py-3 text-left font-mono text-xs uppercase tracking-[0.16em] text-primary"
              >
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rowCount }, (_, row) => (
            <tr key={row}>
              {columns.map((column) => (
                <td
                  key={column.title}
                  className="border-b border-border/60 px-4 py-3 align-top text-muted"
                >
                  {column.items[row] ?? ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StoryBlockView({ block }: { block: StoryBlock }) {
  switch (block.type) {
    case "heading": {
      const Tag = (`h${block.level ?? 3}`) as "h2" | "h3" | "h4";
      return (
        <Tag className="font-display text-2xl text-foreground sm:text-3xl">
          {block.text}
        </Tag>
      );
    }
    case "text":
      return (
        <p className="max-w-3xl text-base leading-8 text-muted whitespace-pre-line">
          {block.text}
        </p>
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
    case "video":
      return <VideoEmbed url={block.url} caption={block.caption ?? block.title} />;
    case "code":
      return (
        <figure className="overflow-hidden rounded-2xl border border-border bg-background">
          <figcaption className="flex items-center justify-between border-b border-border px-4 py-2">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
              {block.language ?? "code"}
            </span>
            {block.title ? (
              <span className="text-xs text-muted">{block.title}</span>
            ) : null}
          </figcaption>
          <pre className="overflow-x-auto p-4 text-sm leading-7 text-foreground">
            <code>{block.code}</code>
          </pre>
          {block.caption ? (
            <p className="border-t border-border px-4 py-2 text-sm text-muted">
              {block.caption}
            </p>
          ) : null}
        </figure>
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
    case "callout": {
      const tone = block.tone ?? "info";
      return (
        <div
          className={`rounded-2xl border px-5 py-4 ${CALLOUT_STYLES[tone] ?? CALLOUT_STYLES.info}`}
        >
          <BlockHeading title={block.title} />
          <p className="mt-2 text-base leading-8 text-foreground whitespace-pre-line">
            {block.text}
          </p>
        </div>
      );
    }
    case "timeline":
      return (
        <div className="rounded-3xl border border-border bg-surface/70 p-6 sm:p-8">
          <BlockHeading title={block.title ?? "Timeline"} />
          <MiniTimeline items={block.items} />
        </div>
      );
    case "architecture":
      return (
        <div className="rounded-3xl border border-border bg-surface/70 p-6 sm:p-8">
          <BlockHeading title={block.title ?? "Architecture"} />
          {block.overview ? (
            <p className="mt-3 max-w-3xl text-base leading-8 text-muted whitespace-pre-line">
              {block.overview}
            </p>
          ) : null}
          {block.items?.length ? <ArchitectureItems items={block.items} /> : null}
          {block.diagrams?.length ? <GalleryGrid images={block.diagrams} /> : null}
        </div>
      );
    case "feature":
      return (
        <div className="rounded-3xl border border-border bg-surface/70 p-6 sm:p-8">
          <h4 className="font-display text-xl text-foreground">{block.heading}</h4>
          {block.description ? (
            <p className="mt-3 max-w-3xl text-base leading-8 text-muted whitespace-pre-line">
              {block.description}
            </p>
          ) : null}
          {block.media ? (
            <figure className="mt-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={block.media.url}
                alt={block.media.alt}
                loading="lazy" decoding="async"
                className="w-full rounded-2xl border border-border object-cover"
              />
              {block.media.caption ? (
                <figcaption className="mt-2 text-sm text-muted">
                  {block.media.caption}
                </figcaption>
              ) : null}
            </figure>
          ) : null}
        </div>
      );
    case "comparison":
      return (
        <div className="rounded-3xl border border-border bg-surface/70 p-6 sm:p-8">
          <BlockHeading title={block.title ?? "Comparison"} />
          <ComparisonTable columns={block.columns} />
        </div>
      );
    case "link":
      return (
        <a
          href={block.url}
          target="_blank"
          rel="noreferrer"
          className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface/70 px-5 py-4 transition-colors hover:border-accent"
        >
          <span>
            <span className="block text-base font-medium text-foreground transition-colors group-hover:text-accent">
              {block.label}
            </span>
            {block.description ? (
              <span className="mt-1 block text-sm text-muted">{block.description}</span>
            ) : null}
          </span>
          <span aria-hidden="true" className="text-muted transition-colors group-hover:text-accent">
            ↗
          </span>
        </a>
      );
    default:
      return null;
  }
}

export function StoryBlocks({ blocks }: { blocks: StoryBlock[] }) {
  const visible = blocks.filter((block) => {
    switch (block.type) {
      case "gallery":
        return block.images.length > 0;
      case "timeline":
        return block.items.length > 0;
      case "comparison":
        return block.columns.length >= 2;
      default:
        return true;
    }
  });
  if (visible.length === 0) return null;

  return (
    <div className="space-y-8">
      {visible.map((block) => (
        <StoryBlockView key={block.id} block={block} />
      ))}
    </div>
  );
}
