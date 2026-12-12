import { getLearningPathRelated } from "@/lib/discovery-api";
import { RecommendedPathCard } from "./RecommendedPathCard";
import { RecommendedProjectCard } from "./RecommendedProjectCard";

const MAX_PATHS = 3;
const MAX_PROJECTS = 3;

/** Related learning paths and projects for a learning-path detail page. */
export async function LearningPathRelatedSection({ slug }: { slug: string }) {
  const related = await getLearningPathRelated(slug);
  if (!related) return null;

  const paths = related.relatedPaths.slice(0, MAX_PATHS);
  const projects = related.projects.slice(0, MAX_PROJECTS);
  if (paths.length === 0 && projects.length === 0) return null;

  return (
    <section className="mt-16" aria-label="Related learning">
      <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
        Keep learning
      </h2>
      <div className="mt-5 grid gap-8 lg:grid-cols-2">
        {paths.length > 0 ? (
          <div>
            <h3 className="text-sm font-medium text-foreground">
              Related learning paths
            </h3>
            <ul className="mt-3 space-y-3">
              {paths.map((path, index) => (
                <li key={path.slug}>
                  <RecommendedPathCard
                    path={path}
                    position={index + 1}
                    recommendationType="related"
                    section="learning-path-related"
                    sourceResourceType="learning-path"
                    sourceResourceSlug={slug}
                  />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {projects.length > 0 ? (
          <div>
            <h3 className="text-sm font-medium text-foreground">
              Projects to explore
            </h3>
            <ul className="mt-3 space-y-3">
              {projects.map((project, index) => (
                <li key={project.id}>
                  <RecommendedProjectCard
                    project={project}
                    position={index + 1}
                    recommendationType="related"
                    section="learning-path-related"
                    sourceResourceType="learning-path"
                    sourceResourceSlug={slug}
                  />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
