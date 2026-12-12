import { getProjectDiscovery } from "@/lib/discovery-api";
import { RecommendedPathCard } from "./RecommendedPathCard";
import { RecommendedResourceCard } from "./RecommendedResourceCard";

const MAX_PATHS = 3;
const MAX_RESOURCES = 6;

/**
 * "Keep exploring" block for project detail pages. Surfaces recommended
 * learning paths and cross-project resources resolved by the backend
 * discovery endpoint (public resources only, with reasons).
 */
export async function ProjectKeepExploring({ slug }: { slug: string }) {
  const discovery = await getProjectDiscovery(slug);
  if (!discovery) return null;

  const paths = discovery.resources.learningPaths.slice(0, MAX_PATHS);
  const docResource = discovery.resources.documentation
    ? [{
        type: "documentation" as const,
        slug: null,
        title: discovery.resources.documentation.title ?? "Documentation",
        description: null,
        href: discovery.resources.documentation.href,
      }]
    : [];
  const archResource = discovery.resources.architecture
    ? [{
        type: "architecture" as const,
        slug: null,
        title: discovery.resources.architecture.title ?? "Architecture",
        description: null,
        href: discovery.resources.architecture.href,
      }]
    : [];
  const tourResources = discovery.resources.tours.map((tour) => ({
    type: "guided-tour" as const,
    slug: tour.slug,
    title: tour.title,
    description: tour.subtitle,
    href: tour.href,
  }));
  const playgroundResources = discovery.resources.playgrounds.map((pg) => ({
    type: "playground" as const,
    slug: pg.slug,
    title: pg.title,
    description: pg.subtitle,
    href: pg.href,
  }));
  const resources = [...docResource, ...archResource, ...tourResources, ...playgroundResources].slice(0, MAX_RESOURCES);

  if (paths.length === 0 && resources.length === 0) return null;

  return (
    <section className="mt-16" aria-label="Keep exploring">
      <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
        Keep exploring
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
                    path={{
                      slug: path.slug,
                      title: path.title,
                      subtitle: path.subtitle,
                      description: null,
                      coverImage: null,
                      category: null,
                      difficulty: path.difficulty,
                      audience: "general",
                      audienceLabel: null,
                      estimatedDurationMinutes: null,
                      tags: [],
                      featured: false,
                      publishedAt: null,
                      reasons: [],
                      href: `/learning-paths/${path.slug}`,
                    }}
                    position={index + 1}
                    recommendationType="related"
                    section="project-related"
                    sourceResourceType="project"
                    sourceResourceSlug={slug}
                  />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {resources.length > 0 ? (
          <div>
            <h3 className="text-sm font-medium text-foreground">
              More ways to explore
            </h3>
            <ul className="mt-3 space-y-3">
              {resources.map((resource, index) => (
                <RecommendedResourceCard
                  key={`${resource.type}-${resource.slug ?? resource.href}`}
                  resource={{
                    type: resource.type,
                    projectSlug: slug,
                    projectTitle: "",
                    slug: resource.slug ?? null,
                    title: resource.title,
                    description: resource.description ?? null,
                    href: resource.href,
                    reasons: [],
                  }}
                  position={index + 1}
                  recommendationType="related"
                  section="project-related"
                />
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
