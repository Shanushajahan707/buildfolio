import type { ProjectSection, PublicProjectAnswer } from "@/types/project";

function SectionHeading({ title }: { title?: string }) {
  if (!title) return null;
  return (
    <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
      {title}
    </h3>
  );
}

function SectionBody({ section }: { section: ProjectSection }) {
  if (!section.body) return null;
  return (
    <p className="mt-3 max-w-3xl text-base leading-8 text-muted whitespace-pre-line">
      {section.body}
    </p>
  );
}

function ProjectSectionBlock({ section }: { section: ProjectSection }) {
  switch (section.type) {
    case "rich-text":
    case "custom":
      return (
        <div className="rounded-3xl border border-border bg-surface/70 p-6 sm:p-8">
          <SectionHeading title={section.title} />
          <SectionBody section={section} />
        </div>
      );
    case "quote":
      return (
        <blockquote className="border-l-2 border-accent/60 pl-6">
          {section.title ? (
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              {section.title}
            </p>
          ) : null}
          <p className="mt-3 max-w-3xl text-xl leading-8 text-foreground">
            “{section.body}”
          </p>
        </blockquote>
      );
    case "links":
      if (!section.links?.length) return null;
      return (
        <div className="rounded-3xl border border-border bg-surface/70 p-6 sm:p-8">
          <SectionHeading title={section.title ?? "Links"} />
          <ul className="mt-4 space-y-3">
            {section.links.map((link) => (
              <li key={`${section.id}-${link.url}`}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      );
    case "gallery":
      if (!section.images?.length) return null;
      return (
        <div className="rounded-3xl border border-border bg-surface/70 p-6 sm:p-8">
          <SectionHeading title={section.title ?? "Gallery"} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {section.images.map((image) => (
              <figure key={`${section.id}-${image.url}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  alt={image.alt}
                  loading="lazy"
                  decoding="async"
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
        </div>
      );
    default:
      return null;
  }
}

export function ProjectSections({ sections }: { sections: ProjectSection[] }) {
  const visible = sections.filter(
    (section) =>
      section.type !== "links" || (section.links?.length ?? 0) > 0,
  ).filter(
    (section) =>
      section.type !== "gallery" || (section.images?.length ?? 0) > 0,
  );
  if (visible.length === 0) return null;

  return (
    <div className="mt-16 space-y-10">
      {visible.map((section) => (
        <ProjectSectionBlock key={section.id} section={section} />
      ))}
    </div>
  );
}

export function ProjectAnswers({
  answers,
}: {
  answers: PublicProjectAnswer[];
}) {
  if (answers.length === 0) return null;

  return (
    <section className="mt-16">
      <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
        Questions &amp; answers
      </h2>
      <dl className="mt-6 space-y-8">
        {answers.map((answer) => (
          <div
            key={answer.questionKey}
            className="rounded-3xl border border-border bg-surface/70 p-6"
          >
            <dt className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
              {answer.label}
            </dt>
            <dd className="mt-3 max-w-3xl text-base leading-8 text-foreground">
              {answer.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
