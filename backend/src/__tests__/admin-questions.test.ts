import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../app.js';
import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import type { AdminUser, AuthSession } from '../entities/admin.entity.js';
import type { Project } from '../entities/project.entity.js';
import type {
  ProjectAnswer,
  QuestionTemplate,
} from '../entities/question.entity.js';
import type { QuestionRepository, QuestionTemplateWrite } from '../repositories/question.repository.js';

process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef';
process.env.NODE_ENV = 'test';

const now = new Date('2026-12-02T00:00:00.000Z');
const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'correct-horse-battery';
const PROJECT_SLUG = 'demo-project';

function cookieValue(setCookie: unknown, name: string): string {
  const cookies = (Array.isArray(setCookie) ? setCookie : [setCookie]) as string[];
  const match = cookies.find((cookie) => cookie.startsWith(`${name}=`));
  if (!match) {
    throw new Error(`Missing ${name} cookie`);
  }
  return match.split(';')[0] ?? '';
}

async function createAdminDeps() {
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const adminUsers: AdminUser[] = [
    {
      id: 'admin-1',
      email: ADMIN_EMAIL,
      passwordHash,
      role: 'admin',
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ];
  const sessionStore: AuthSession[] = [];

  const admin: AdminRepositories = {
    admins: {
      async findByEmail(email: string) {
        return adminUsers.find((user) => user.email === email.toLowerCase()) ?? null;
      },
      async findById(id: string) {
        return adminUsers.find((user) => user.id === id) ?? null;
      },
      async count() {
        return adminUsers.length;
      },
      async create(user) {
        const created: AdminUser = {
          ...user,
          id: `admin-${adminUsers.length + 1}`,
          lastLoginAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        adminUsers.push(created);
        return created;
      },
      async touchLastLogin(id: string) {
        const user = adminUsers.find((entry) => entry.id === id);
        if (user) user.lastLoginAt = new Date();
      },
      async updatePasswordHash() {},
    },
    sessions: {
      async create(session) {
        const created: AuthSession = {
          ...session,
          id: `session-${sessionStore.length + 1}`,
          revokedAt: null,
          createdAt: new Date(),
        };
        sessionStore.push(created);
        return created;
      },
      async findActiveByTokenHash(tokenHash: string, at = new Date()) {
        return (
          sessionStore.find(
            (session) =>
              session.tokenHash === tokenHash &&
              session.revokedAt === null &&
              session.expiresAt > at,
          ) ?? null
        );
      },
      async revoke(id: string) {
        const session = sessionStore.find((entry) => entry.id === id);
        if (session) session.revokedAt = new Date();
      },
      async revokeAllForAdmin(adminId: string) {
        for (const session of sessionStore) {
          if (session.adminId === adminId) session.revokedAt = new Date();
        }
      },
    },
  };
  return { admin };
}

function createProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'p1',
    slug: PROJECT_SLUG,
    title: 'Demo',
    tagline: 'Demo project',
    shortDescription: 'Short',
    fullDescription: 'Full',
    category: 'personal',
    status: 'development',
    visibility: 'public',
    publication: 'published',
    technologies: [],
    accentColor: '#2dd4bf',
    isFeatured: false,
    displayOrder: 0,
    publishedAt: now,
    themeSlug: null,
    links: [],
    sections: [],
    story: null,
    seo: null,
    internalNotes: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function createQuestionsRepo(): QuestionRepository {
  const templates = new Map<string, QuestionTemplate>();
  const answers = new Map<string, ProjectAnswer>();
  let seq = 0;

  const toTemplate = (write: QuestionTemplateWrite, version: number): QuestionTemplate => ({
    id: `qt-${++seq}`,
    ...write,
    version,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return {
    async listPublishedTemplates() {
      return [...templates.values()].filter((t) => t.status === 'published');
    },
    async listAnswersForProject(projectSlug: string) {
      return [...answers.values()].filter((a) => a.projectSlug === projectSlug);
    },
    async listTemplatesByKeys(keys: string[]) {
      return [...templates.values()].filter(
        (t) => t.status === 'published' && keys.includes(t.key),
      );
    },
    async listAllTemplates() {
      return [...templates.values()].sort((a, b) => a.key.localeCompare(b.key));
    },
    async findTemplateByKey(key: string) {
      return templates.get(key) ?? null;
    },
    async saveTemplate(write: QuestionTemplateWrite) {
      const existing = templates.get(write.key);
      const template = toTemplate(write, (existing?.version ?? 0) + 1);
      templates.set(write.key, { ...template, id: existing?.id ?? template.id });
      return templates.get(write.key) as QuestionTemplate;
    },
    async updateTemplate(key: string, patch) {
      const existing = templates.get(key);
      if (!existing) return null;
      const updated: QuestionTemplate = {
        ...existing,
        ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)),
        version: existing.version + 1,
        updatedAt: new Date(),
      };
      templates.set(key, updated);
      return updated;
    },
    async deleteTemplateByKey(key: string) {
      return templates.delete(key);
    },
    async upsertAnswer(projectSlug: string, templateKey: string, value: string) {
      const existing = answers.get(`${projectSlug}:${templateKey}`);
      const answer: ProjectAnswer = {
        id: existing?.id ?? `ans-${++seq}`,
        projectSlug,
        templateKey,
        value,
        createdAt: existing?.createdAt ?? new Date(),
        updatedAt: new Date(),
      };
      answers.set(`${projectSlug}:${templateKey}`, answer);
      return answer;
    },
    async deleteAnswer(projectSlug: string, templateKey: string) {
      return answers.delete(`${projectSlug}:${templateKey}`);
    },
  };
}

function createPublicRepos(project: Project | null = createProject()): PublicRepositories {
  const questions = createQuestionsRepo();
  return {
    projects: {
      async listPublished() {
        return { items: [], nextCursor: null };
      },
      async findPublishedBySlug() {
        return null;
      },
      async findBySlug(slug: string) {
        return project && project.slug === slug ? project : null;
      },
      async listFeaturedPublished() {
        return [];
      },
      async listLatestPublished() {
        return [];
      },
      async listPublishedCategories() {
        return [];
      },
      async listPublishedTechnologies() {
        return [];
      },
      async explore() {
        return { items: [], total: 0, page: 1, limit: 12, totalPages: 1, nextCursor: null };
      },
      async suggestPublished() {
        return [];
      },
      async listDiscoveryFacets() {
        return {
          technologies: [],
          categories: [],
          statuses: [],
          approaches: [],
          complexities: [],
          years: [],
        };
      },
      async getTechnologyOverview() {
        return null;
      },
      async listPublishedForScoring() {
        return [];
      },
      async findPublishedBySlugs() {
        return [];
      },
      async listAll() {
        return project ? [project] : [];
      },
      async listMediaReferences(publicId: string) {
        const referenced = project?.sections.some((section) =>
          section.images?.some((image) => image.publicId === publicId),
        );
        return referenced && project ? [project] : [];
      },
      async countAll() {
        return project ? 1 : 0;
      },
      async save() {
        throw new Error('not implemented in test fake');
      },
      async setPublication() {
        return null;
      },
      async setVisibility() {
        return null;
      },
      async deleteBySlug() {
        return false;
      },
    },
    themes: {
      async findActivePublished() {
        return null;
      },
      async findDefaultPublished() {
        return null;
      },
      async findPublishedBySlug() {
        return null;
      },
      async listPublished() {
        return [];
      },
      async listAll() {
        return [];
      },
      async findBySlug() {
        return null;
      },
      async insert() {
        throw new Error('not implemented in test fake');
      },
      async update() {
        return null;
      },
      async deleteBySlug() {
        return false;
      },
    },
    questions,
  };
}

async function authenticatedApp() {
  const { admin } = await createAdminDeps();
  const publicRepos = createPublicRepos();
  const app = createApp(publicRepos, admin);
  const login = await request(app)
    .post('/api/admin/auth/login')
    .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  const accessCookie = cookieValue(login.headers['set-cookie'], 'pu_at');
  return { app, accessCookie, questions: publicRepos.questions };
}

const validTemplate = {
  key: 'biggest-challenge',
  label: 'Biggest challenge',
  prompt: 'What was the hardest part?',
  inputType: 'long-text',
  options: [],
  required: true,
  status: 'draft',
};

describe('admin question templates', () => {
  it('requires authentication for template management', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);
    const response = await request(app).get('/api/admin/questions/templates');
    expect(response.status).toBe(401);
  });

  it('creates, lists, updates, and deletes a template', async () => {
    const { app, accessCookie } = await authenticatedApp();

    const created = await request(app)
      .post('/api/admin/questions/templates')
      .set('Cookie', accessCookie)
      .send(validTemplate);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ key: 'biggest-challenge', status: 'draft' });

    const list = await request(app)
      .get('/api/admin/questions/templates')
      .set('Cookie', accessCookie);
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);

    const draftOnly = await request(app)
      .get('/api/admin/questions/templates?status=draft')
      .set('Cookie', accessCookie);
    expect(draftOnly.body.items).toHaveLength(1);

    const publishedOnly = await request(app)
      .get('/api/admin/questions/templates?status=published')
      .set('Cookie', accessCookie);
    expect(publishedOnly.body.items).toHaveLength(0);

    const updated = await request(app)
      .patch('/api/admin/questions/templates/biggest-challenge')
      .set('Cookie', accessCookie)
      .send({ status: 'published', required: false });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ status: 'published', required: false });

    const duplicate = await request(app)
      .post('/api/admin/questions/templates')
      .set('Cookie', accessCookie)
      .send(validTemplate);
    expect(duplicate.status).toBe(409);

    const removed = await request(app)
      .delete('/api/admin/questions/templates/biggest-challenge')
      .set('Cookie', accessCookie);
    expect(removed.status).toBe(204);

    const afterDelete = await request(app)
      .get('/api/admin/questions/templates')
      .set('Cookie', accessCookie);
    expect(afterDelete.body.items).toHaveLength(0);
  });

  it('rejects select questions without options', async () => {
    const { app, accessCookie } = await authenticatedApp();
    const response = await request(app)
      .post('/api/admin/questions/templates')
      .set('Cookie', accessCookie)
      .send({ ...validTemplate, key: 'pick-one', inputType: 'select' });
    expect(response.status).toBe(400);
  });

  it('manages project answers for existing templates and projects', async () => {
    const { app, accessCookie } = await authenticatedApp();

    await request(app)
      .post('/api/admin/questions/templates')
      .set('Cookie', accessCookie)
      .send({ ...validTemplate, status: 'published' });

    const upsert = await request(app)
      .put(`/api/admin/projects/${PROJECT_SLUG}/answers/biggest-challenge`)
      .set('Cookie', accessCookie)
      .send({ value: 'Real-time sync across devices.' });
    expect(upsert.status).toBe(200);
    expect(upsert.body.value).toBe('Real-time sync across devices.');

    const list = await request(app)
      .get(`/api/admin/projects/${PROJECT_SLUG}/answers`)
      .set('Cookie', accessCookie);
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);

    const missingProject = await request(app)
      .put('/api/admin/projects/nope/answers/biggest-challenge')
      .set('Cookie', accessCookie)
      .send({ value: 'x' });
    expect(missingProject.status).toBe(404);

    const removed = await request(app)
      .delete(`/api/admin/projects/${PROJECT_SLUG}/answers/biggest-challenge`)
      .set('Cookie', accessCookie);
    expect(removed.status).toBe(204);

    const afterDelete = await request(app)
      .get(`/api/admin/projects/${PROJECT_SLUG}/answers`)
      .set('Cookie', accessCookie);
    expect(afterDelete.body.items).toHaveLength(0);
  });
});
