import Link from "next/link";
import type {
  PlaygroundType,
  PublicPlaygroundSummary,
} from "@/types/playground";
import {
  formatTourDuration,
  TOUR_AUDIENCE_LABELS,
  TOUR_DIFFICULTY_LABELS,
} from "@/components/tours/TourCards";

function playgroundAudienceLabel(
  playground: PublicPlaygroundSummary,
): string {
  if (playground.audience === "custom" && playground.audienceLabel) {
    return playground.audienceLabel;
  }
  return TOUR_AUDIENCE_LABELS[playground.audience];
}

export const PLAYGROUND_TYPE_LABELS: Record<PlaygroundType, string> = {
  "interactive-ui": "Interactive demo",
  "api-playground": "API playground",
  "simulated-app": "Simulated app",
  "data-visualization": "Data explorer",
  "guided-demo": "Guided demo",
  "external-sandbox": "Sandbox",
};

export const PLAYGROUND_MODULE_TYPE_LABELS: Record<string, string> =
  PLAYGROUND_TYPE_LABELS;

export function PlaygroundCard({
  projectSlug,
  playground,
}: {
  projectSlug: string;
  playground: PublicPlaygroundSummary;
}) {
  const href = `/projects/${projectSlug}/playgrounds/${playground.slug}`;
  const duration = formatTourDuration(playground.estimatedDurationMinutes);
  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface/70 transition-colors hover:border-accent"
    >
      {playground.coverImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={playground.coverImage.url}
          alt={playground.coverImage.alt}
          className="h-36 w-full object-cover"
          loading="lazy" decoding="async"
        />
      ) : (
        <div
          className="flex h-36 w-full items-center justify-center bg-raised/60"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="h-10 w-10 text-muted"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M14.25 6.087c0-.355.186-.676.401-.959.221-.29.349-.634.349-1.003 0-1.036-1.007-1.875-2.25-1.875s-2.25.84-2.25 1.875c0 .369.128.713.349 1.003.215.283.401.604.401.959v0a.64.64 0 0 1-.657.643 48.39 48.39 0 0 1-4.163-.3c.186 1.613.293 3.25.315 4.907a.656.656 0 0 1-.658.663v0c-.355 0-.676-.186-.959-.401a1.647 1.647 0 0 0-1.003-.349c-1.036 0-1.875 1.007-1.875 2.25s.84 2.25 1.875 2.25c.369 0 .713-.128 1.003-.349.283-.215.604-.401.959-.401v0c.31 0 .555.26.532.57a48.039 48.039 0 0 1-.642 5.056c1.518.19 3.058.309 4.616.354a.64.64 0 0 0 .657-.643v0c0-.355-.186-.676-.401-.959a1.647 1.647 0 0 1-.349-1.003c0-1.035 1.008-1.875 2.25-1.875 1.243 0 2.25.84 2.25 1.875 0 .369-.128.713-.349 1.003-.215.283-.4.604-.4.959v0c0 .333.277.599.61.58a48.1 48.1 0 0 0 5.427-.63 48.05 48.05 0 0 0 .582-4.717.532.532 0 0 0-.533-.57v0c-.355 0-.676.186-.959.401-.29.221-.634.349-1.003.349-1.035 0-1.875-1.007-1.875-2.25s.84-2.25 1.875-2.25c.37 0 .713.128 1.003.349.283.215.604.401.96.401v0a.656.656 0 0 0 .658-.663 48.422 48.422 0 0 0-.37-5.36c-1.886.342-3.81.574-5.766.689a.578.578 0 0 1-.61-.58v0Z"
            />
          </svg>
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-accent/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent">
            {PLAYGROUND_TYPE_LABELS[playground.playgroundType]}
          </span>
          {playground.featured ? (
            <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
              Featured
            </span>
          ) : null}
        </div>
        <h3 className="mt-3 text-lg font-medium text-foreground transition-colors group-hover:text-accent">
          {playground.title}
        </h3>
        {playground.subtitle ? (
          <p className="mt-1 text-sm text-muted">{playground.subtitle}</p>
        ) : null}
        {playground.description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
            {playground.description}
          </p>
        ) : null}
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          <span>{TOUR_DIFFICULTY_LABELS[playground.difficulty]}</span>
          <span aria-hidden="true">·</span>
          <span>{playgroundAudienceLabel(playground)}</span>
          {duration ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{duration}</span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span>
            {playground.moduleCount}{" "}
            {playground.moduleCount === 1 ? "module" : "modules"}
          </span>
        </p>
        <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-accent">
          Open playground
          <span aria-hidden="true">→</span>
        </span>
      </div>
    </Link>
  );
}

export function FeaturedPlaygroundCard({
  projectSlug,
  playground,
}: {
  projectSlug: string;
  playground: PublicPlaygroundSummary;
}) {
  const href = `/projects/${projectSlug}/playgrounds/${playground.slug}`;
  const duration = formatTourDuration(playground.estimatedDurationMinutes);
  return (
    <Link
      href={href}
      className="group mt-4 flex flex-col gap-5 rounded-2xl border border-accent/40 bg-surface/70 p-6 transition-colors hover:border-accent sm:flex-row sm:items-center"
    >
      {playground.coverImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={playground.coverImage.url}
          alt={playground.coverImage.alt}
          className="h-32 w-full shrink-0 rounded-xl object-cover sm:w-48"
          loading="lazy" decoding="async"
        />
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
          Featured playground
        </p>
        <h3 className="mt-2 text-xl font-medium text-foreground transition-colors group-hover:text-accent">
          {playground.title}
        </h3>
        {playground.subtitle ? (
          <p className="mt-1 text-sm text-muted">{playground.subtitle}</p>
        ) : null}
        {playground.description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
            {playground.description}
          </p>
        ) : null}
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          <span>{PLAYGROUND_TYPE_LABELS[playground.playgroundType]}</span>
          <span aria-hidden="true">·</span>
          <span>{TOUR_DIFFICULTY_LABELS[playground.difficulty]}</span>
          <span aria-hidden="true">·</span>
          <span>{playgroundAudienceLabel(playground)}</span>
          {duration ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{duration}</span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span>
            {playground.moduleCount}{" "}
            {playground.moduleCount === 1 ? "module" : "modules"}
          </span>
        </p>
      </div>
      <span
        aria-hidden="true"
        className="shrink-0 text-2xl text-muted transition-colors group-hover:text-accent"
      >
        →
      </span>
    </Link>
  );
}

export function PlaygroundsSection({
  projectSlug,
  playgrounds,
  featuredPlayground,
}: {
  projectSlug: string;
  playgrounds: PublicPlaygroundSummary[];
  featuredPlayground?: PublicPlaygroundSummary | undefined;
}) {
  if (playgrounds.length === 0) return null;
  const rest = featuredPlayground
    ? playgrounds.filter((pg) => pg.slug !== featuredPlayground.slug)
    : playgrounds;
  return (
    <section className="mt-16" aria-labelledby="playgrounds-heading">
      <h2
        id="playgrounds-heading"
        className="font-mono text-xs uppercase tracking-[0.22em] text-primary"
      >
        Interactive playgrounds
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Hands-on demos that let you explore this project safely — simulated
        data only, nothing is charged or sent anywhere real.
      </p>
      {rest.length > 0 ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((playground) => (
            <li key={playground.slug} className="h-full">
              <PlaygroundCard
                projectSlug={projectSlug}
                playground={playground}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
