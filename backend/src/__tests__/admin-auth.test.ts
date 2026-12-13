import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../app.js';
import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import type { AdminUser, AuthSession } from '../entities/admin.entity.js';
import type { AdminRepository } from '../repositories/admin.repository.js';
import type { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import type { Project } from '../entities/project.entity.js';

process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef';
process.env.NODE_ENV = 'test';

const now = new Date('2026-12-02T00:00:00.000Z');
const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'correct-horse-battery';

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

  const admins: AdminRepository = {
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
      if (user) {
        user.lastLoginAt = new Date();
      }
    },
    async updatePasswordHash(id: string, passwordHash: string) {
      const user = adminUsers.find((entry) => entry.id === id);
      if (user) {
        user.passwordHash = passwordHash;
      }
    },
  };

  const sessions: AuthSessionRepository = {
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
      if (session) {
        session.revokedAt = new Date();
      }
    },
    async revokeAllForAdmin(adminId: string) {
      for (const session of sessionStore) {
        if (session.adminId === adminId) {
          session.revokedAt = new Date();
        }
      }
    },
  };

  const admin: AdminRepositories = { admins, sessions };
  return { admin };
}

function createPublicRepos(): PublicRepositories {
  const emptyProject: Project[] = [];
  return {
    projects: {
      async listPublished() {
        return { items: [], nextCursor: null };
      },
      async findPublishedBySlug() {
        return null;
      },
      async findBySlug() {
        return null;
      },
      async listFeaturedPublished() {
        return [];
      },
      async listLatestPublished() {
        return [];
      },
      async listPublishedCategories() {
        return [{ category: 'personal' as const, count: 3 }];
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
        return emptyProject;
      },
      async listMediaReferences() {
        return [];
      },
      async countAll() {
        return 5;
      },
      async save(project) {
        return { ...project, id: 'p1' } as Project;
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
    questions: {
      async listPublishedTemplates() {
        return [];
      },
      async listAnswersForProject() {
        return [];
      },
      async listTemplatesByKeys() {
        return [];
      },
      async listAllTemplates() {
        return [];
      },
      async findTemplateByKey() {
        return null;
      },
      async saveTemplate() {
        throw new Error('not implemented in test fake');
      },
      async updateTemplate() {
        return null;
      },
      async deleteTemplateByKey() {
        return false;
      },
      async upsertAnswer() {
        throw new Error('not implemented in test fake');
      },
      async deleteAnswer() {
        return false;
      },
    },
  };
}

describe('admin auth', () => {
  it('logs in with valid credentials and sets http-only cookies', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const response = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });

    expect(response.status).toBe(200);
    expect(response.body.admin).toMatchObject({ email: ADMIN_EMAIL, role: 'admin' });
    expect(response.body).not.toHaveProperty('accessToken');
    expect(response.headers['set-cookie']).toBeDefined();
    cookieValue(response.headers['set-cookie'], 'pu_at');
    cookieValue(response.headers['set-cookie'], 'pu_rt');
  });

  it('returns the same error for wrong password and unknown email', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const wrongPassword = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: 'nobody@example.com', password: ADMIN_PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('protects /auth/me and admin routes behind the access token', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const anonymous = await request(app).get('/api/admin/auth/me');
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error.code).toBe('AUTH_REQUIRED');

    const diagnostics = await request(app).get('/api/admin/diagnostics');
    expect(diagnostics.status).toBe(401);
  });

  it('returns the admin profile for a valid access cookie', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const loginResponse = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const accessCookie = cookieValue(loginResponse.headers['set-cookie'], 'pu_at');

    const me = await request(app)
      .get('/api/admin/auth/me')
      .set('Cookie', accessCookie);

    expect(me.status).toBe(200);
    expect(me.body.admin.email).toBe(ADMIN_EMAIL);
  });

  it('rotates refresh tokens and rejects reuse of the old token', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const loginResponse = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const firstRefresh = cookieValue(loginResponse.headers['set-cookie'], 'pu_rt');

    const refreshed = await request(app)
      .post('/api/admin/auth/refresh')
      .set('Cookie', firstRefresh);
    expect(refreshed.status).toBe(200);

    const reuse = await request(app)
      .post('/api/admin/auth/refresh')
      .set('Cookie', firstRefresh);
    expect(reuse.status).toBe(401);
    expect(reuse.body.error.code).toBe('AUTH_SESSION_EXPIRED');
  });

  it('logs out by revoking the refresh session', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const loginResponse = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const refreshCookie = cookieValue(loginResponse.headers['set-cookie'], 'pu_rt');

    const logout = await request(app)
      .post('/api/admin/auth/logout')
      .set('Cookie', refreshCookie);
    expect(logout.status).toBe(200);

    const reuse = await request(app)
      .post('/api/admin/auth/refresh')
      .set('Cookie', refreshCookie);
    expect(reuse.status).toBe(401);
  });

  it('serves diagnostics to authenticated admins only', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const loginResponse = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const accessCookie = cookieValue(loginResponse.headers['set-cookie'], 'pu_at');

    const response = await request(app)
      .get('/api/admin/diagnostics')
      .set('Cookie', accessCookie);

    expect(response.status).toBe(200);
    expect(response.body.database).toBe('connected');
    expect(response.body.metrics.projectsTotal).toBe(5);
    expect(response.body.metrics.adminUsers).toBe(1);
  });

  it('rejects mutations from disallowed origins', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const loginResponse = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const accessCookie = cookieValue(loginResponse.headers['set-cookie'], 'pu_at');

    const response = await request(app)
      .post('/api/admin/projects')
      .set('Cookie', accessCookie)
      .set('Origin', 'https://evil.example.com')
      .send({});

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN_ORIGIN');
  });

  it('allows mutations from origins listed in ALLOWED_ORIGINS', async () => {
    process.env.ALLOWED_ORIGINS = 'https://staging.example.com';
    try {
      const { admin } = await createAdminDeps();
      const app = createApp(createPublicRepos(), admin);

      const response = await request(app)
        .post('/api/admin/auth/login')
        .set('Origin', 'https://staging.example.com')
        .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });

      expect(response.status).toBe(200);
    } finally {
      delete process.env.ALLOWED_ORIGINS;
    }
  });

  it('changes the password, revokes sessions, and rejects the old password', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const loginResponse = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const accessCookie = cookieValue(loginResponse.headers['set-cookie'], 'pu_at');

    const changed = await request(app)
      .post('/api/admin/auth/change-password')
      .set('Cookie', accessCookie)
      .send({ currentPassword: ADMIN_PASSWORD, newPassword: 'a-brand-new-password' });
    expect(changed.status).toBe(200);

    const oldLogin = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: 'a-brand-new-password' });
    expect(newLogin.status).toBe(200);
  });

  it('rejects change-password with a wrong current password', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const loginResponse = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    const accessCookie = cookieValue(loginResponse.headers['set-cookie'], 'pu_at');

    const response = await request(app)
      .post('/api/admin/auth/change-password')
      .set('Cookie', accessCookie)
      .send({ currentPassword: 'wrong-password', newPassword: 'a-brand-new-password' });
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('requires authentication for change-password', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const response = await request(app)
      .post('/api/admin/auth/change-password')
      .send({ currentPassword: 'x', newPassword: 'a-brand-new-password' });
    expect(response.status).toBe(401);
  });

  it(
    'rate limits repeated login attempts',
    async () => {
      const { admin } = await createAdminDeps();
      const app = createApp(createPublicRepos(), admin);

      let lastStatus = 0;
      for (let attempt = 0; attempt < 11; attempt += 1) {
        const response = await request(app)
          .post('/api/admin/auth/login')
          .send({ email: 'ratelimit@example.com', password: 'wrong' });
        lastStatus = response.status;
      }

      expect(lastStatus).toBe(429);
    },
    30000,
  );
});
