export const QUESTION_INPUT_TYPES = [
  'short-text',
  'long-text',
  'url',
  'select',
] as const;
export type QuestionInputType = (typeof QUESTION_INPUT_TYPES)[number];

export const QUESTION_TEMPLATE_STATUSES = ['draft', 'published', 'archived'] as const;
export type QuestionTemplateStatus = (typeof QUESTION_TEMPLATE_STATUSES)[number];

export interface QuestionTemplate {
  id: string;
  key: string;
  label: string;
  prompt: string;
  inputType: QuestionInputType;
  options: string[];
  required: boolean;
  status: QuestionTemplateStatus;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectAnswer {
  id: string;
  projectSlug: string;
  templateKey: string;
  value: string;
  createdAt: Date;
  updatedAt: Date;
}
