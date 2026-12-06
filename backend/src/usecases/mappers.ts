import type {
  PublicProjectAnswerDto,
  PublicProjectSummaryDto,
  PublicQuestionTemplateDto,
  PublicThemeDto,
} from '../entities/public.dto.js';
import type { Project } from '../entities/project.entity.js';
import type { ProjectAnswer, QuestionTemplate } from '../entities/question.entity.js';
import type { Theme } from '../entities/theme.entity.js';

function toIso(date: Date | null): string | null {
  return date ? date.toISOString() : null;
}

export function toPublicProjectSummary(project: Project): PublicProjectSummaryDto {
  return {
    id: project.id,
    slug: project.slug,
    title: project.title,
    tagline: project.tagline,
    shortDescription: project.shortDescription,
    category: project.category,
    status: project.status,
    technologies: project.technologies,
    accentColor: project.accentColor,
    isFeatured: project.isFeatured,
    displayOrder: project.displayOrder,
    publishedAt: toIso(project.publishedAt),
    updatedAt: toIso(project.updatedAt),
  };
}

export function toPublicTheme(theme: Theme): PublicThemeDto {
  return {
    slug: theme.slug,
    name: theme.name,
    description: theme.description,
    tokens: theme.tokens,
    version: theme.version,
    publishedAt: toIso(theme.publishedAt),
  };
}

export function toPublicQuestionTemplate(
  template: QuestionTemplate,
): PublicQuestionTemplateDto {
  return {
    key: template.key,
    label: template.label,
    prompt: template.prompt,
    inputType: template.inputType,
    options: template.options,
    required: template.required,
  };
}

export function toPublicProjectAnswer(
  answer: ProjectAnswer,
  label: string,
): PublicProjectAnswerDto {
  return {
    questionKey: answer.templateKey,
    label,
    value: answer.value,
  };
}
