import type { PublicTourStep, TourStepContent } from "@/types/tour";
import { CodeBlock } from "@/components/docs/CodeBlock";

const CALLOUT_STYLES: Record<string, string> = {
  info: "border-primary/40 bg-primary/5",
  success: "border-emerald-400/40 bg-emerald-400/5",
  warning: "border-amber-400/40 bg-amber-400/5",
  danger: "border-red-400/40 bg-red-400/5",
};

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

export function TourStepContentBlocks({
  step,
  projectSlug,
}: {
  step: Pick<PublicTourStep, "content"> | { content: TourStepContent[] };
  projectSlug: string;
}) {
  if (step.content.length === 0) return null;
  return (
    <div className="mt-6 space-y-5">
      {step.content.map((block) => {
        switch (block.type) {
          case "text":
            return (
              <p
                key={block.id}
                className="whitespace-pre-wrap text-base leading-8 text-foreground/90"
              >
                {block.text}
              </p>
            );
          case "image":
            return (
              <figure key={block.id} className="overflow-hidden rounded-2xl border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={block.image.url}
                  alt={block.image.alt}
                  className="w-full object-cover"
                  loading="lazy" decoding="async"
                />
                {block.image.caption ? (
                  <figcaption className="border-t border-border px-4 py-2 text-sm text-muted">
                    {block.image.caption}
                  </figcaption>
                ) : null}
              </figure>
            );
          case "video": {
            const url = safeExternalUrl(block.url);
            if (!url) return null;
            return (
              <figure key={block.id} className="overflow-hidden rounded-2xl border border-border bg-background">
                <video
                  src={url}
                  controls
                  preload="metadata"
                  className="w-full"
                />
                {block.caption ? (
                  <figcaption className="border-t border-border px-4 py-2 text-sm text-muted">
                    {block.caption}
                  </figcaption>
                ) : null}
              </figure>
            );
          }
          case "code":
            return (
              <CodeBlock
                key={block.id}
                code={block.code}
                language={block.language}
                caption={block.caption}
                projectSlug={projectSlug}
              />
            );
          case "callout":
            return (
              <aside
                key={block.id}
                className={`rounded-2xl border px-5 py-4 text-sm leading-7 text-foreground/90 ${CALLOUT_STYLES[block.tone ?? "info"] ?? CALLOUT_STYLES.info}`}
              >
                {block.text}
              </aside>
            );
          case "checklist":
            return (
              <ul key={block.id} className="space-y-2">
                {block.items.map((item, index) => (
                  <li key={`${block.id}-${index}`} className="flex items-start gap-3 text-sm leading-6 text-foreground/90">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border border-border font-mono text-[10px] text-muted"
                    >
                      {index + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            );
          case "link": {
            const url = safeExternalUrl(block.url);
            if (!url) return null;
            return (
              <a
                key={block.id}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
              >
                {block.label}
                <span aria-hidden="true">↗</span>
              </a>
            );
          }
          default:
            return null;
        }
      })}
    </div>
  );
}
