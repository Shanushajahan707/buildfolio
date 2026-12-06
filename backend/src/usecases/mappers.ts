import type {
  PublicDiscussionDto,
  PublicFeedbackDto,
  PublicProjectAnswerDto,
  PublicProjectSummaryDto,
  PublicQuestionTemplateDto,
  PublicReplyDto,
  PublicThemeDto,
} from '../entities/public.dto.js';
import { VOTABLE_FEEDBACK_CATEGORIES } from '../entities/community.entity.js';
import type {
  DiscussionReply,
  ProjectDiscussion,
  ProjectFeedback,
} from '../entities/community.entity.js';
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

export function toPublicFeedbackDto(
  feedback: ProjectFeedback,
  viewerVoted: boolean,
  viewerIsAuthor: boolean,
): PublicFeedbackDto {
  return {
    id: feedback.id,
    projectSlug: feedback.projectSlug,
    category: feedback.category,
    title: feedback.title,
    content: feedback.content,
    authorName: feedback.author.name,
    status: feedback.status,
    adminResponse: feedback.adminResponse,
    adminResponseAt: feedback.adminResponseAt
      ? feedback.adminResponseAt.toISOString()
      : null,
    voteCount: feedback.voteCount,
    viewerVoted,
    canVote: VOTABLE_FEEDBACK_CATEGORIES.includes(feedback.category),
    pinned: feedback.pinned,
    viewerIsAuthor,
    createdAt: feedback.createdAt.toISOString(),
    updatedAt: feedback.updatedAt.toISOString(),
  };
}

export function toPublicDiscussionDto(
  discussion: ProjectDiscussion,
  viewerIsAuthor: boolean,
): PublicDiscussionDto {
  return {
    id: discussion.id,
    projectSlug: discussion.projectSlug,
    category: discussion.category,
    title: discussion.title,
    content: discussion.content,
    authorName: discussion.author.name,
    pinned: discussion.pinned,
    locked: discussion.locked,
    replyCount: discussion.replyCount,
    viewerIsAuthor,
    createdAt: discussion.createdAt.toISOString(),
    updatedAt: discussion.updatedAt.toISOString(),
  };
}

export function toPublicReplyDto(
  reply: DiscussionReply,
  viewerIsAuthor: boolean,
): PublicReplyDto {
  return {
    id: reply.id,
    discussionId: reply.discussionId,
    content: reply.content,
    authorName: reply.author.name,
    isAdminReply: reply.isAdminReply,
    viewerIsAuthor,
    createdAt: reply.createdAt.toISOString(),
    updatedAt: reply.updatedAt.toISOString(),
  };
}
