import type { Document } from 'mongodb';
import type { DocVisibility } from '../entities/documentation.entity.js';
import type { ProjectGalleryItem } from '../entities/project.entity.js';
import type { StorySectionKey } from '../entities/story.entity.js';
import type {
  ExerciseCriterion,
  ExerciseCriterionKind,
  KnowledgeQuestion,
  KnowledgeQuestionKind,
  LearningItemType,
  LearningPath,
  LearningPathItem,
  LearningPathSection,
  LearningPathSeo,
  LearningPathStatus,
  LearningResource,
} from '../entities/learning-path.entity.js';
import {
  EXERCISE_CRITERION_KINDS,
  KNOWLEDGE_QUESTION_KINDS,
  LEARNING_ITEM_TYPES,
  LEARNING_PATH_STATUSES,
} from '../entities/learning-path.entity.js';
import { DOC_VISIBILITIES } from '../entities/documentation.entity.js';
import { STORY_SECTION_KEYS } from '../entities/story.entity.js';
import { TOUR_AUDIENCES, TOUR_DIFFICULTIES } from '../entities/tour.entity.js';
import type { TourStepContent } from '../entities/tour.entity.js';

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asStringOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function asRequiredDate(value: unknown, fallback: Date): Date {
  return asDate(value) ?? fallback;
}

function asNullableDate(value: unknown): Date | null {
  return asDate(value);
}

function asNumberOrUndefined(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function asIntOrUndefined(value: unknown): number | undefined {
  const num = asNumberOrUndefined(value);
  return num !== undefined && Number.isInteger(num) ? num : undefined;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asStringArray(value: unknown): string[] {
  return asArray(value).filter(
    (entry): entry is string => typeof entry === 'string' && entry.length > 0,
  );
}

function asOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function toGalleryItem(value: unknown): ProjectGalleryItem | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const url = asString(record.url);
  if (!url) return undefined;
  const item: ProjectGalleryItem = { url, alt: asString(record.alt) };
  const caption = asStringOrUndefined(record.caption);
  if (caption) item.caption = caption;
  const publicId = asStringOrUndefined(record.publicId);
  if (publicId) item.publicId = publicId;
  return item;
}

function toStorySection(value: unknown): StorySectionKey | undefined {
  return typeof value === 'string' &&
    (STORY_SECTION_KEYS as readonly string[]).includes(value)
    ? (value as StorySectionKey)
    : undefined;
}

const CONTENT_TYPES = [
  'text',
  'image',
  'video',
  'code',
  'callout',
  'checklist',
  'link',
] as const;

function toContentBlock(value: unknown): TourStepContent | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  const type = asString(record.type);
  if (!id || !(CONTENT_TYPES as readonly string[]).includes(type)) return null;
  const base = { id };
  switch (type) {
    case 'text':
      return { ...base, type: 'text', text: asString(record.text) };
    case 'image': {
      const image = toGalleryItem(record.image);
      return image ? { ...base, type: 'image', image } : null;
    }
    case 'video': {
      const url = asString(record.url);
      if (!url) return null;
      const block: TourStepContent = { ...base, type: 'video', url };
      const caption = asStringOrUndefined(record.caption);
      if (caption) block.caption = caption;
      return block;
    }
    case 'code': {
      const code = asString(record.code);
      if (!code) return null;
      const block: TourStepContent = { ...base, type: 'code', code };
      const language = asStringOrUndefined(record.language);
      if (language) block.language = language;
      const caption = asStringOrUndefined(record.caption);
      if (caption) block.caption = caption;
      return block;
    }
    case 'callout': {
      const text = asString(record.text);
      if (!text) return null;
      const tone = asOneOf(record.tone, ['info', 'success', 'warning', 'danger'] as const, 'info' as const);
      return { ...base, type: 'callout', text, tone };
    }
    case 'checklist': {
      const items = asStringArray(record.items);
      return items.length > 0
        ? { ...base, type: 'checklist', items }
        : null;
    }
    case 'link': {
      const label = asString(record.label);
      const url = asString(record.url);
      if (!label || !url) return null;
      const block: TourStepContent = { ...base, type: 'link', label, url };
      const description = asStringOrUndefined(record.description);
      if (description) block.description = description;
      return block;
    }
    default:
      return null;
  }
}

function toKnowledgeQuestion(value: unknown): KnowledgeQuestion | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  const prompt = asString(record.prompt);
  const kind = asOneOf(
    record.kind,
    KNOWLEDGE_QUESTION_KINDS,
    'single-choice' as KnowledgeQuestionKind,
  );
  if (!id || !prompt) return null;
  const options = asArray(record.options)
    .map((option) => {
      const optionRecord = asRecord(option);
      if (!optionRecord) return null;
      const optionId = asString(optionRecord.id);
      const label = asString(optionRecord.label);
      return optionId && label ? { id: optionId, label } : null;
    })
    .filter((option): option is { id: string; label: string } => option !== null);
  const question: KnowledgeQuestion = {
    id,
    prompt,
    kind,
    options,
    correctOptionIds: asStringArray(record.correctOptionIds),
    acceptedAnswers: asStringArray(record.acceptedAnswers).map((answer) =>
      answer.toLowerCase(),
    ),
    points: asIntOrUndefined(record.points) ?? 1,
  };
  const explanation = asStringOrUndefined(record.explanation);
  if (explanation) question.explanation = explanation;
  const hint = asStringOrUndefined(record.hint);
  if (hint) question.hint = hint;
  return question;
}

function toExerciseCriterion(value: unknown): ExerciseCriterion | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  const label = asString(record.label);
  if (!id || !label) return null;
  return {
    id,
    label,
    kind: asOneOf(
      record.kind,
      EXERCISE_CRITERION_KINDS,
      'manual' as ExerciseCriterionKind,
    ),
    required: asBoolean(record.required, true),
  };
}

function toLearningResource(value: unknown): LearningResource | null {
  const record = asRecord(value);
  if (!record) return null;
  const type = asString(record.type);
  switch (type) {
    case 'project': {
      const projectSlug = asString(record.projectSlug);
      return projectSlug ? { type: 'project', projectSlug } : null;
    }
    case 'project-story': {
      const projectSlug = asString(record.projectSlug);
      if (!projectSlug) return null;
      const section = toStorySection(record.section);
      return section
        ? { type: 'project-story', projectSlug, section }
        : { type: 'project-story', projectSlug };
    }
    case 'documentation': {
      const projectSlug = asString(record.projectSlug);
      const pageSlug = asString(record.pageSlug);
      return projectSlug && pageSlug
        ? { type: 'documentation', projectSlug, pageSlug }
        : null;
    }
    case 'architecture': {
      const projectSlug = asString(record.projectSlug);
      if (!projectSlug) return null;
      const diagramSlug = asStringOrUndefined(record.diagramSlug);
      return diagramSlug
        ? { type: 'architecture', projectSlug, diagramSlug }
        : { type: 'architecture', projectSlug };
    }
    case 'guided-tour': {
      const projectSlug = asString(record.projectSlug);
      const tourSlug = asString(record.tourSlug);
      return projectSlug && tourSlug
        ? { type: 'guided-tour', projectSlug, tourSlug }
        : null;
    }
    case 'playground': {
      const projectSlug = asString(record.projectSlug);
      const playgroundSlug = asString(record.playgroundSlug);
      return projectSlug && playgroundSlug
        ? { type: 'playground', projectSlug, playgroundSlug }
        : null;
    }
    case 'external-link': {
      const url = asString(record.url);
      if (!url) return null;
      const label = asStringOrUndefined(record.label);
      return label
        ? { type: 'external-link', url, label }
        : { type: 'external-link', url };
    }
    case 'custom-content': {
      const content = asArray(record.content)
        .map(toContentBlock)
        .filter((block): block is TourStepContent => block !== null);
      return { type: 'custom-content', content };
    }
    case 'knowledge-check': {
      const questions = asArray(record.questions)
        .map(toKnowledgeQuestion)
        .filter((question): question is KnowledgeQuestion => question !== null);
      const passScorePercent = asIntOrUndefined(record.passScorePercent);
      return passScorePercent !== undefined
        ? { type: 'knowledge-check', questions, passScorePercent }
        : { type: 'knowledge-check', questions };
    }
    case 'practical-exercise': {
      const instructions = asString(record.instructions);
      if (!instructions) return null;
      const projectSlug = asStringOrUndefined(record.projectSlug);
      const criteria = asArray(record.criteria)
        .map(toExerciseCriterion)
        .filter((criterion): criterion is ExerciseCriterion => criterion !== null);
      const reflectionPrompt = asStringOrUndefined(record.reflectionPrompt);
      const resource: LearningResource = {
        type: 'practical-exercise',
        instructions,
        criteria,
        ...(projectSlug ? { projectSlug } : {}),
        ...(reflectionPrompt ? { reflectionPrompt } : {}),
      };
      return resource;
    }
    default:
      return null;
  }
}

function toLearningItem(value: unknown): LearningPathItem | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  const title = asString(record.title);
  const type = asOneOf(
    record.type,
    LEARNING_ITEM_TYPES,
    'project' as LearningItemType,
  );
  const resource = toLearningResource(record.resource);
  if (!id || !title || !resource) return null;
  const item: LearningPathItem = {
    id,
    title,
    type,
    order: asIntOrUndefined(record.order) ?? 0,
    required: asBoolean(record.required, true),
    resource,
  };
  const description = asStringOrUndefined(record.description);
  if (description) item.description = description;
  const estimatedDurationMinutes = asIntOrUndefined(
    record.estimatedDurationMinutes,
  );
  if (estimatedDurationMinutes !== undefined) {
    item.estimatedDurationMinutes = estimatedDurationMinutes;
  }
  const instructions = asStringOrUndefined(record.instructions);
  if (instructions) item.instructions = instructions;
  const completionCriteria = asStringArray(record.completionCriteria);
  if (completionCriteria.length > 0) item.completionCriteria = completionCriteria;
  return item;
}

function toLearningSection(value: unknown): LearningPathSection | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  const title = asString(record.title);
  if (!id || !title) return null;
  const section: LearningPathSection = {
    id,
    title,
    order: asIntOrUndefined(record.order) ?? 0,
    items: asArray(record.items)
      .map(toLearningItem)
      .filter((item): item is LearningPathItem => item !== null)
      .sort((a, b) => a.order - b.order),
  };
  const description = asStringOrUndefined(record.description);
  if (description) section.description = description;
  return section;
}

function toLearningPathSeo(value: unknown): LearningPathSeo | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const seo: LearningPathSeo = {};
  const title = asStringOrUndefined(record.title);
  if (title) seo.title = title;
  const description = asStringOrUndefined(record.description);
  if (description) seo.description = description;
  return seo.title || seo.description ? seo : undefined;
}

export function toLearningPath(doc: Document): LearningPath {
  const now = new Date();
  const publishedAt = asNullableDate(doc.publishedAt);
  const path: LearningPath = {
    id: asString(doc.id),
    slug: asString(doc.slug),
    title: asString(doc.title),
    difficulty: asOneOf(
      doc.difficulty,
      TOUR_DIFFICULTIES,
      'beginner' as const,
    ),
    audience: asOneOf(doc.audience, TOUR_AUDIENCES, 'general' as const),
    visibility: asOneOf(
      doc.visibility,
      DOC_VISIBILITIES,
      'private' as DocVisibility,
    ),
    status: asOneOf(
      doc.status,
      LEARNING_PATH_STATUSES,
      'draft' as LearningPathStatus,
    ),
    featured: asBoolean(doc.featured, false),
    order: asIntOrUndefined(doc.order) ?? 0,
    tags: asStringArray(doc.tags),
    prerequisites: asStringArray(doc.prerequisites),
    objectives: asStringArray(doc.objectives),
    outcomes: asStringArray(doc.outcomes),
    sections: asArray(doc.sections)
      .map(toLearningSection)
      .filter((section): section is LearningPathSection => section !== null)
      .sort((a, b) => a.order - b.order),
    createdAt: asRequiredDate(doc.createdAt, now),
    updatedAt: asRequiredDate(doc.updatedAt, now),
    publishedAt,
  };
  const subtitle = asStringOrUndefined(doc.subtitle);
  if (subtitle) path.subtitle = subtitle;
  const description = asStringOrUndefined(doc.description);
  if (description) path.description = description;
  const coverImage = toGalleryItem(doc.coverImage);
  if (coverImage) path.coverImage = coverImage;
  const category = asStringOrUndefined(doc.category);
  if (category) path.category = category;
  const audienceLabel = asStringOrUndefined(doc.audienceLabel);
  if (audienceLabel) path.audienceLabel = audienceLabel;
  const estimatedDurationMinutes = asIntOrUndefined(
    doc.estimatedDurationMinutes,
  );
  if (estimatedDurationMinutes !== undefined) {
    path.estimatedDurationMinutes = estimatedDurationMinutes;
  }
  const seo = toLearningPathSeo(doc.seo);
  if (seo) path.seo = seo;
  return path;
}
