import type { AdminRepository } from './admin.repository.js';
import type { AuthSessionRepository } from './auth-session.repository.js';
import type { CommunityRepository } from './community.repository.js';
import type { ProjectRepository } from './project.repository.js';
import type { QuestionRepository } from './question.repository.js';
import type { ThemeRepository } from './theme.repository.js';

export interface PublicRepositories {
  projects: ProjectRepository;
  themes: ThemeRepository;
  questions: QuestionRepository;
  community: CommunityRepository;
}

export interface AdminRepositories {
  admins: AdminRepository;
  sessions: AuthSessionRepository;
}
