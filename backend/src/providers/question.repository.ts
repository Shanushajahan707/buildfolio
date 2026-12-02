import type { Db } from 'mongodb';
import type {
  QuestionRepository,
  QuestionTemplatePatch,
  QuestionTemplateWrite,
} from '../repositories/question.repository.js';
import { toProjectAnswer, toQuestionTemplate } from './question.mapper.js';

export function createQuestionRepository(db: Db): QuestionRepository {
  const templates = () => db.collection('question_templates');
  const answers = () => db.collection('project_answers');

  return {
    async listPublishedTemplates() {
      const docs = await templates()
        .find({ status: 'published' })
        .sort({ key: 1 })
        .toArray();
      return docs.map(toQuestionTemplate);
    },

    async listAnswersForProject(projectSlug: string) {
      const docs = await answers().find({ projectSlug }).sort({ templateKey: 1 }).toArray();
      return docs.map(toProjectAnswer);
    },

    async listTemplatesByKeys(keys: string[]) {
      if (keys.length === 0) {
        return [];
      }
      const docs = await templates()
        .find({ status: 'published', key: { $in: keys } })
        .toArray();
      return docs.map(toQuestionTemplate);
    },

    async listAllTemplates() {
      const docs = await templates().find({}).sort({ key: 1 }).toArray();
      return docs.map(toQuestionTemplate);
    },

    async findTemplateByKey(key: string) {
      const doc = await templates().findOne({ key });
      return doc ? toQuestionTemplate(doc) : null;
    },

    async saveTemplate(write: QuestionTemplateWrite) {
      const now = new Date();
      const existing = await templates().findOne({ key: write.key });
      if (existing) {
        const version = typeof existing.version === 'number' ? existing.version + 1 : 2;
        await templates().updateOne(
          { _id: existing._id },
          {
            $set: {
              label: write.label,
              prompt: write.prompt,
              inputType: write.inputType,
              options: write.options,
              required: write.required,
              status: write.status,
              version,
              updatedAt: now,
            },
          },
        );
        return toQuestionTemplate({ ...existing, ...write, version, updatedAt: now });
      }
      const doc = {
        ...write,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const result = await templates().insertOne(doc);
      return toQuestionTemplate({ _id: result.insertedId, ...doc });
    },

    async updateTemplate(key: string, patch: QuestionTemplatePatch) {
      const existing = await templates().findOne({ key });
      if (!existing) {
        return null;
      }
      const version = typeof existing.version === 'number' ? existing.version + 1 : 2;
      const updatedAt = new Date();
      await templates().updateOne(
        { _id: existing._id },
        { $set: { ...patch, version, updatedAt } },
      );
      return toQuestionTemplate({ ...existing, ...patch, version, updatedAt });
    },

    async deleteTemplateByKey(key: string) {
      const result = await templates().deleteOne({ key });
      return result.deletedCount > 0;
    },

    async upsertAnswer(projectSlug: string, templateKey: string, value: string) {
      const now = new Date();
      await answers().updateOne(
        { projectSlug, templateKey },
        {
          $set: { value, updatedAt: now },
          $setOnInsert: { projectSlug, templateKey, createdAt: now },
        },
        { upsert: true },
      );
      const doc = await answers().findOne({ projectSlug, templateKey });
      if (!doc) {
        throw new Error('Failed to persist project answer');
      }
      return toProjectAnswer(doc);
    },

    async deleteAnswer(projectSlug: string, templateKey: string) {
      const result = await answers().deleteOne({ projectSlug, templateKey });
      return result.deletedCount > 0;
    },
  };
}
