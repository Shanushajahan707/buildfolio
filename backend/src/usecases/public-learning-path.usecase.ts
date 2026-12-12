import type {
  LearningAssessmentResultDto,
  PublicKnowledgeQuestionDto,
  PublicLearningItemResourceDto,
  PublicLearningPathDetailDto,
  PublicLearningPathItemDto,
  PublicLearningPathItemResultDto,
  PublicLearningPathListDto,
  PublicLearningPathSectionDto,
  PublicLearningPathSummaryDto,
} from '../entities/public.dto.js';
import type {
  KnowledgeQuestion,
  LearningPath,
  LearningPathItem,
  LearningResource,
} from '../entities/learning-path.entity.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { Project } from '../entities/project.entity.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type { LearningPathListQueryInput } from '../validators/index.js';
import { AppError } from '../utils/app-error.js';
import { storySectionHasContent } from './tour-targets.usecase.js';

export interface PublicLearningPathDeps {
  learningPaths: LearningPathRepository;
  projects: ProjectRepository;
  tours: TourRepository;
  playgrounds: PlaygroundRepository;
}

interface ResolvedResourceContext {
  projects: Map<string, Project>;
  tours: Map<string, Map<string, { title: string }>>;
  playgrounds: Map<string, Map<string, { title: string }>>;
}

function toImageDto(
  image: LearningPath['coverImage'],
): PublicLearningPathSummaryDto['coverImage'] {
  if (!image) return null;
  return {
    url: image.url,
    alt: image.alt,
    caption: image.caption ?? null,
    publicId: image.publicId ?? null,
  };
}

function countItems(path: LearningPath): number {
  return path.sections.reduce((sum, section) => sum + section.items.length, 0);
}

function toSummaryDto(path: LearningPath): PublicLearningPathSummaryDto {
  return {
    slug: path.slug,
    title: path.title,
    subtitle: path.subtitle ?? null,
    description: path.description ?? null,
    coverImage: toImageDto(path.coverImage),
    category: path.category ?? null,
    difficulty: path.difficulty,
    audience: path.audience,
    audienceLabel: path.audienceLabel ?? null,
    estimatedDurationMinutes: path.estimatedDurationMinutes ?? null,
    tags: path.tags,
    sectionCount: path.sections.length,
    itemCount: countItems(path),
    featured: path.featured,
    publishedAt: path.publishedAt?.toISOString() ?? null,
  };
}

async function loadContext(
  deps: PublicLearningPathDeps,
  path: LearningPath,
): Promise<ResolvedResourceContext> {
  const slugs = new Set<string>();
  for (const section of path.sections) {
    for (const item of section.items) {
      const resource = item.resource;
      if ('projectSlug' in resource && resource.projectSlug) {
        slugs.add(resource.projectSlug);
      }
    }
  }
  const projects = slugs.size
    ? await deps.projects.findPublishedBySlugs([...slugs])
    : [];
  const projectBySlug = new Map(projects.map((p) => [p.slug, p]));

  const tours = new Map<string, Map<string, { title: string }>>();
  const playgrounds = new Map<string, Map<string, { title: string }>>();
  await Promise.all(
    projects.map(async (project) => {
      const [projectTours, projectPlaygrounds] = await Promise.all([
        deps.tours.listPublicForProject(project.id),
        deps.playgrounds.listPublicForProject(project.id),
      ]);
      tours.set(
        project.slug,
        new Map(projectTours.map((tour) => [tour.slug, { title: tour.title }])),
      );
      playgrounds.set(
        project.slug,
        new Map(
          projectPlaygrounds.map((playground) => [
            playground.slug,
            { title: playground.title },
          ]),
        ),
      );
    }),
  );
  return { projects: projectBySlug, tours, playgrounds };
}

function projectHref(projectSlug: string): string {
  return `/projects/${projectSlug}`;
}

function resolveResource(
  resource: LearningResource,
  context: ResolvedResourceContext,
): { href: string | null; external: boolean; projectSlug: string | null; projectTitle: string | null; resourceTitle: string | null; available: boolean; unavailableReason: string | null } {
  switch (resource.type) {
    case 'project': {
      const project = context.projects.get(resource.projectSlug);
      return {
        href: project ? projectHref(project.slug) : null,
        external: false,
        projectSlug: resource.projectSlug,
        projectTitle: project?.title ?? null,
        resourceTitle: project?.title ?? null,
        available: Boolean(project),
        unavailableReason: project ? null : 'Project is unavailable',
      };
    }
    case 'project-story': {
      const project = context.projects.get(resource.projectSlug);
      if (!project) {
        return {
          href: null,
          external: false,
          projectSlug: resource.projectSlug,
          projectTitle: null,
          resourceTitle: null,
          available: false,
          unavailableReason: 'Project is unavailable',
        };
      }
      const sectionLabel = resource.section
        ? resource.section.replace(/-/g, ' ')
        : null;
      return {
        href: `${projectHref(project.slug)}#story`,
        external: false,
        projectSlug: project.slug,
        projectTitle: project.title,
        resourceTitle: sectionLabel
          ? `${project.title} — ${sectionLabel}`
          : `${project.title} story`,
        available: resource.section
          ? storySectionHasContent(project, resource.section)
          : Boolean(project.story),
        unavailableReason:
          resource.section && !storySectionHasContent(project, resource.section)
            ? `Story section "${resource.section}" has no published content`
            : null,
      };
    }
    case 'documentation': {
      const project = context.projects.get(resource.projectSlug);
      if (!project) {
        return {
          href: null,
          external: false,
          projectSlug: resource.projectSlug,
          projectTitle: null,
          resourceTitle: null,
          available: false,
          unavailableReason: 'Project is unavailable',
        };
      }
      const page = (project.documentation?.groups ?? [])
        .flatMap((group) => group.pages)
        .find((p) => p.slug === resource.pageSlug);
      const usable =
        project.documentation?.enabled &&
        page &&
        page.status === 'published' &&
        page.visibility !== 'private';
      return {
        href: usable
          ? `${projectHref(project.slug)}/docs/${resource.pageSlug}`
          : null,
        external: false,
        projectSlug: project.slug,
        projectTitle: project.title,
        resourceTitle: page?.title ?? null,
        available: Boolean(usable),
        unavailableReason: usable
          ? null
          : `Documentation page "${resource.pageSlug}" is unavailable`,
      };
    }
    case 'architecture': {
      const project = context.projects.get(resource.projectSlug);
      if (!project) {
        return {
          href: null,
          external: false,
          projectSlug: resource.projectSlug,
          projectTitle: null,
          resourceTitle: null,
          available: false,
          unavailableReason: 'Project is unavailable',
        };
      }
      const profile = project.architecture;
      const enabled = Boolean(profile?.enabled);
      const diagram = resource.diagramSlug
        ? profile?.diagrams.find((d) => d.slug === resource.diagramSlug)
        : null;
      const diagramUsable =
        !resource.diagramSlug ||
        Boolean(diagram && diagram.visibility !== 'private');
      const usable = enabled && diagramUsable;
      return {
        href: usable
          ? resource.diagramSlug
            ? `${projectHref(project.slug)}/architecture/${resource.diagramSlug}`
            : `${projectHref(project.slug)}/architecture`
          : null,
        external: false,
        projectSlug: project.slug,
        projectTitle: project.title,
        resourceTitle: diagram?.title ?? profile?.title ?? null,
        available: usable,
        unavailableReason: usable
          ? null
          : 'Architecture content is unavailable',
      };
    }
    case 'guided-tour': {
      const project = context.projects.get(resource.projectSlug);
      const tour = context.tours
        .get(resource.projectSlug)
        ?.get(resource.tourSlug);
      return {
        href:
          project && tour
            ? `${projectHref(project.slug)}/tours/${resource.tourSlug}`
            : null,
        external: false,
        projectSlug: resource.projectSlug,
        projectTitle: project?.title ?? null,
        resourceTitle: tour?.title ?? null,
        available: Boolean(project && tour),
        unavailableReason:
          project && tour ? null : `Tour "${resource.tourSlug}" is unavailable`,
      };
    }
    case 'playground': {
      const project = context.projects.get(resource.projectSlug);
      const playground = context.playgrounds
        .get(resource.projectSlug)
        ?.get(resource.playgroundSlug);
      return {
        href:
          project && playground
            ? `${projectHref(project.slug)}/playgrounds/${resource.playgroundSlug}`
            : null,
        external: false,
        projectSlug: resource.projectSlug,
        projectTitle: project?.title ?? null,
        resourceTitle: playground?.title ?? null,
        available: Boolean(project && playground),
        unavailableReason:
          project && playground
            ? null
            : `Playground "${resource.playgroundSlug}" is unavailable`,
      };
    }
    case 'external-link':
      return {
        href: resource.url,
        external: true,
        projectSlug: null,
        projectTitle: null,
        resourceTitle: resource.label ?? null,
        available: true,
        unavailableReason: null,
      };
    case 'custom-content':
    case 'knowledge-check':
    case 'practical-exercise':
      return {
        href: null,
        external: false,
        projectSlug:
          resource.type === 'practical-exercise'
            ? (resource.projectSlug ?? null)
            : null,
        projectTitle: null,
        resourceTitle: null,
        available: true,
        unavailableReason: null,
      };
    default:
      return {
        href: null,
        external: false,
        projectSlug: null,
        projectTitle: null,
        resourceTitle: null,
        available: false,
        unavailableReason: 'Unsupported resource',
      };
  }
}

function toQuestionDto(question: KnowledgeQuestion): PublicKnowledgeQuestionDto {
  return {
    id: question.id,
    prompt: question.prompt,
    kind: question.kind,
    options: question.options.map((option) => ({
      id: option.id,
      label: option.label,
    })),
    hint: question.hint ?? null,
    points: question.points,
  };
}

function toResourceDto(
  item: LearningPathItem,
  resolved: ReturnType<typeof resolveResource>,
): PublicLearningItemResourceDto {
  const resource = item.resource;
  const base: PublicLearningItemResourceDto = {
    kind:
      resource.type === 'custom-content' ||
      resource.type === 'knowledge-check' ||
      resource.type === 'practical-exercise'
        ? resource.type
        : 'link',
    href: resolved.href,
    external: resolved.external,
    projectSlug: resolved.projectSlug,
    projectTitle: resolved.projectTitle,
    resourceTitle: resolved.resourceTitle,
    content: null,
    questions: null,
    passScorePercent: null,
    instructions: null,
    criteria: null,
    reflectionPrompt: null,
  };
  if (resource.type === 'custom-content') {
    base.kind = 'custom-content';
    base.content = resource.content;
  } else if (resource.type === 'knowledge-check') {
    base.kind = 'knowledge-check';
    base.questions = resource.questions.map(toQuestionDto);
    base.passScorePercent = resource.passScorePercent ?? 70;
  } else if (resource.type === 'practical-exercise') {
    base.kind = 'practical-exercise';
    base.instructions = resource.instructions;
    base.criteria = resource.criteria;
    base.reflectionPrompt = resource.reflectionPrompt ?? null;
  }
  return base;
}

function toItemDto(
  sectionId: string,
  item: LearningPathItem,
  context: ResolvedResourceContext,
): PublicLearningPathItemDto {
  const resolved = resolveResource(item.resource, context);
  return {
    id: item.id,
    sectionId,
    title: item.title,
    description: item.description ?? null,
    type: item.type,
    order: item.order,
    required: item.required,
    estimatedDurationMinutes: item.estimatedDurationMinutes ?? null,
    instructions: item.instructions ?? null,
    completionCriteria: item.completionCriteria ?? [],
    available: resolved.available,
    unavailableReason: resolved.unavailableReason,
    resource: toResourceDto(item, resolved),
  };
}

export async function listPublicLearningPaths(
  deps: PublicLearningPathDeps,
  input: LearningPathListQueryInput,
): Promise<PublicLearningPathListDto> {
  const [result, categories] = await Promise.all([
    deps.learningPaths.listPublic({
      ...(input.q ? { q: input.q } : {}),
      ...(input.category ? { category: input.category } : {}),
      ...(input.difficulty ? { difficulty: input.difficulty } : {}),
      sort: input.sort,
      page: input.page,
      limit: input.limit,
    }),
    deps.learningPaths.listPublicCategories(),
  ]);
  return {
    items: result.items.map(toSummaryDto),
    categories,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
  };
}

async function requirePublicPath(
  deps: PublicLearningPathDeps,
  slug: string,
): Promise<LearningPath> {
  const path = await deps.learningPaths.findPublicBySlug(slug);
  if (!path || path.sections.length === 0) {
    throw new AppError(404, 'Learning path not found', 'LEARNING_PATH_NOT_FOUND');
  }
  return path;
}

export async function getPublicLearningPath(
  deps: PublicLearningPathDeps,
  slug: string,
): Promise<PublicLearningPathDetailDto> {
  const path = await requirePublicPath(deps, slug);
  const context = await loadContext(deps, path);
  const sections: PublicLearningPathSectionDto[] = path.sections.map(
    (section) => ({
      id: section.id,
      title: section.title,
      description: section.description ?? null,
      order: section.order,
      items: section.items.map((item) =>
        toItemDto(section.id, item, context),
      ),
    }),
  );
  return {
    slug: path.slug,
    title: path.title,
    subtitle: path.subtitle ?? null,
    description: path.description ?? null,
    coverImage: toImageDto(path.coverImage),
    category: path.category ?? null,
    difficulty: path.difficulty,
    audience: path.audience,
    audienceLabel: path.audienceLabel ?? null,
    estimatedDurationMinutes: path.estimatedDurationMinutes ?? null,
    visibility: path.visibility === 'unlisted' ? 'unlisted' : 'public',
    tags: path.tags,
    prerequisites: path.prerequisites,
    objectives: path.objectives,
    outcomes: path.outcomes,
    sectionCount: sections.length,
    itemCount: countItems(path),
    sections,
    publishedAt: path.publishedAt?.toISOString() ?? null,
  };
}

export async function getPublicLearningPathItem(
  deps: PublicLearningPathDeps,
  slug: string,
  itemId: string,
): Promise<PublicLearningPathItemResultDto> {
  const path = await requirePublicPath(deps, slug);
  const context = await loadContext(deps, path);
  for (const section of path.sections) {
    const item = section.items.find((entry) => entry.id === itemId);
    if (item) {
      return {
        pathSlug: path.slug,
        item: toItemDto(section.id, item, context),
      };
    }
  }
  throw new AppError(404, 'Learning item not found', 'LEARNING_ITEM_NOT_FOUND');
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Scores a knowledge-check submission server-side. Answer keys never leave
 * the server before this point; the response reveals per-question feedback
 * and correct options only after submission.
 */
export async function submitLearningAssessment(
  deps: PublicLearningPathDeps,
  slug: string,
  itemId: string,
  answers: {
    questionId: string;
    selectedOptionIds?: string[] | undefined;
    text?: string | undefined;
  }[],
): Promise<LearningAssessmentResultDto> {
  const path = await requirePublicPath(deps, slug);
  let item: LearningPathItem | null = null;
  for (const section of path.sections) {
    item = section.items.find((entry) => entry.id === itemId) ?? null;
    if (item) break;
  }
  if (!item || item.resource.type !== 'knowledge-check') {
    throw new AppError(
      404,
      'Assessment not found',
      'LEARNING_ITEM_NOT_FOUND',
    );
  }
  const resource = item.resource;
  const questions = resource.questions;
  const passScorePercent = resource.passScorePercent ?? 70;
  const answerByQuestion = new Map(answers.map((a) => [a.questionId, a]));

  let score = 0;
  let totalPoints = 0;
  const results = questions.map((question) => {
    totalPoints += question.points;
    const answer = answerByQuestion.get(question.id);
    let correct = false;
    if (question.kind === 'short-text') {
      const text = answer?.text ? normalizeText(answer.text) : '';
      correct =
        text.length > 0 &&
        question.acceptedAnswers.some(
          (accepted) => normalizeText(accepted) === text,
        );
    } else {
      const selected = new Set(answer?.selectedOptionIds ?? []);
      const expected = new Set(question.correctOptionIds);
      correct =
        selected.size === expected.size &&
        [...expected].every((id) => selected.has(id));
    }
    const earnedPoints = correct ? question.points : 0;
    score += earnedPoints;
    return {
      questionId: question.id,
      correct,
      earnedPoints,
      maxPoints: question.points,
      correctOptionIds:
        question.kind === 'short-text' ? null : [...question.correctOptionIds],
      explanation: question.explanation ?? null,
    };
  });

  const percent =
    totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
  return {
    itemId: item.id,
    score,
    totalPoints,
    percent,
    passed: percent >= passScorePercent,
    passScorePercent,
    results,
  };
}
