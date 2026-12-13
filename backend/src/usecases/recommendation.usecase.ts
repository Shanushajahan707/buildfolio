import type {
  DiscoveryMetadataDto,
  DiscoveryRecommendationsDto,
  LearningPathRelatedDto,
  ProjectDiscoveryDto,
  ProjectDiscoveryResourcesDto,
  RecommendedLearningPathDto,
  RecommendedProjectDto,
  RecommendedResourceDto,
  RecommendationReasonDto,
} from '../entities/public.dto.js';
import {
  DEFAULT_DISCOVERY_LIMITS,
  DEFAULT_RECOMMENDATION_WEIGHTS,
  DISCOVERY_CONTENT_TYPES,
  DISCOVERY_DIFFICULTY_LEVELS,
  DISCOVERY_LIMITS,
  hasDiscoveryPreferences,
  type DiscoveryConfig,
  type DiscoveryOverride,
  type RecommendationReason,
  type RecommendationReasonCode,
  type RecommendationWeights,
  type VisitorDiscoveryPreferences,
} from '../entities/recommendation.entity.js';
import type { LearningPath } from '../entities/learning-path.entity.js';
import type { Project } from '../entities/project.entity.js';
import type { ProjectPlayground } from '../entities/playground.entity.js';
import type { ProjectTour } from '../entities/tour.entity.js';
import type { DiscoveryRepository } from '../repositories/discovery.repository.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type {
  ContinueExploringQuery,
  DiscoveryPreferencesInput,
  RecommendationsRequest,
} from '../validators/index.js';
import { AppError } from '../utils/app-error.js';
import { toPublicProjectSummary } from './mappers.js';

export interface RecommendationDeps {
  projects: ProjectRepository;
  learningPaths: LearningPathRepository;
  tours: TourRepository;
  playgrounds: PlaygroundRepository;
  discovery?: DiscoveryRepository;
}

interface EngineConfig {
  weights: RecommendationWeights;
  limits: DiscoveryConfig['limits'];
  overrides: Map<string, DiscoveryOverride>;
}

interface EngineData {
  projects: Project[];
  learningPaths: LearningPath[];
  tours: ProjectTour[];
  playgrounds: ProjectPlayground[];
}

const RELATED_PROJECT_MIN = 3;
const RELATED_PROJECT_MAX = 6;
const RESOURCE_PROJECTS_SCANNED = 4;
const TOURS_PER_PROJECT = 2;
const PLAYGROUNDS_PER_PROJECT = 2;

function overrideKey(
  type: 'project' | 'learning-path',
  slug: string,
): string {
  return `${type}:${slug}`;
}

async function loadEngineConfig(deps: RecommendationDeps): Promise<EngineConfig> {
  const [config, overrides] = await Promise.all([
    deps.discovery?.getConfig() ?? Promise.resolve(null),
    deps.discovery?.listOverrides() ?? Promise.resolve([]),
  ]);
  return {
    weights: config?.weights ?? DEFAULT_RECOMMENDATION_WEIGHTS,
    limits: config?.limits ?? DEFAULT_DISCOVERY_LIMITS,
    overrides: new Map(
      overrides.map((override) => [
        overrideKey(override.resourceType, override.slug),
        override,
      ]),
    ),
  };
}

async function loadEngineData(deps: RecommendationDeps): Promise<EngineData> {
  const [projects, learningPaths, tours, playgrounds] = await Promise.all([
    deps.projects.listPublishedForScoring(),
    deps.learningPaths.listAllPublic(200),
    deps.tours.listAllPublic(200),
    deps.playgrounds.listAllPublic(200),
  ]);
  return { projects, learningPaths, tours, playgrounds };
}

function dedupeCaseInsensitive(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const trimmed = value.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function dedupeEnum<T extends string>(values: T[]): T[] {
  return [...new Set(values)];
}

export function normalizePreferences(
  input: DiscoveryPreferencesInput,
): VisitorDiscoveryPreferences {
  return {
    version: input.version,
    interests: {
      technologies: dedupeCaseInsensitive(input.interests.technologies).slice(
        0,
        DISCOVERY_LIMITS.maxTechnologies,
      ),
      categories: dedupeEnum(input.interests.categories).slice(
        0,
        DISCOVERY_LIMITS.maxCategories,
      ),
      developmentApproaches: dedupeEnum(
        input.interests.developmentApproaches,
      ).slice(0, DISCOVERY_LIMITS.maxDevelopmentApproaches),
      difficultyLevels: dedupeEnum(input.interests.difficultyLevels).slice(
        0,
        DISCOVERY_LIMITS.maxDifficultyLevels,
      ),
      topics: dedupeCaseInsensitive(input.interests.topics).slice(
        0,
        DISCOVERY_LIMITS.maxTopics,
      ),
    },
    preferredContentTypes: dedupeEnum(input.preferredContentTypes).slice(
      0,
      DISCOVERY_LIMITS.maxContentTypes,
    ),
    excludedProjectIds: [...new Set(input.excludedProjectIds)].slice(
      0,
      DISCOVERY_LIMITS.maxExcludedProjectIds,
    ),
    updatedAt: input.updatedAt ?? new Date().toISOString(),
  };
}

function lowerSet(values: string[]): Set<string> {
  return new Set(values.map((value) => value.toLowerCase()));
}

function humanize(value: string): string {
  return value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function reason(
  code: RecommendationReasonCode,
  label: string,
): RecommendationReason {
  return { code, label };
}

interface ScoredProject {
  project: Project;
  score: number;
  reasons: RecommendationReason[];
}

function scoreProject(
  project: Project,
  prefs: VisitorDiscoveryPreferences,
  weights: RecommendationWeights,
  relatedProjectSlugs: Set<string>,
  includeRelatedBoost: boolean,
): ScoredProject {
  let score = 0;
  const reasons: RecommendationReason[] = [];

  const techSelection = lowerSet(prefs.interests.technologies);
  if (techSelection.size > 0) {
    const matched = project.technologies.filter((tech) =>
      techSelection.has(tech.name.toLowerCase()),
    );
    if (matched.length > 0) {
      const ratio = Math.min(matched.length, techSelection.size) / techSelection.size;
      score += weights.technology * ratio;
      reasons.push(
        reason(
          'technology_match',
          matched.length === 1
            ? `Matches your interest in ${matched[0]?.name ?? ''}`
            : `Matches ${matched.length} technologies you selected`,
        ),
      );
    }
  }

  const categorySelection = new Set(prefs.interests.categories);
  if (categorySelection.size > 0 && categorySelection.has(project.category)) {
    score += weights.category;
    reasons.push(
      reason('category_match', `Matches your interest in ${humanize(project.category)}`),
    );
  }

  const topicSelection = lowerSet(prefs.interests.topics);
  const projectTopicNames = project.technologies.map((tech) => tech.name);
  if (topicSelection.size > 0) {
    const matchedTopics = projectTopicNames.filter((name) =>
      topicSelection.has(name.toLowerCase()),
    );
    if (matchedTopics.length > 0) {
      const ratio = Math.min(matchedTopics.length, topicSelection.size) / topicSelection.size;
      score += weights.topic * ratio;
      reasons.push(reason('topic_match', 'Matches topics you follow'));
    }
  }

  if (
    project.approach &&
    prefs.interests.developmentApproaches.includes(project.approach)
  ) {
    score += weights.approach;
    reasons.push(
      reason('approach_match', `Built with a ${humanize(project.approach)} approach`),
    );
  }

  if (
    project.complexity &&
    prefs.interests.difficultyLevels.includes(project.complexity)
  ) {
    score += weights.difficulty;
    reasons.push(
      reason('difficulty_match', `Matches your preferred ${humanize(project.complexity)} level`),
    );
  }

  if (prefs.preferredContentTypes.includes('project')) {
    score += weights.contentType;
    reasons.push(reason('content_type_match', 'Projects are a preferred content type'));
  }

  if (project.isFeatured) {
    score += weights.featured;
    reasons.push(reason('featured', 'Featured project'));
  }

  if (includeRelatedBoost && relatedProjectSlugs.has(project.slug)) {
    score += weights.relatedBoost;
    reasons.push(reason('related_resource', 'Related to a project you explored'));
  }

  return { project, score, reasons };
}

interface ScoredLearningPath {
  path: LearningPath;
  score: number;
  reasons: RecommendationReason[];
}

function pathReferencesProject(path: LearningPath, slug: string): boolean {
  return path.sections.some((section) =>
    section.items.some((item) => {
      const resource = item.resource;
      return 'projectSlug' in resource && resource.projectSlug === slug;
    }),
  );
}

function scoreLearningPath(
  path: LearningPath,
  prefs: VisitorDiscoveryPreferences,
  weights: RecommendationWeights,
  relatedProjectSlugs: Set<string>,
  includeRelatedBoost: boolean,
): ScoredLearningPath {
  let score = 0;
  const reasons: RecommendationReason[] = [];

  const signalSelection = lowerSet([
    ...prefs.interests.technologies,
    ...prefs.interests.topics,
    ...prefs.interests.categories.map(humanize),
  ]);
  if (signalSelection.size > 0 && path.tags.length > 0) {
    const matched = path.tags.filter((tag) =>
      signalSelection.has(tag.toLowerCase()),
    );
    if (matched.length > 0) {
      const ratio = Math.min(matched.length, 5) / 5;
      score += weights.topic * ratio;
      reasons.push(
        reason('topic_match', `Covers topics you selected (${matched.slice(0, 3).join(', ')})`),
      );
    }
  }

  if (
    path.category &&
    prefs.interests.categories.some(
      (category) => category.toLowerCase() === path.category?.toLowerCase(),
    )
  ) {
    score += weights.category;
    reasons.push(
      reason('category_match', `Matches your interest in ${humanize(path.category)}`),
    );
  }

  if (prefs.interests.difficultyLevels.includes(path.difficulty)) {
    score += weights.difficulty;
    reasons.push(
      reason('difficulty_match', `Matches your preferred ${humanize(path.difficulty)} level`),
    );
  }

  if (prefs.preferredContentTypes.includes('learning-path')) {
    score += weights.contentType;
    reasons.push(
      reason('content_type_match', 'Learning paths are a preferred content type'),
    );
  }

  if (path.featured) {
    score += weights.featured;
    reasons.push(reason('featured', 'Featured learning path'));
  }

  if (includeRelatedBoost) {
    for (const slug of relatedProjectSlugs) {
      if (pathReferencesProject(path, slug)) {
        score += weights.relatedBoost;
        reasons.push(
          reason('related_resource', 'Includes a project you explored'),
        );
        break;
      }
    }
  }

  return { path, score, reasons };
}

function byProjectRank(a: ScoredProject, b: ScoredProject): number {
  if (b.score !== a.score) return b.score - a.score;
  return fallbackProjectOrder(a.project, b.project);
}

function fallbackProjectOrder(a: Project, b: Project): number {
  if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
  const aDate = a.publishedAt?.getTime() ?? a.createdAt.getTime();
  const bDate = b.publishedAt?.getTime() ?? b.createdAt.getTime();
  if (bDate !== aDate) return bDate - aDate;
  if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
  return a.slug.localeCompare(b.slug);
}

function byPathRank(a: ScoredLearningPath, b: ScoredLearningPath): number {
  if (b.score !== a.score) return b.score - a.score;
  const aFeatured = a.path.featured ? 1 : 0;
  const bFeatured = b.path.featured ? 1 : 0;
  if (aFeatured !== bFeatured) return bFeatured - aFeatured;
  const aDate = a.path.publishedAt?.getTime() ?? 0;
  const bDate = b.path.publishedAt?.getTime() ?? 0;
  if (bDate !== aDate) return bDate - aDate;
  if (a.path.order !== b.path.order) return a.path.order - b.path.order;
  return a.path.slug.localeCompare(b.path.slug);
}

function toReasonDtos(reasons: RecommendationReason[]): RecommendationReasonDto[] {
  return reasons.map((entry) => ({ code: entry.code, label: entry.label }));
}

function toRecommendedProject(entry: ScoredProject): RecommendedProjectDto {
  return {
    ...toPublicProjectSummary(entry.project),
    reasons: toReasonDtos(entry.reasons),
    href: `/projects/${entry.project.slug}`,
  };
}

function toRecommendedPath(entry: ScoredLearningPath): RecommendedLearningPathDto {
  const path = entry.path;
  return {
    slug: path.slug,
    title: path.title,
    subtitle: path.subtitle ?? null,
    description: path.description ?? null,
    coverImage: path.coverImage
      ? {
          url: path.coverImage.url,
          alt: path.coverImage.alt,
          caption: path.coverImage.caption ?? null,
          publicId: path.coverImage.publicId ?? null,
        }
      : null,
    category: path.category ?? null,
    difficulty: path.difficulty,
    audience: path.audience,
    audienceLabel: path.audienceLabel ?? null,
    estimatedDurationMinutes: path.estimatedDurationMinutes ?? null,
    tags: path.tags,
    featured: path.featured,
    publishedAt: path.publishedAt?.toISOString() ?? null,
    reasons: toReasonDtos(entry.reasons),
    href: `/learning-paths/${path.slug}`,
  };
}

function isPublicDocsLink(
  project: Project,
): { title: string | null; href: string } | null {
  if (
    project.documentation?.enabled &&
    project.documentation.visibility !== 'private'
  ) {
    return {
      title: project.documentation.title ?? null,
      href: `/projects/${project.slug}/docs`,
    };
  }
  return null;
}

function isPublicArchitectureLink(
  project: Project,
): { title: string | null; href: string } | null {
  if (
    project.architecture?.enabled &&
    project.architecture.visibility !== 'private'
  ) {
    return {
      title: project.architecture.title ?? null,
      href: `/projects/${project.slug}/architecture`,
    };
  }
  return null;
}

function projectExcluded(
  project: Project,
  prefs: VisitorDiscoveryPreferences,
  overrides: Map<string, DiscoveryOverride>,
): boolean {
  if (prefs.excludedProjectIds.includes(project.slug)) return true;
  return overrides.get(overrideKey('project', project.slug))?.excluded === true;
}

function pathExcluded(
  path: LearningPath,
  overrides: Map<string, DiscoveryOverride>,
): boolean {
  return overrides.get(overrideKey('learning-path', path.slug))?.excluded === true;
}

function applyEditorOverride(
  entry: { score: number; reasons: RecommendationReason[] },
  resourceType: 'project' | 'learning-path',
  slug: string,
  overrides: Map<string, DiscoveryOverride>,
  weights: RecommendationWeights,
): void {
  const override = overrides.get(overrideKey(resourceType, slug));
  if (override?.pinned) {
    entry.score += weights.editorSelected;
    entry.reasons.push(reason('editor_selected', "Editor's pick"));
  }
}

/**
 * Builds the set of project slugs that are "related" to the visitor's recent
 * exploration context: projects sharing at least one technology or the same
 * category as a recently viewed project.
 */
function buildRelatedProjectSlugs(
  projects: Project[],
  recentSlugs: string[],
): Set<string> {
  const recent = recentSlugs
    .map((slug) => projects.find((project) => project.slug === slug))
    .filter((project): project is Project => Boolean(project));
  const related = new Set<string>();
  if (recent.length === 0) return related;

  const recentTech = new Set<string>();
  const recentCategories = new Set<string>();
  for (const project of recent) {
    recentCategories.add(project.category);
    for (const tech of project.technologies) {
      recentTech.add(tech.name.toLowerCase());
    }
  }

  for (const candidate of projects) {
    if (recent.some((project) => project.slug === candidate.slug)) continue;
    const sharesTech = candidate.technologies.some((tech) =>
      recentTech.has(tech.name.toLowerCase()),
    );
    if (sharesTech || recentCategories.has(candidate.category)) {
      related.add(candidate.slug);
    }
  }
  return related;
}

function rankProjects(
  scored: ScoredProject[],
  overrides: Map<string, DiscoveryOverride>,
): ScoredProject[] {
  return [...scored].sort((a, b) => {
    const aPriority =
      overrides.get(overrideKey('project', a.project.slug))?.priority ?? 0;
    const bPriority =
      overrides.get(overrideKey('project', b.project.slug))?.priority ?? 0;
    if (bPriority !== aPriority) return bPriority - aPriority;
    return byProjectRank(a, b);
  });
}

function rankPaths(
  scored: ScoredLearningPath[],
  overrides: Map<string, DiscoveryOverride>,
): ScoredLearningPath[] {
  return [...scored].sort((a, b) => {
    const aPriority =
      overrides.get(overrideKey('learning-path', a.path.slug))?.priority ?? 0;
    const bPriority =
      overrides.get(overrideKey('learning-path', b.path.slug))?.priority ?? 0;
    if (bPriority !== aPriority) return bPriority - aPriority;
    return byPathRank(a, b);
  });
}

async function collectResources(
  data: EngineData,
  selectedProjects: Project[],
  prefs: VisitorDiscoveryPreferences,
  limit: number,
): Promise<RecommendedResourceDto[]> {
  const resources: RecommendedResourceDto[] = [];
  const preferred = new Set(prefs.preferredContentTypes);

  outer: for (const project of selectedProjects.slice(0, RESOURCE_PROJECTS_SCANNED)) {
    const projectReasons: RecommendationReasonDto[] = [
      { code: 'related_resource', label: `Part of ${project.title}` },
    ];

    const docs = isPublicDocsLink(project);
    if (docs && preferred.has('documentation')) {
      resources.push({
        type: 'documentation',
        projectSlug: project.slug,
        projectTitle: project.title,
        slug: null,
        title: docs.title ?? 'Documentation',
        description: null,
        href: docs.href,
        reasons: [
          ...projectReasons,
          { code: 'content_type_match', label: 'Documentation is a preferred content type' },
        ],
      });
      if (resources.length >= limit) break outer;
    }

    const arch = isPublicArchitectureLink(project);
    if (arch && preferred.has('architecture')) {
      resources.push({
        type: 'architecture',
        projectSlug: project.slug,
        projectTitle: project.title,
        slug: null,
        title: arch.title ?? 'Architecture',
        description: null,
        href: arch.href,
        reasons: [
          ...projectReasons,
          { code: 'content_type_match', label: 'Architecture is a preferred content type' },
        ],
      });
      if (resources.length >= limit) break outer;
    }

    const tours = data.tours
      .filter((tour) => tour.projectSlug === project.slug)
      .slice(0, TOURS_PER_PROJECT);
    for (const tour of tours) {
      if (!preferred.has('guided-tour')) continue;
      resources.push({
        type: 'guided-tour',
        projectSlug: project.slug,
        projectTitle: project.title,
        slug: tour.slug,
        title: tour.title,
        description: tour.subtitle ?? tour.description ?? null,
        href: `/projects/${project.slug}/tours/${tour.slug}`,
        reasons: [
          ...projectReasons,
          { code: 'content_type_match', label: 'Guided tours are a preferred content type' },
        ],
      });
      if (resources.length >= limit) break outer;
    }

    const playgrounds = data.playgrounds
      .filter((playground) => playground.projectSlug === project.slug)
      .slice(0, PLAYGROUNDS_PER_PROJECT);
    for (const playground of playgrounds) {
      if (!preferred.has('playground')) continue;
      resources.push({
        type: 'playground',
        projectSlug: project.slug,
        projectTitle: project.title,
        slug: playground.slug,
        title: playground.title,
        description: playground.subtitle ?? playground.description ?? null,
        href: `/projects/${project.slug}/playgrounds/${playground.slug}`,
        reasons: [
          ...projectReasons,
          { code: 'content_type_match', label: 'Playgrounds are a preferred content type' },
        ],
      });
      if (resources.length >= limit) break outer;
    }
  }

  // When the visitor has not narrowed content types, still surface a small
  // set of tours/playgrounds so discovery feels connected.
  if (resources.length === 0 && preferred.size === 0) {
    for (const project of selectedProjects.slice(0, 2)) {
      const tour = data.tours.find((entry) => entry.projectSlug === project.slug);
      if (tour) {
        resources.push({
          type: 'guided-tour',
          projectSlug: project.slug,
          projectTitle: project.title,
          slug: tour.slug,
          title: tour.title,
          description: tour.subtitle ?? tour.description ?? null,
          href: `/projects/${project.slug}/tours/${tour.slug}`,
          reasons: [
            { code: 'related_resource', label: `Part of ${project.title}` },
          ],
        });
      }
      const playground = data.playgrounds.find(
        (entry) => entry.projectSlug === project.slug,
      );
      if (playground && resources.length < limit) {
        resources.push({
          type: 'playground',
          projectSlug: project.slug,
          projectTitle: project.title,
          slug: playground.slug,
          title: playground.title,
          description: playground.subtitle ?? playground.description ?? null,
          href: `/projects/${project.slug}/playgrounds/${playground.slug}`,
          reasons: [
            { code: 'related_resource', label: `Part of ${project.title}` },
          ],
        });
      }
      if (resources.length >= limit) break;
    }
  }

  return resources.slice(0, limit);
}

async function runRecommendations(
  data: EngineData,
  config: EngineConfig,
  prefs: VisitorDiscoveryPreferences,
  recentProjectSlugs: string[],
): Promise<DiscoveryRecommendationsDto> {
  const personalized = hasDiscoveryPreferences(prefs);
  const relatedSlugs = buildRelatedProjectSlugs(data.projects, recentProjectSlugs);
  const includeRelatedBoost = relatedSlugs.size > 0;

  const candidateProjects = data.projects.filter(
    (project) => !projectExcluded(project, prefs, config.overrides),
  );
  const candidatePaths = data.learningPaths.filter(
    (path) => !pathExcluded(path, config.overrides),
  );

  let projectEntries: ScoredProject[];
  let pathEntries: ScoredLearningPath[];

  if (personalized) {
    projectEntries = candidateProjects.map((project) => {
      const entry = scoreProject(
        project,
        prefs,
        config.weights,
        relatedSlugs,
        includeRelatedBoost,
      );
      applyEditorOverride(
        entry,
        'project',
        project.slug,
        config.overrides,
        config.weights,
      );
      return entry;
    });
    pathEntries = candidatePaths.map((path) => {
      const entry = scoreLearningPath(
        path,
        prefs,
        config.weights,
        relatedSlugs,
        includeRelatedBoost,
      );
      applyEditorOverride(
        entry,
        'learning-path',
        path.slug,
        config.overrides,
        config.weights,
      );
      return entry;
    });
  } else {
    projectEntries = candidateProjects.map((project) => {
      const entry: ScoredProject = { project, score: 0, reasons: [] };
      const override = config.overrides.get(overrideKey('project', project.slug));
      if (override?.pinned) {
        entry.score += config.weights.editorSelected;
        entry.reasons.push(reason('editor_selected', "Editor's pick"));
      }
      if (project.isFeatured) {
        entry.score += config.weights.featured;
        entry.reasons.push(reason('featured', 'Featured project'));
      }
      return entry;
    });
    pathEntries = candidatePaths.map((path) => {
      const entry: ScoredLearningPath = { path, score: 0, reasons: [] };
      const override = config.overrides.get(overrideKey('learning-path', path.slug));
      if (override?.pinned) {
        entry.score += config.weights.editorSelected;
        entry.reasons.push(reason('editor_selected', "Editor's pick"));
      }
      if (path.featured) {
        entry.score += config.weights.featured;
        entry.reasons.push(reason('featured', 'Featured learning path'));
      }
      return entry;
    });
  }

  const rankedProjects = rankProjects(projectEntries, config.overrides);
  const rankedPaths = rankPaths(pathEntries, config.overrides);

  const minScore = config.limits.minScore;
  const projectLimit = config.limits.projectsPerSection;
  const pathLimit = config.limits.learningPathsPerSection;

  let selectedProjects: ScoredProject[];
  if (personalized) {
    const matched = rankedProjects.filter(
      (entry) => entry.score >= minScore || entry.reasons.length > 0,
    );
    selectedProjects = matched.slice(0, projectLimit);
    if (selectedProjects.length < Math.min(projectLimit, RELATED_PROJECT_MIN)) {
      const chosen = new Set(selectedProjects.map((entry) => entry.project.slug));
      for (const entry of rankedProjects) {
        if (selectedProjects.length >= projectLimit) break;
        if (chosen.has(entry.project.slug)) continue;
        selectedProjects.push(entry);
        chosen.add(entry.project.slug);
      }
    }
  } else {
    selectedProjects = rankedProjects.slice(0, projectLimit);
  }

  let selectedPaths: ScoredLearningPath[];
  if (personalized) {
    const matched = rankedPaths.filter(
      (entry) => entry.score >= minScore || entry.reasons.length > 0,
    );
    selectedPaths = matched.slice(0, pathLimit);
    if (selectedPaths.length === 0) {
      selectedPaths = rankedPaths.slice(0, Math.min(pathLimit, 3));
    }
  } else {
    selectedPaths = rankedPaths.slice(0, pathLimit);
  }

  const resources = await collectResources(
    data,
    selectedProjects.map((entry) => entry.project),
    prefs,
    config.limits.resourcesPerSection,
  );

  return {
    mode: personalized ? 'personalized' : 'general',
    projects: selectedProjects.map(toRecommendedProject),
    learningPaths: selectedPaths.map(toRecommendedPath),
    resources,
  };
}

export async function getDiscoveryMetadata(
  deps: RecommendationDeps,
): Promise<DiscoveryMetadataDto> {
  const [facets, pathCategories] = await Promise.all([
    deps.projects.listDiscoveryFacets(),
    deps.learningPaths.listPublicCategories(),
  ]);
  const difficulties = new Set<string>(DISCOVERY_DIFFICULTY_LEVELS);
  for (const row of facets.complexities) {
    difficulties.add(row.complexity);
  }
  return {
    technologies: facets.technologies.map((row) => ({
      name: row.name,
      category: row.category,
      count: row.count,
    })),
    categories: facets.categories,
    developmentApproaches: facets.approaches,
    complexities: facets.complexities,
    difficulties: [...difficulties].sort(),
    contentTypes: [...DISCOVERY_CONTENT_TYPES],
    learningPathCategories: pathCategories,
    limits: {
      maxTechnologies: DISCOVERY_LIMITS.maxTechnologies,
      maxCategories: DISCOVERY_LIMITS.maxCategories,
      maxDevelopmentApproaches: DISCOVERY_LIMITS.maxDevelopmentApproaches,
      maxDifficultyLevels: DISCOVERY_LIMITS.maxDifficultyLevels,
      maxTopics: DISCOVERY_LIMITS.maxTopics,
      maxContentTypes: DISCOVERY_LIMITS.maxContentTypes,
      maxExcludedProjectIds: DISCOVERY_LIMITS.maxExcludedProjectIds,
    },
  };
}

export async function getRecommendations(
  deps: RecommendationDeps,
  request: RecommendationsRequest,
): Promise<DiscoveryRecommendationsDto> {
  const prefs = normalizePreferences(request.preferences);
  const [data, config] = await Promise.all([
    loadEngineData(deps),
    loadEngineConfig(deps),
  ]);
  return runRecommendations(
    data,
    config,
    prefs,
    request.context?.recentProjectSlugs ?? [],
  );
}

function preferencesFromProject(project: Project): VisitorDiscoveryPreferences {
  return {
    version: 1,
    interests: {
      technologies: project.technologies.map((tech) => tech.name),
      categories: [project.category],
      developmentApproaches: project.approach ? [project.approach] : [],
      difficultyLevels: project.complexity ? [project.complexity] : [],
      topics: [],
    },
    preferredContentTypes: [],
    excludedProjectIds: [project.slug],
    updatedAt: new Date().toISOString(),
  };
}

function preferencesFromPath(path: LearningPath): VisitorDiscoveryPreferences {
  return {
    version: 1,
    interests: {
      technologies: [],
      categories: [],
      developmentApproaches: [],
      difficultyLevels: [path.difficulty],
      topics: [...path.tags, ...(path.category ? [path.category] : [])],
    },
    preferredContentTypes: ['learning-path'],
    excludedProjectIds: [],
    updatedAt: new Date().toISOString(),
  };
}

export async function getContinueExploring(
  deps: RecommendationDeps,
  query: ContinueExploringQuery,
): Promise<DiscoveryRecommendationsDto> {
  const recent = query.recent ?? [];
  let prefs: VisitorDiscoveryPreferences | null = null;
  let focusProjectSlug: string | null = null;

  if (query.learningPath) {
    const path = await deps.learningPaths.findPublicBySlug(query.learningPath);
    if (path) {
      prefs = preferencesFromPath(path);
    }
  }

  if (!prefs && (query.project || query.tour || query.playground)) {
    let projectSlug = query.project ?? null;
    if (!projectSlug && (query.tour || query.playground)) {
      // Tour/playground slugs are only unique per project; without a project
      // slug we cannot resolve them safely, so treat them as absent.
      projectSlug = null;
    }
    if (projectSlug) {
      const project = await deps.projects.findPublishedBySlug(projectSlug);
      if (project) {
        prefs = preferencesFromProject(project);
        focusProjectSlug = project.slug;
      }
    }
  }

  if (!prefs) {
    const [data, config] = await Promise.all([
      loadEngineData(deps),
      loadEngineConfig(deps),
    ]);
    return runRecommendations(data, config, {
      version: 1,
      interests: {
        technologies: [],
        categories: [],
        developmentApproaches: [],
        difficultyLevels: [],
        topics: [],
      },
      preferredContentTypes: [],
      excludedProjectIds: [],
      updatedAt: new Date().toISOString(),
    }, recent);
  }

  // Merge recent context: exclude nothing extra, but boost related projects.
  const effectiveRecent = focusProjectSlug
    ? [focusProjectSlug, ...recent.filter((slug) => slug !== focusProjectSlug)]
    : recent;

  const [data, config] = await Promise.all([
    loadEngineData(deps),
    loadEngineConfig(deps),
  ]);
  return runRecommendations(data, config, prefs, effectiveRecent);
}

function scoreProjectAgainstSource(
  source: Project,
  candidate: Project,
  weights: RecommendationWeights,
): ScoredProject {
  let score = 0;
  const reasons: RecommendationReason[] = [];
  const sourceTech = lowerSet(source.technologies.map((tech) => tech.name));
  const shared = candidate.technologies.filter((tech) =>
    sourceTech.has(tech.name.toLowerCase()),
  );
  if (shared.length > 0) {
    score += weights.technology;
    reasons.push(
      reason(
        'technology_match',
        `Shares ${shared.length === 1 ? shared[0]?.name : `${shared.length} technologies`} with ${source.title}`,
      ),
    );
  }
  if (candidate.category === source.category) {
    score += weights.category;
    reasons.push(reason('category_match', 'Same project category'));
  }
  if (source.approach && candidate.approach === source.approach) {
    score += weights.approach;
    reasons.push(reason('approach_match', 'Built with a similar approach'));
  }
  if (source.complexity && candidate.complexity === source.complexity) {
    score += weights.difficulty;
    reasons.push(reason('difficulty_match', 'Similar complexity level'));
  }
  if (candidate.isFeatured) {
    score += weights.featured;
    reasons.push(reason('featured', 'Featured project'));
  }
  return { project: candidate, score, reasons };
}

export async function getProjectDiscovery(
  deps: RecommendationDeps,
  slug: string,
): Promise<ProjectDiscoveryDto> {
  const [project, config] = await Promise.all([
    deps.projects.findPublishedBySlug(slug),
    loadEngineConfig(deps),
  ]);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }

  const [candidates, learningPaths, tours, playgrounds] = await Promise.all([
    deps.projects.listPublishedForScoring(),
    deps.learningPaths.listAllPublic(200),
    deps.tours.listPublicForProject(project.id),
    deps.playgrounds.listPublicForProject(project.id),
  ]);

  const relatedScored = candidates
    .filter((candidate) => candidate.id !== project.id)
    .map((candidate) =>
      scoreProjectAgainstSource(project, candidate, config.weights),
    )
    .filter((entry) => entry.score > 0)
    .sort(byProjectRank);

  const selected = relatedScored.slice(0, RELATED_PROJECT_MAX);
  const selectedIds = new Set(selected.map((entry) => entry.project.id));
  const minimum = Math.min(RELATED_PROJECT_MIN, RELATED_PROJECT_MAX);
  if (selected.length < minimum) {
    const fallback = candidates
      .filter((candidate) => candidate.id !== project.id && !selectedIds.has(candidate.id))
      .sort(fallbackProjectOrder)
      .slice(0, minimum - selected.length);
    for (const candidate of fallback) {
      selected.push({
        project: candidate,
        score: 0,
        reasons: [reason('related_resource', `Also in the archive alongside ${project.title}`)],
      });
    }
  }

  const pathItems = learningPaths
    .filter((path) => pathReferencesProject(path, project.slug))
    .slice(0, 4)
    .map((path) => ({
      slug: path.slug,
      title: path.title,
      subtitle: path.subtitle ?? null,
      difficulty: path.difficulty,
      href: `/learning-paths/${path.slug}`,
    }));

  const resources: ProjectDiscoveryResourcesDto = {
    tours: tours.slice(0, 4).map((tour) => ({
      slug: tour.slug,
      title: tour.title,
      subtitle: tour.subtitle ?? null,
      difficulty: tour.difficulty,
      stepCount: tour.steps.length,
      href: `/projects/${project.slug}/tours/${tour.slug}`,
    })),
    playgrounds: playgrounds.slice(0, 4).map((playground) => ({
      slug: playground.slug,
      title: playground.title,
      subtitle: playground.subtitle ?? null,
      playgroundType: playground.playgroundType,
      moduleCount: playground.modules.filter((module) => module.enabled).length,
      href: `/projects/${project.slug}/playgrounds/${playground.slug}`,
    })),
    learningPaths: pathItems,
    documentation: isPublicDocsLink(project),
    architecture: isPublicArchitectureLink(project),
  };

  return {
    project: toPublicProjectSummary(project),
    relatedProjects: selected.map((entry) => ({
      ...toRecommendedProject(entry),
      sharedTechnologies: (() => {
        const sourceTech = new Set(
          project.technologies.map((tech) => tech.name.toLowerCase()),
        );
        return entry.project.technologies
          .map((tech) => tech.name)
          .filter((name) => sourceTech.has(name.toLowerCase()));
      })(),
    })),
    resources,
  };
}

export async function getLearningPathRelated(
  deps: RecommendationDeps,
  slug: string,
): Promise<LearningPathRelatedDto> {
  const [path, config, data] = await Promise.all([
    deps.learningPaths.findPublicBySlug(slug),
    loadEngineConfig(deps),
    loadEngineData(deps),
  ]);
  if (!path || path.sections.length === 0) {
    throw new AppError(404, 'Learning path not found', 'LEARNING_PATH_NOT_FOUND');
  }

  const prefs = preferencesFromPath(path);
  prefs.excludedProjectIds = [];
  const relatedSlugs = new Set<string>();
  for (const section of path.sections) {
    for (const item of section.items) {
      const resource = item.resource;
      if ('projectSlug' in resource && resource.projectSlug) {
        relatedSlugs.add(resource.projectSlug);
      }
    }
  }

  const pathEntries = data.learningPaths
    .filter(
      (candidate) =>
        candidate.slug !== path.slug && !pathExcluded(candidate, config.overrides),
    )
    .map((candidate) => {
      const entry = scoreLearningPath(
        candidate,
        prefs,
        config.weights,
        relatedSlugs,
        true,
      );
      applyEditorOverride(
        entry,
        'learning-path',
        candidate.slug,
        config.overrides,
        config.weights,
      );
      return entry;
    })
    .sort(byPathRank)
    .slice(0, 6);

  const referencedProjects = await deps.projects.findPublishedBySlugs([
    ...relatedSlugs,
  ]);
  const projectBySlug = new Map(
    referencedProjects.map((project) => [project.slug, project]),
  );
  const orderedProjects = [...relatedSlugs]
    .map((projectSlug) => projectBySlug.get(projectSlug))
    .filter((project): project is Project => Boolean(project))
    .slice(0, RELATED_PROJECT_MAX);

  const projectEntries: ScoredProject[] = orderedProjects.map((project) => ({
    project,
    score: 0,
    reasons: [
      reason('related_resource', `Included in ${path.title}`),
      ...(project.isFeatured ? [reason('featured' as const, 'Featured project')] : []),
    ],
  }));

  if (projectEntries.length < RELATED_PROJECT_MIN) {
    const chosen = new Set(projectEntries.map((entry) => entry.project.id));
    const extras = data.projects
      .filter((project) => !chosen.has(project.id))
      .sort(fallbackProjectOrder)
      .slice(0, RELATED_PROJECT_MAX - projectEntries.length);
    for (const project of extras) {
      projectEntries.push({
        project,
        score: 0,
        reasons: [
          reason('related_resource', `Explore more projects like ${path.title}`),
        ],
      });
    }
  }

  return {
    path: {
      slug: path.slug,
      title: path.title,
      subtitle: path.subtitle ?? null,
      description: path.description ?? null,
      coverImage: path.coverImage
        ? {
            url: path.coverImage.url,
            alt: path.coverImage.alt,
            caption: path.coverImage.caption ?? null,
            publicId: path.coverImage.publicId ?? null,
          }
        : null,
      category: path.category ?? null,
      difficulty: path.difficulty,
      audience: path.audience,
      audienceLabel: path.audienceLabel ?? null,
      estimatedDurationMinutes: path.estimatedDurationMinutes ?? null,
      tags: path.tags,
      sectionCount: path.sections.length,
      itemCount: path.sections.reduce(
        (sum, section) => sum + section.items.length,
        0,
      ),
      featured: path.featured,
      publishedAt: path.publishedAt?.toISOString() ?? null,
    },
    relatedPaths: pathEntries.map((entry) => ({
      ...toRecommendedPath(entry),
    })),
    projects: projectEntries.map(toRecommendedProject),
  };
}
