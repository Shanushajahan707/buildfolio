import type {
  ProjectAnswer,
  QuestionInputType,
  QuestionTemplate,
  QuestionTemplateStatus,
} from '../entities/question.entity.js';

export interface QuestionTemplateWrite {
  key: string;
  label: string;
  prompt: string;
  inputType: QuestionInputType;
  options: string[];
  required: boolean;
  status: QuestionTemplateStatus;
}

export type QuestionTemplatePatch = {
  [K in keyof Omit<QuestionTemplateWrite, 'key'>]?:
    | QuestionTemplateWrite[K]
    | undefined;
};

export interface QuestionRepository {
  listPublishedTemplates(): Promise<QuestionTemplate[]>;
  listAnswersForProject(projectSlug: string): Promise<ProjectAnswer[]>;
  listTemplatesByKeys(keys: string[]): Promise<QuestionTemplate[]>;
  listAllTemplates(): Promise<QuestionTemplate[]>;
  findTemplateByKey(key: string): Promise<QuestionTemplate | null>;
  saveTemplate(write: QuestionTemplateWrite): Promise<QuestionTemplate>;
  updateTemplate(key: string, patch: QuestionTemplatePatch): Promise<QuestionTemplate | null>;
  deleteTemplateByKey(key: string): Promise<boolean>;
  upsertAnswer(
    projectSlug: string,
    templateKey: string,
    value: string,
  ): Promise<ProjectAnswer>;
  deleteAnswer(projectSlug: string, templateKey: string): Promise<boolean>;
}
