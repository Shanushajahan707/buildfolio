import type { Document, ObjectId } from 'mongodb';
import type {
  ProjectAnswer,
  QuestionInputType,
  QuestionTemplate,
  QuestionTemplateStatus,
} from '../entities/question.entity.js';

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.length > 0)
    : [];
}

function toId(doc: Document): string {
  const id = doc._id as ObjectId;
  return typeof id?.toHexString === 'function' ? id.toHexString() : String(id);
}

export function toQuestionTemplate(doc: Document): QuestionTemplate {
  return {
    id: toId(doc),
    key: asString(doc.key),
    label: asString(doc.label),
    prompt: asString(doc.prompt),
    inputType: asString(doc.inputType, 'short-text') as QuestionInputType,
    options: asStringArray(doc.options),
    required: doc.required === true,
    status: asString(doc.status, 'draft') as QuestionTemplateStatus,
    version: typeof doc.version === 'number' ? doc.version : 1,
    createdAt: asDate(doc.createdAt) ?? new Date(0),
    updatedAt: asDate(doc.updatedAt) ?? new Date(0),
  };
}

export function toProjectAnswer(doc: Document): ProjectAnswer {
  return {
    id: toId(doc),
    projectSlug: asString(doc.projectSlug),
    templateKey: asString(doc.templateKey),
    value: asString(doc.value),
    createdAt: asDate(doc.createdAt) ?? new Date(0),
    updatedAt: asDate(doc.updatedAt) ?? new Date(0),
  };
}
