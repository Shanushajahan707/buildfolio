import type { Db } from 'mongodb';
import type { QuestionRepository } from '../repositories/question.repository.js';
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
  };
}
