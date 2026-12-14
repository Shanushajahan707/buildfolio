import type {
  ComparisonCategory,
  ComparisonCell,
  ComparisonCellValue,
  ComparisonField,
  ComparisonProjectHeaderDto,
  ComparisonValueStatus,
  ProjectComparisonResponseDto,
} from '../entities/public.dto.js';
import type { Project } from '../entities/project.entity.js';
import type { TechnologyCategory } from '../entities/project.entity.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import { AppError } from '../utils/app-error.js';
import { createTtlCache } from '../utils/ttl-cache.js';

export interface ComparisonDeps {
  projects: ProjectRepository;
  tours?: TourRepository | undefined;
  playgrounds?: PlaygroundRepository | undefined;
  learningPaths?: LearningPathRepository | undefined;
}

const MAX_RESOURCE_TITLES = 6;
const MAX_TECHNOLOGY_ROWS = 12;

// Comparison fans out to three full public-resource listings per request;
// those catalogs change rarely, so cache them briefly. Staleness is bounded
// by the TTL and matches the public Cache-Control window.
const RESOURCE_LIST_CACHE_TTL_MS = 60_000;

type TourList = Awaited<ReturnType<NonNullable<TourRepository['listAllPublic']>>>;
type PlaygroundList = Awaited<
  ReturnType<NonNullable<PlaygroundRepository['listAllPublic']>>
>;
type LearningPathList = Awaited<
  ReturnType<NonNullable<LearningPathRepository['listAllPublic']>>
>;

const toursListCache = createTtlCache<TourList>({
  ttlMs: RESOURCE_LIST_CACHE_TTL_MS,
  maxEntries: 2,
});
const playgroundsListCache = createTtlCache<PlaygroundList>({
  ttlMs: RESOURCE_LIST_CACHE_TTL_MS,
  maxEntries: 2,
});
const learningPathsListCache = createTtlCache<LearningPathList>({
  ttlMs: RESOURCE_LIST_CACHE_TTL_MS,
  maxEntries: 2,
});

/** Test hook — clears the cached public resource listings. */
export function clearComparisonResourceCaches(): void {
  toursListCache.clear();
  playgroundsListCache.clear();
  learningPathsListCache.clear();
}

const STORY_SECTIONS = [
  'journey',
  'timeline',
  'architecture',
  'blocks',
  'metrics',
  'versions',
] as const;

type StorySectionKey = (typeof STORY_SECTIONS)[number];

const TECHNOLOGY_ROW_LABELS: Record<TechnologyCategory, string> = {
  frontend: 'Frontend technologies',
  backend: 'Backend technologies',
  database: 'Database technologies',
  infrastructure: 'Infrastructure & deployment',
  tool: 'Tools & other technologies',
  design: 'Design technologies',
};

const TECHNOLOGY_ROW_ORDER: TechnologyCategory[] = [
  'frontend',
  'backend',
  'database',
  'infrastructure',
  'design',
  'tool',
];

function cell(
  value: ComparisonCellValue,
  status: ComparisonValueStatus = 'available',
): ComparisonCell {
  return { value, status };
}

function available(value: ComparisonCellValue): ComparisonCell {
  return cell(value, 'available');
}

function missing(status: ComparisonValueStatus): ComparisonCell {
  return cell(null, status);
}

function orMissing(value: string, emptyStatus: ComparisonValueStatus): ComparisonCell {
  const trimmed = value.trim();
  return trimmed.length > 0 ? available(trimmed) : missing(emptyStatus);
}

function isoDate(date: Date | null): string | null {
  return date ? date.toISOString() : null;
}

function isStorySectionPresent(
  story: NonNullable<Project['story']>,
  key: StorySectionKey,
): boolean {
  if (story.hiddenSections?.includes(key)) {
    return false;
  }
  switch (key) {
    case 'journey':
      return Object.values(story.journey ?? {}).some(
        (entry) => typeof entry === 'string' && entry.trim().length > 0,
      );
    case 'timeline':
      return (story.timeline?.length ?? 0) > 0;
    case 'architecture':
      return Object.values(story.architecture ?? {}).some((entry) =>
        Array.isArray(entry) ? entry.length > 0 : Boolean(entry),
      );
    case 'blocks':
      return (story.blocks?.length ?? 0) > 0;
    case 'metrics':
      return (story.metrics?.length ?? 0) > 0;
    case 'versions':
      return (story.versions?.length ?? 0) > 0;
  }
}

function publicDocPages(project: Project) {
  const docs = project.documentation;
  if (!docs?.enabled || docs.visibility === 'private') {
    return [];
  }
  return docs.groups
    .flatMap((group) => group.pages)
    .filter((page) => page.status === 'published' && page.visibility !== 'private');
}

function publicDocApiEndpointCount(project: Project): number {
  const docs = project.documentation;
  if (!docs?.enabled || docs.visibility === 'private' || !docs.api?.enabled) {
    return 0;
  }
  return docs.api.endpoints.length;
}

function publicArchitectureDiagrams(project: Project) {
  const profile = project.architecture;
  if (!profile?.enabled || profile.visibility === 'private') {
    return [];
  }
  return profile.diagrams.filter((diagram) => diagram.visibility !== 'private');
}

function architectureStatus(project: Project): {
  status: ComparisonValueStatus;
  hasContent: boolean;
} {
  const profile = project.architecture;
  if (!profile?.enabled) {
    return { status: 'not-applicable', hasContent: false };
  }
  if (profile.visibility === 'private') {
    return { status: 'unavailable', hasContent: false };
  }
  const hasContent = Boolean(
    profile.style ||
      profile.summary?.trim() ||
      profile.description?.trim() ||
      profile.complexity ||
      publicArchitectureDiagrams(project).length > 0,
  );
  return { status: hasContent ? 'available' : 'not-documented', hasContent };
}

function documentationStatus(project: Project): {
  status: ComparisonValueStatus;
  pageCount: number;
} {
  const docs = project.documentation;
  if (!docs?.enabled) {
    return { status: 'not-applicable', pageCount: 0 };
  }
  if (docs.visibility === 'private') {
    return { status: 'unavailable', pageCount: 0 };
  }
  const pageCount = publicDocPages(project).length;
  return {
    status: pageCount > 0 ? 'available' : 'not-documented',
    pageCount,
  };
}

function storySections(project: Project): string[] {
  const story = project.story;
  if (!story) {
    return [];
  }
  return STORY_SECTIONS.filter((key) => isStorySectionPresent(story, key));
}

function storyFeatureCount(project: Project): number {
  return project.story?.blocks?.filter((block) => block.type === 'feature')
    .length ?? 0;
}

function normalizeTechName(name: string): string {
  return name.trim().toLowerCase();
}

function compareFields(
  projects: Project[],
  resources: {
    toursBySlug: Map<string, { slug: string; title: string }[]>;
    playgroundsBySlug: Map<string, { slug: string; title: string }[]>;
    pathsBySlug: Map<string, { slug: string; title: string }[]>;
  },
): ComparisonField[] {
  const fields: ComparisonField[] = [];

  const push = (
    key: string,
    label: string,
    category: ComparisonCategory,
    build: (project: Project) => ComparisonCell,
  ) => {
    const values: Record<string, ComparisonCell> = {};
    for (const project of projects) {
      values[project.slug] = build(project);
    }
    fields.push({ key, label, category, values });
  };

  // ----- overview -----
  push('description', 'Description', 'overview', (p) =>
    orMissing(p.shortDescription, 'not-documented'),
  );
  push('tagline', 'Tagline', 'overview', (p) =>
    orMissing(p.tagline, 'not-documented'),
  );
  push('category', 'Category', 'overview', (p) => available(p.category));
  push('status', 'Status', 'overview', (p) => available(p.status));
  push('featured', 'Featured', 'overview', (p) => available(p.isFeatured));
  push('published-at', 'Published', 'overview', (p) =>
    p.publishedAt ? available(p.publishedAt.toISOString()) : missing('not-documented'),
  );
  push('updated-at', 'Last updated', 'overview', (p) =>
    p.updatedAt ? available(p.updatedAt.toISOString()) : missing('not-documented'),
  );
  push('links', 'External links', 'overview', (p) =>
    p.links.length > 0
      ? available(p.links.map((link) => `${link.label} (${link.kind})`))
      : missing('not-applicable'),
  );

  // ----- technologies -----
  for (const techCategory of TECHNOLOGY_ROW_ORDER) {
    push(
      `technologies-${techCategory}`,
      TECHNOLOGY_ROW_LABELS[techCategory],
      'technologies',
      (p) => {
        const names = [
          ...new Set(
            p.technologies
              .filter((tech) => tech.category === techCategory)
              .map((tech) => tech.name.trim())
              .filter((name) => name.length > 0),
          ),
        ].slice(0, MAX_TECHNOLOGY_ROWS);
        return names.length > 0 ? available(names) : missing('not-documented');
      },
    );
  }

  // ----- architecture -----
  push('architecture-style', 'Architecture style', 'architecture', (p) => {
    const { status } = architectureStatus(p);
    if (status !== 'available') {
      return missing(status);
    }
    return p.architecture?.style
      ? available(p.architecture.style)
      : missing('not-documented');
  });
  push('architecture-complexity', 'Architecture complexity', 'architecture', (p) => {
    const { status } = architectureStatus(p);
    if (status !== 'available') {
      return missing(status);
    }
    return p.architecture?.complexity
      ? available(p.architecture.complexity)
      : missing('not-documented');
  });
  push('architecture-diagrams', 'Architecture diagrams', 'architecture', (p) => {
    const { status } = architectureStatus(p);
    if (status !== 'available') {
      return missing(status);
    }
    const diagrams = publicArchitectureDiagrams(p);
    return diagrams.length > 0
      ? available(diagrams.map((diagram) => diagram.title))
      : missing('not-documented');
  });

  // ----- development -----
  push('development-approach', 'Development approach', 'development', (p) =>
    p.approach ? available(p.approach) : missing('not-documented'),
  );
  push('complexity', 'Project complexity', 'development', (p) =>
    p.complexity ? available(p.complexity) : missing('not-documented'),
  );

  // ----- features -----
  push('documented-features', 'Story feature highlights', 'features', (p) => {
    const count = storyFeatureCount(p);
    return count > 0 ? available(count) : missing('not-documented');
  });

  // ----- resources -----
  push('project-story', 'Project story', 'resources', (p) => {
    if (!p.story) {
      return missing('not-documented');
    }
    const sections = storySections(p);
    return sections.length > 0 ? available(sections) : missing('not-documented');
  });
  push('story-metrics', 'Story metrics', 'project-story', (p) => {
    if (!p.story) {
      return missing('not-documented');
    }
    const count = p.story.metrics?.length ?? 0;
    return count > 0 ? available(count) : missing('not-documented');
  });
  push('story-versions', 'Story versions', 'project-story', (p) => {
    if (!p.story) {
      return missing('not-documented');
    }
    const count = p.story.versions?.length ?? 0;
    return count > 0 ? available(count) : missing('not-documented');
  });

  push('documentation', 'Documentation', 'resources', (p) => {
    const { status, pageCount } = documentationStatus(p);
    if (status !== 'available') {
      return missing(status);
    }
    const apiCount = publicDocApiEndpointCount(p);
    const parts = [`${pageCount} page${pageCount === 1 ? '' : 's'}`];
    if (apiCount > 0) {
      parts.push(`${apiCount} API endpoint${apiCount === 1 ? '' : 's'}`);
    }
    return available(parts.join(' · '));
  });
  push('guided-tours', 'Guided tours', 'resources', (p) => {
    const tours = resources.toursBySlug.get(p.slug) ?? [];
    return tours.length > 0
      ? available(tours.map((tour) => tour.title))
      : missing('not-documented');
  });
  push('playgrounds', 'Playgrounds', 'resources', (p) => {
    const playgrounds = resources.playgroundsBySlug.get(p.slug) ?? [];
    return playgrounds.length > 0
      ? available(playgrounds.map((playground) => playground.title))
      : missing('not-documented');
  });
  push('learning-paths', 'Learning paths', 'resources', (p) => {
    const paths = resources.pathsBySlug.get(p.slug) ?? [];
    return paths.length > 0
      ? available(paths.map((path) => path.title))
      : missing('not-documented');
  });

  return fields;
}

function computeTechnologies(projects: Project[]): {
  sharedTechnologies: string[];
  uniqueTechnologies: Record<string, string[]>;
} {
  const usage = new Map<string, { display: string; slugs: Set<string> }>();
  for (const project of projects) {
    const seenForProject = new Set<string>();
    for (const tech of project.technologies) {
      const normalized = normalizeTechName(tech.name);
      if (!normalized || seenForProject.has(normalized)) {
        continue;
      }
      seenForProject.add(normalized);
      const entry = usage.get(normalized) ?? { display: tech.name.trim(), slugs: new Set<string>() };
      entry.slugs.add(project.slug);
      usage.set(normalized, entry);
    }
  }

  const shared: string[] = [];
  const unique: Record<string, string[]> = {};
  for (const project of projects) {
    unique[project.slug] = [];
  }
  for (const { display, slugs } of usage.values()) {
    if (slugs.size >= 2) {
      shared.push(display);
    } else {
      const slug = [...slugs][0];
      if (slug) {
        unique[slug]?.push(display);
      }
    }
  }
  const byName = (a: string, b: string) => a.localeCompare(b);
  shared.sort(byName);
  for (const slug of Object.keys(unique)) {
    unique[slug]?.sort(byName);
  }
  return { sharedTechnologies: shared, uniqueTechnologies: unique };
}

function projectHeader(project: Project): ComparisonProjectHeaderDto {
  return {
    slug: project.slug,
    title: project.title,
    tagline: project.tagline,
    category: project.category,
    status: project.status,
    accentColor: project.accentColor,
    isFeatured: project.isFeatured,
    publishedAt: isoDate(project.publishedAt),
    updatedAt: isoDate(project.updatedAt),
    technologies: project.technologies,
    links: project.links,
    href: `/projects/${project.slug}`,
  };
}

function learningPathProjectSlugs(path: {
  sections: { items: { resource: unknown }[] }[];
}): Set<string> {
  const slugs = new Set<string>();
  for (const section of path.sections) {
    for (const item of section.items) {
      const resource = item.resource as { projectSlug?: unknown } | null;
      if (
        resource &&
        typeof resource === 'object' &&
        typeof resource.projectSlug === 'string' &&
        resource.projectSlug.length > 0
      ) {
        slugs.add(resource.projectSlug);
      }
    }
  }
  return slugs;
}

/**
 * Resolve a structured, honest comparison for 2–4 published public projects.
 * Only public projects are returned; missing/unpublished slugs are reported
 * in `missingSlugs` instead of failing the whole request.
 */
export async function getProjectComparison(
  deps: ComparisonDeps,
  slugs: string[],
): Promise<ProjectComparisonResponseDto> {
  const uniqueSlugs = [...new Set(slugs)];
  const projects = await deps.projects.findPublishedBySlugs(uniqueSlugs);
  const bySlug = new Map(projects.map((project) => [project.slug, project]));
  const ordered = uniqueSlugs
    .map((slug) => bySlug.get(slug))
    .filter((project): project is Project => project !== undefined);

  if (ordered.length === 0) {
    throw new AppError(404, 'No matching public projects found', 'PROJECT_NOT_FOUND');
  }

  const slugSet = new Set(ordered.map((project) => project.slug));

  const cachedTours = toursListCache.get('all');
  const cachedPlaygrounds = playgroundsListCache.get('all');
  const cachedLearningPaths = learningPathsListCache.get('all');
  const [tours, playgrounds, learningPaths] = await Promise.all([
    cachedTours ??
      (deps.tours
        ? deps.tours.listAllPublic().then((list) => {
            toursListCache.set('all', list);
            return list;
          })
        : Promise.resolve([] as TourList)),
    cachedPlaygrounds ??
      (deps.playgrounds
        ? deps.playgrounds.listAllPublic().then((list) => {
            playgroundsListCache.set('all', list);
            return list;
          })
        : Promise.resolve([] as PlaygroundList)),
    cachedLearningPaths ??
      (deps.learningPaths
        ? deps.learningPaths.listAllPublic().then((list) => {
            learningPathsListCache.set('all', list);
            return list;
          })
        : Promise.resolve([] as LearningPathList)),
  ]);

  const toursBySlug = new Map<string, { slug: string; title: string }[]>();
  for (const tour of tours) {
    if (!slugSet.has(tour.projectSlug)) continue;
    const list = toursBySlug.get(tour.projectSlug) ?? [];
    list.push({ slug: tour.slug, title: tour.title });
    toursBySlug.set(tour.projectSlug, list);
  }

  const playgroundsBySlug = new Map<string, { slug: string; title: string }[]>();
  for (const playground of playgrounds) {
    if (!slugSet.has(playground.projectSlug)) continue;
    const list = playgroundsBySlug.get(playground.projectSlug) ?? [];
    list.push({ slug: playground.slug, title: playground.title });
    playgroundsBySlug.set(playground.projectSlug, list);
  }

  const pathsBySlug = new Map<string, { slug: string; title: string }[]>();
  for (const path of learningPaths) {
    for (const slug of learningPathProjectSlugs(path)) {
      if (!slugSet.has(slug)) continue;
      const list = pathsBySlug.get(slug) ?? [];
      list.push({ slug: path.slug, title: path.title });
      pathsBySlug.set(slug, list);
    }
  }

  for (const list of [...toursBySlug.values(), ...playgroundsBySlug.values(), ...pathsBySlug.values()]) {
    list.sort((a, b) => a.title.localeCompare(b.title));
    if (list.length > MAX_RESOURCE_TITLES) {
      list.length = MAX_RESOURCE_TITLES;
    }
  }

  const { sharedTechnologies, uniqueTechnologies } = computeTechnologies(ordered);

  return {
    projects: ordered.map(projectHeader),
    fields: compareFields(ordered, { toursBySlug, playgroundsBySlug, pathsBySlug }),
    sharedTechnologies,
    uniqueTechnologies,
    missingSlugs: uniqueSlugs.filter((slug) => !bySlug.has(slug)),
    generatedAt: new Date().toISOString(),
  };
}
