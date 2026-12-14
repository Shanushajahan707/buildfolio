import Link from "next/link";
import type { PublicLearningPathSummary } from "@/types/learning-path";

const DIFFICULTY_LABELS: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

function formatDuration(minutes: number | null): string | null {
  if (minutes === null || minutes <= 0) return null;
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
}

export function LearningPathCard({
  path,
}: {
  path: PublicLearningPathSummary;
}) {
  const duration = formatDuration(path.estimatedDurationMinutes);
  return (
    <Link
      href={`/learning-paths/${path.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-accent"
    >
      {path.coverImage ? (
        <div className="aspect-[16/9] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={path.coverImage.url}
            alt={path.coverImage.alt}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy" decoding="async"
          />
        </div>
      ) : (
        <div className="flex aspect-[16/9] items-center justify-center bg-raised">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
            Learning path
          </span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          {path.category ? (
            <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
              {path.category}
            </span>
          ) : null}
          <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
            {DIFFICULTY_LABELS[path.difficulty] ?? path.difficulty}
          </span>
          {duration ? (
            <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
              {duration}
            </span>
          ) : null}
        </div>
        <h3 className="mt-3 font-display text-xl text-foreground transition-colors group-hover:text-accent">
          {path.title}
        </h3>
        {path.subtitle ? (
          <p className="mt-1 text-sm text-muted">{path.subtitle}</p>
        ) : null}
        {path.description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
            {path.description}
          </p>
        ) : null}
        <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-muted">
          {path.sectionCount} sections · {path.itemCount} items
        </p>
      </div>
    </Link>
  );
}
