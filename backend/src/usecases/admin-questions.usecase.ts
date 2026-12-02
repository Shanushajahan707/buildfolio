import type { QuestionTemplate } from '../entities/question.entity.js';
import type { PublicRepositories } from '../repositories/index.js';
import type {
  QuestionTemplatePatch,
  QuestionTemplateWrite,
} from '../repositories/question.repository.js';
import { AppError } from '../utils/app-error.js';
import { questionKeySchema } from '../validators/index.js';

async function requireProject(repos: PublicRepositories, slug: string): Promise<void> {
  const project = await repos.projects.findBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
}

async function requireTemplate(
  repos: PublicRepositories,
  key: string,
): Promise<QuestionTemplate> {
  if (!questionKeySchema.safeParse(key).success) {
    throw new AppError(400, 'Invalid question key', 'VALIDATION_ERROR');
  }
  const template = await repos.questions.findTemplateByKey(key);
  if (!template) {
    throw new AppError(404, 'Question template not found', 'QUESTION_NOT_FOUND');
  }
  return template;
}

export async function listQuestionTemplates(
  repos: PublicRepositories,
  status?: QuestionTemplate['status'],
): Promise<QuestionTemplate[]> {
  const all = await repos.questions.listAllTemplates();
  return status ? all.filter((template) => template.status === status) : all;
}

export async function createQuestionTemplate(
  repos: PublicRepositories,
  write: QuestionTemplateWrite,
): Promise<QuestionTemplate> {
  const existing = await repos.questions.findTemplateByKey(write.key);
  if (existing) {
    throw new AppError(409, 'A question template with this key already exists', 'QUESTION_EXISTS');
  }
  return repos.questions.saveTemplate(write);
}

export async function updateQuestionTemplate(
  repos: PublicRepositories,
  key: string,
  patch: QuestionTemplatePatch,
): Promise<QuestionTemplate> {
  const existing = await requireTemplate(repos, key);
  const next = {
    label: patch.label ?? existing.label,
    prompt: patch.prompt ?? existing.prompt,
    inputType: patch.inputType ?? existing.inputType,
    options: patch.options ?? existing.options,
    required: patch.required ?? existing.required,
    status: patch.status ?? existing.status,
  };
  if (next.inputType === 'select' && next.options.length === 0) {
    throw new AppError(422, 'Select questions require at least one option', 'QUESTION_INVALID');
  }
  const updated = await repos.questions.updateTemplate(key, next);
  return updated ?? existing;
}

export async function deleteQuestionTemplate(
  repos: PublicRepositories,
  key: string,
): Promise<void> {
  await requireTemplate(repos, key);
  const deleted = await repos.questions.deleteTemplateByKey(key);
  if (!deleted) {
    throw new AppError(404, 'Question template not found', 'QUESTION_NOT_FOUND');
  }
}

export async function listProjectAnswers(
  repos: PublicRepositories,
  projectSlug: string,
) {
  await requireProject(repos, projectSlug);
  return repos.questions.listAnswersForProject(projectSlug);
}

export async function upsertProjectAnswer(
  repos: PublicRepositories,
  projectSlug: string,
  templateKey: string,
  value: string,
) {
  await requireProject(repos, projectSlug);
  await requireTemplate(repos, templateKey);
  return repos.questions.upsertAnswer(projectSlug, templateKey, value);
}

export async function deleteProjectAnswer(
  repos: PublicRepositories,
  projectSlug: string,
  templateKey: string,
): Promise<void> {
  await requireProject(repos, projectSlug);
  const deleted = await repos.questions.deleteAnswer(projectSlug, templateKey);
  if (!deleted) {
    throw new AppError(404, 'Answer not found', 'ANSWER_NOT_FOUND');
  }
}
