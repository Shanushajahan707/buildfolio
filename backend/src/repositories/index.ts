import type { ProjectRepository } from './project.repository.js';
import type { QuestionRepository } from './question.repository.js';
import type { ThemeRepository } from './theme.repository.js';

export interface PublicRepositories {
  projects: ProjectRepository;
  themes: ThemeRepository;
  questions: QuestionRepository;
}
