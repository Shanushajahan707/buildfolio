import { ProjectListItem } from "@/components/projects/ProjectListItem";
import { TrackProjectClick } from "@/components/analytics/TrackProjectClick";
import type { RelatedProject } from "@/types/project";

export function RelatedProjects({
  items,
  sourceSlug,
}: {
  items: RelatedProject[];
  sourceSlug?: string;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="mt-16">
      <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
        Related projects
      </h2>
      <p className="mt-2 text-sm text-muted">
        Suggestions based on shared technologies, categories, and project
        metadata.
      </p>
      <div className="mt-6 grid gap-4">
        {items.map((project, index) => (
          <div key={project.id}>
            {project.sharedTechnologies.length > 0 ? (
              <p className="mb-1.5 pl-4 text-xs text-muted">
                Shared:{" "}
                {project.sharedTechnologies.slice(0, 4).join(", ")}
                {project.sharedTechnologies.length > 4
                  ? ` +${project.sharedTechnologies.length - 4}`
                  : ""}
              </p>
            ) : null}
            <TrackProjectClick context="related" sourceSlug={sourceSlug}>
              <ProjectListItem project={project} index={index + 1} />
            </TrackProjectClick>
          </div>
        ))}
      </div>
    </section>
  );
}
