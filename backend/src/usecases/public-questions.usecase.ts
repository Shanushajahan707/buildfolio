import type { PublicQuestionTemplateDto } from '../entities/public.dto.js';
import type { PublicRepositories } from '../repositories/index.js';
import { toPublicQuestionTemplate } from './mappers.js';

export async function listPublicQuestionTemplates(
  repos: PublicRepositories,
): Promise<PublicQuestionTemplateDto[]> {
  const templates = await repos.questions.listPublishedTemplates();
  return templates.map(toPublicQuestionTemplate);
}
