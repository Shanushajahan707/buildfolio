import type {
  MilestoneStatus,
  ProjectArchitecture,
  ProjectGalleryItem,
  ProjectJourney,
  ProjectMetric,
  ProjectMilestone,
  ProjectStory,
  ProjectVersion,
  StorySectionKey,
} from "@/types/project";
import { StoryBlocks } from "./story-blocks";

const DEFAULT_SECTION_ORDER: StorySectionKey[] = [
  "journey",
  "timeline",
  "architecture",
  "blocks",
  "metrics",
  "versions",
];

const SECTION_LABELS: Record<StorySectionKey, string> = {
  journey: "Development journey",
  timeline: "Development timeline",
  architecture: "Technical architecture",
  blocks: "Inside the build",
  metrics: "By the numbers",
  versions: "Version history",
};

const JOURNEY_FIELDS: { key: keyof ProjectJourney; label: string }[] = [
  { key: "inspiration", label: "What inspired this project?" },
  { key: "problem", label: "What problem does it solve?" },
  { key: "technologyChoice", label: "Why this technology?" },
  { key: "approach", label: "How I approached development" },
  { key: "challenges", label: "Biggest challenges" },
  { key: "solutions", label: "How I solved them" },
  { key: "learnings", label: "What I learned" },
  { key: "improvements", label: "What I'd improve next time" },
];

const ARCHITECTURE_FIELDS: { key: keyof Omit<ProjectArchitecture, "diagrams">; label: string }[] = [
  { key: "overview", label: "Architecture overview" },
  { key: "frontend", label: "Frontend" },
  { key: "backend", label: "Backend" },
  { key: "database", label: "Database design" },
  { key: "authentication", label: "Authentication flow" },
  { key: "apiCommunication", label: "API communication" },
  { key: "integrations", label: "Third-party integrations" },
  { key: "deployment", label: "Deployment" },
];

const MILESTONE_CATEGORY_LABELS: Record<string, string> = {
  idea: "Idea",
  research: "Research",
  design: "Design",
  backend: "Backend",
  frontend: "Frontend",
  testing: "Testing",
  deployment: "Deployment",
  update: "Update",
  other: "Other",
};

const STATUS_STYLES: Record<MilestoneStatus, string> = {
  completed: "border-emerald-400/40 text-emerald-300",
  "in-progress": "border-amber-400/40 text-amber-300",
  planned: "border-border text-muted",
};

function hasJourney(journey: ProjectJourney | undefined): boolean {
  return !!journey && JOURNEY_FIELDS.some(({ key }) => journey[key]?.trim());
}

function hasArchitecture(architecture: ProjectArchitecture | undefined): boolean {
  return (
    !!architecture &&
    (ARCHITECTURE_FIELDS.some(({ key }) => architecture[key]?.trim()) ||
      (architecture.diagrams?.length ?? 0) > 0)
  );
}

function hasBlocks(blocks: ProjectStory["blocks"]): boolean {
  return (blocks?.length ?? 0) > 0;
}

function hasMetrics(metrics: ProjectMetric[] | undefined): boolean {
  return (metrics?.length ?? 0) > 0;
}

function hasVersions(versions: ProjectVersion[] | undefined): boolean {
  return (versions?.length ?? 0) > 0;
}

function hasTimeline(timeline: ProjectMilestone[] | undefined): boolean {
  return (timeline?.length ?? 0) > 0;
}

function SectionShell({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function JourneySection({ journey }: { journey: ProjectJourney }) {
  const entries = JOURNEY_FIELDS.filter(({ key }) => journey[key]?.trim());
  if (entries.length === 0) return null;
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {entries.map(({ key, label }) => (
        <div
          key={key}
          className="rounded-3xl border border-border bg-surface/70 p-6"
        >
          <dt className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
            {label}
          </dt>
          <dd className="mt-3 text-base leading-8 text-foreground whitespace-pre-line">
            {journey[key]}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function TimelineSection({ timeline }: { timeline: ProjectMilestone[] }) {
  const sorted = [...timeline].sort((a, b) => {
    const da = a.date ?? "9999";
    const db = b.date ?? "9999";
    return da.localeCompare(db);
  });
  return (
    <ol className="relative space-y-10 border-l border-border pl-8">
      {sorted.map((milestone) => (
        <li key={milestone.id} className="relative">
          <span
            className="absolute -left-[41px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-accent bg-background"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center gap-2">
            {milestone.date ? (
              <time
                dateTime={milestone.date}
                className="font-mono text-xs uppercase tracking-[0.16em] text-muted"
              >
                {milestone.date.slice(0, 10)}
              </time>
            ) : null}
            <span className="rounded-full border border-border px-3 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              {MILESTONE_CATEGORY_LABELS[milestone.category] ?? milestone.category}
            </span>
            <span
              className={`rounded-full border px-3 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em] ${STATUS_STYLES[milestone.status]}`}
            >
              {milestone.status.replace("-", " ")}
            </span>
          </div>
          <h3 className="mt-3 font-display text-xl text-foreground">
            {milestone.title}
          </h3>
          {milestone.description ? (
            <p className="mt-2 max-w-3xl text-base leading-8 text-muted whitespace-pre-line">
              {milestone.description}
            </p>
          ) : null}
          {milestone.technologies && milestone.technologies.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {milestone.technologies.map((tech) => (
                <span
                  key={tech.name}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted"
                >
                  {tech.name}
                </span>
              ))}
            </div>
          ) : null}
          {milestone.images && milestone.images.length > 0 ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {milestone.images.map((image, index) => (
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
          ) : null}
          {milestone.links && milestone.links.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-3">
              {milestone.links.map((link) => (
                <li key={`${milestone.id}-${link.url}`}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function ArchitectureSection({ architecture }: { architecture: ProjectArchitecture }) {
  const entries = ARCHITECTURE_FIELDS.filter(({ key }) => architecture[key]?.trim());
  const diagrams = architecture.diagrams ?? [];
  return (
    <div className="space-y-8">
      {entries.length > 0 ? (
        <dl className="grid gap-4 sm:grid-cols-2">
          {entries.map(({ key, label }) => (
            <div
              key={key}
              className="rounded-3xl border border-border bg-surface/70 p-6"
            >
              <dt className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
                {label}
              </dt>
              <dd className="mt-3 text-base leading-8 text-foreground whitespace-pre-line">
                {architecture[key]}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {diagrams.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {diagrams.map((image: ProjectGalleryItem, index: number) => (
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
      ) : null}
    </div>
  );
}

function MetricsSection({ metrics }: { metrics: ProjectMetric[] }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {metrics.map((metric) => (
        <div
          key={metric.id}
          className="rounded-3xl border border-border bg-surface/70 p-6"
        >
          <dt className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
            {metric.label}
          </dt>
          <dd className="mt-3 font-display text-3xl text-foreground">
            {metric.value}
          </dd>
          {metric.description ? (
            <dd className="mt-2 text-sm leading-7 text-muted">
              {metric.description}
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

function VersionList({ versions }: { versions: ProjectVersion[] }) {
  const sorted = [...versions].sort((a, b) => {
    const da = a.releaseDate ?? "";
    const db = b.releaseDate ?? "";
    return db.localeCompare(da);
  });
  const changelogGroups: {
    key: "features" | "improvements" | "bugFixes";
    title: string;
  }[] = [
    { key: "features", title: "New features" },
    { key: "improvements", title: "Improvements" },
    { key: "bugFixes", title: "Bug fixes" },
  ];
  return (
    <ol className="space-y-8">
      {sorted.map((version) => (
        <li
          key={version.id}
          className="rounded-3xl border border-border bg-surface/70 p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-accent/50 px-3 py-1 font-mono text-xs text-accent">
              v{version.version}
            </span>
            {version.releaseDate ? (
              <time
                dateTime={version.releaseDate}
                className="font-mono text-xs uppercase tracking-[0.16em] text-muted"
              >
                {version.releaseDate.slice(0, 10)}
              </time>
            ) : null}
          </div>
          <h3 className="mt-3 font-display text-xl text-foreground">
            {version.title}
          </h3>
          {version.description ? (
            <p className="mt-2 max-w-3xl text-base leading-8 text-muted whitespace-pre-line">
              {version.description}
            </p>
          ) : null}
          {changelogGroups.map(({ key, title }) => {
            const items = version[key];
            if (!items || items.length === 0) return null;
            return (
              <div key={key} className="mt-4">
                <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
                  {title}
                </h4>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-8 text-muted">
                  {items.map((item, index) => (
                    <li key={`${version.id}-${key}-${index}`}>{item}</li>
                  ))}
                </ul>
              </div>
            );
          })}
          {version.media && version.media.length > 0 ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {version.media.map((image, index) => (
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
          ) : null}
        </li>
      ))}
    </ol>
  );
}

export function ProjectStoryView({ story }: { story: ProjectStory }) {
  const hidden = new Set(story.hiddenSections ?? []);
  const order = story.sectionOrder?.length
    ? [...story.sectionOrder, ...DEFAULT_SECTION_ORDER.filter((key) => !story.sectionOrder?.includes(key))]
    : DEFAULT_SECTION_ORDER;

  const hasContent: Record<StorySectionKey, boolean> = {
    journey: hasJourney(story.journey),
    timeline: hasTimeline(story.timeline),
    architecture: hasArchitecture(story.architecture),
    blocks: hasBlocks(story.blocks),
    metrics: hasMetrics(story.metrics),
    versions: hasVersions(story.versions),
  };

  const visible = order.filter((key) => hasContent[key] && !hidden.has(key));
  if (visible.length === 0) return null;

  const renderSection = (key: StorySectionKey) => {
    switch (key) {
      case "journey":
        return story.journey ? <JourneySection journey={story.journey} /> : null;
      case "timeline":
        return story.timeline ? <TimelineSection timeline={story.timeline} /> : null;
      case "architecture":
        return story.architecture ? (
          <ArchitectureSection architecture={story.architecture} />
        ) : null;
      case "blocks":
        return story.blocks ? <StoryBlocks blocks={story.blocks} /> : null;
      case "metrics":
        return story.metrics ? <MetricsSection metrics={story.metrics} /> : null;
      case "versions":
        return story.versions ? <VersionList versions={story.versions} /> : null;
      default:
        return null;
    }
  };

  return (
    <div className="mt-20">
      <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
        Case study
      </h2>
      <nav aria-label="Case study sections" className="mt-4">
        <ul className="flex flex-wrap gap-2">
          {visible.map((key) => (
            <li key={key}>
              <a
                href={`#story-${key}`}
                className="inline-flex items-center rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
              >
                {SECTION_LABELS[key]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-12 space-y-20">
        {visible.map((key) => (
          <SectionShell key={key} id={`story-${key}`} title={SECTION_LABELS[key]}>
            {renderSection(key)}
          </SectionShell>
        ))}
      </div>
    </div>
  );
}
