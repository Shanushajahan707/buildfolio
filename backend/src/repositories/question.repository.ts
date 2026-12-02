import type { ProjectAnswer, QuestionTemplate } from '../entities/question.entity.js';

export interface QuestionRepository {
  listPublishedTemplates(): Promise<QuestionTemplate[]>;
  listAnswersForProject(projectSlug: string): Promise<ProjectAnswer[]>;
  listTemplatesByKeys(keys: string[]): Promise<QuestionTemplate[]>;
}
