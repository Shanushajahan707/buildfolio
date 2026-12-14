import Link from "next/link";
import type { PublicTourSummary } from "@/types/tour";

export const TOUR_DIFFICULTY_LABELS: Record<PublicTourSummary["difficulty"], string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const TOUR_AUDIENCE_LABELS: Record<PublicTourSummary["audience"], string> = {
  general: "General",
  developer: "Developer",
  technical: "Technical",
  recruiter: "Recruiter",
  custom: "Custom",
};

export function tourAudienceLabel(tour: PublicTourSummary): string {
  if (tour.audience === "custom" && tour.audienceLabel) {
    return tour.audienceLabel;
  }
  return TOUR_AUDIENCE_LABELS[tour.audience];
}

export function formatTourDuration(minutes: number | null): string | null {
  if (minutes === null || minutes <= 0) return null;
  if (minutes < 60) return `~${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `~${hours}h` : `~${hours}h ${rest}m`;
}

function TourMeta({ tour }: { tour: PublicTourSummary }) {
  const duration = formatTourDuration(tour.estimatedDurationMinutes);
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
      <span>{TOUR_DIFFICULTY_LABELS[tour.difficulty]}</span>
      <span aria-hidden="true">·</span>
      <span>{tourAudienceLabel(tour)}</span>
      {duration ? (
        <>
          <span aria-hidden="true">·</span>
          <span>{duration}</span>
        </>
      ) : null}
      <span aria-hidden="true">·</span>
      <span>
        {tour.stepCount} {tour.stepCount === 1 ? "step" : "steps"}
      </span>
    </p>
  );
}

export function TourCard({
  projectSlug,
  tour,
}: {
  projectSlug: string;
  tour: PublicTourSummary;
}) {
  const href = `/projects/${projectSlug}/tours/${tour.slug}`;
  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface/70 transition-colors hover:border-accent"
    >
      {tour.coverImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tour.coverImage.url}
          alt={tour.coverImage.alt}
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
              d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"
            />
          </svg>
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-medium text-foreground transition-colors group-hover:text-accent">
          {tour.title}
        </h3>
        {tour.subtitle ? (
          <p className="mt-1 text-sm text-muted">{tour.subtitle}</p>
        ) : null}
        {tour.description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
            {tour.description}
          </p>
        ) : null}
        <div className="mt-auto pt-4">
          <TourMeta tour={tour} />
          <span className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-accent">
            Start tour
            <span aria-hidden="true">→</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

export function FeaturedTourCard({
  projectSlug,
  tour,
}: {
  projectSlug: string;
  tour: PublicTourSummary;
}) {
  const href = `/projects/${projectSlug}/tours/${tour.slug}`;
  return (
    <Link
      href={href}
      className="group mt-4 flex flex-col gap-5 rounded-2xl border border-accent/40 bg-surface/70 p-6 transition-colors hover:border-accent sm:flex-row sm:items-center"
    >
      {tour.coverImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tour.coverImage.url}
          alt={tour.coverImage.alt}
          className="h-32 w-full shrink-0 rounded-xl object-cover sm:w-48"
          loading="lazy" decoding="async"
        />
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
          Featured guided tour
        </p>
        <h3 className="mt-2 text-xl font-medium text-foreground transition-colors group-hover:text-accent">
          {tour.title}
        </h3>
        {tour.subtitle ? (
          <p className="mt-1 text-sm text-muted">{tour.subtitle}</p>
        ) : null}
        {tour.description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
            {tour.description}
          </p>
        ) : null}
        <TourMeta tour={tour} />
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

export function ToursSection({
  projectSlug,
  tours,
  featuredTour,
}: {
  projectSlug: string;
  tours: PublicTourSummary[];
  featuredTour?: PublicTourSummary | undefined;
}) {
  if (tours.length === 0) return null;
  const rest = featuredTour
    ? tours.filter((tour) => tour.slug !== featuredTour.slug)
    : tours;
  return (
    <section className="mt-16" aria-labelledby="guided-tours-heading">
      <h2
        id="guided-tours-heading"
        className="font-mono text-xs uppercase tracking-[0.22em] text-primary"
      >
        Guided tours
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Step-by-step walkthroughs that connect this project&apos;s story,
        documentation, architecture, APIs, and live status.
      </p>
      {rest.length > 0 ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((tour) => (
            <li key={tour.slug} className="h-full">
              <TourCard projectSlug={projectSlug} tour={tour} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
