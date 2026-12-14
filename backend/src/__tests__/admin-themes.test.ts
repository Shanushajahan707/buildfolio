import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../app.js';
import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import type { AdminUser, AuthSession } from '../entities/admin.entity.js';
import type { Project } from '../entities/project.entity.js';
import type { Theme } from '../entities/theme.entity.js';
import type {
  ThemePatch,
  ThemeRepository,
  ThemeWrite,
} from '../repositories/theme.repository.js';

process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef';
process.env.NODE_ENV = 'test';

const now = new Date('2026-12-03T00:00:00.000Z');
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

function createThemesRepo(): ThemeRepository {
  const themes = new Map<string, Theme>();
  let seq = 0;

  return {
    async findActivePublished() {
      return (
        [...themes.values()].find((t) => t.status === 'published' && t.isActive) ??
        null
      );
    },
    async findDefaultPublished() {
      return (
        [...themes.values()].find((t) => t.status === 'published' && t.isDefault) ??
        null
      );
    },
    async findPublishedBySlug(slug: string) {
      const theme = themes.get(slug);
      return theme && theme.status === 'published' ? theme : null;
    },
    async listPublished() {
      return [...themes.values()].filter((t) => t.status === 'published');
    },
    async listAll() {
      return [...themes.values()].sort((a, b) => a.name.localeCompare(b.name));
    },
    async findBySlug(slug: string) {
      return themes.get(slug) ?? null;
    },
    async insert(write: ThemeWrite) {
      const theme: Theme = {
        id: `theme-${++seq}`,
        ...write,
        isDefault: false,
        isActive: false,
        version: 1,
        publishedAt: write.status === 'published' ? new Date() : null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      themes.set(write.slug, theme);
      return theme;
    },
    async update(slug: string, patch: ThemePatch) {
      const existing = themes.get(slug);
      if (!existing) return null;
      if (patch.isDefault === true) {
        for (const theme of themes.values()) {
          if (theme.id !== existing.id) theme.isDefault = false;
        }
      }
      if (patch.isActive === true) {
        for (const theme of themes.values()) {
          if (theme.id !== existing.id) theme.isActive = false;
        }
      }
      const hasContentUpdate =
        patch.name !== undefined ||
        patch.description !== undefined ||
        patch.tokens !== undefined;
      const updated: Theme = {
        ...existing,
        ...Object.fromEntries(
          Object.entries(patch).filter(([, value]) => value !== undefined),
        ),
        version: hasContentUpdate ? existing.version + 1 : existing.version,
        updatedAt: new Date(),
      };
      themes.set(slug, updated);
      return updated;
    },
    async deleteBySlug(slug: string) {
      return themes.delete(slug);
    },
  };
}

function createProject(): Project {
  return {
    id: 'p1',
    slug: 'demo-project',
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
  };
}

function createPublicRepos(): PublicRepositories {
  const project = createProject();
  return {
    projects: {
      async listPublished() {
        return { items: [], nextCursor: null };
      },
      async findPublishedBySlug() {
        return null;
      },
      async findBySlug(slug: string) {
        return slug === project.slug ? project : null;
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
        return [project];
      },
      async listMediaReferences(publicId: string) {
        const referenced = project.sections.some((section) =>
          section.images?.some((image) => image.publicId === publicId),
        );
        return referenced ? [project] : [];
      },
      async countAll() {
        return 1;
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
    themes: createThemesRepo(),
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

async function authenticatedApp() {
  const { admin } = await createAdminDeps();
  const publicRepos = createPublicRepos();
  const app = createApp(publicRepos, admin);
  const login = await request(app)
    .post('/api/admin/auth/login')
    .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  const accessCookie = cookieValue(login.headers['set-cookie'], 'pu_at');
  return { app, accessCookie, themes: publicRepos.themes };
}

const validTheme = {
  slug: 'midnight',
  name: 'Midnight',
  description: 'Deep blue theme',
  tokens: {
    colors: {
      background: '#0b1020',
      surface: '#111a2e',
      raised: '#16213a',
      primary: '#60a5fa',
      accent: '#93c5fd',
      foreground: '#e5ecf7',
      muted: '#8ea0bf',
      border: '#22304d',
    },
  },
};

describe('admin themes', () => {
  it('requires authentication for theme management', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);
    const response = await request(app).get('/api/admin/themes');
    expect(response.status).toBe(401);
  });

  it('creates a draft theme and rejects duplicate slugs', async () => {
    const { app, accessCookie } = await authenticatedApp();

    const created = await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send(validTheme);
    expect(created.status).toBe(201);
    expect(created.body.slug).toBe('midnight');
    expect(created.body.status).toBe('draft');
    expect(created.body.isDefault).toBe(false);
    expect(created.body.isActive).toBe(false);

    const duplicate = await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send(validTheme);
    expect(duplicate.status).toBe(409);
  });

  it('validates hex colors and required fields', async () => {
    const { app, accessCookie } = await authenticatedApp();

    const badColor = await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send({
        ...validTheme,
        slug: 'bad-color',
        tokens: {
          colors: { ...validTheme.tokens.colors, accent: 'blue' },
        },
      });
    expect(badColor.status).toBe(400);

    const missingName = await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send({ ...validTheme, slug: 'no-name', name: '' });
    expect(missingName.status).toBe(400);
  });

  it('accepts optional world tokens and rejects invalid world values', async () => {
    const { app, accessCookie } = await authenticatedApp();

    const created = await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send({
        ...validTheme,
        slug: 'worldly',
        tokens: {
          ...validTheme.tokens,
          world: {
            environment: 'dev-nexus',
            sky: { top: '#0b1020', bottom: '#111a2e' },
            fog: { color: '#0b1020', density: 0.4 },
            terrain: { base: '#111a2e', emissive: '#60a5fa' },
            structures: { primary: '#16213a', emissive: '#93c5fd' },
            effects: { particles: true, energyStreams: false, intensity: 1.2 },
          },
        },
      });
    expect(created.status).toBe(201);
    expect(created.body.tokens.world.environment).toBe('dev-nexus');
    expect(created.body.tokens.world.fog.density).toBe(0.4);
    expect(created.body.tokens.world.effects.particles).toBe(true);

    const badWorldColor = await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send({
        ...validTheme,
        slug: 'bad-world',
        tokens: {
          ...validTheme.tokens,
          world: { fog: { color: 'mist' } },
        },
      });
    expect(badWorldColor.status).toBe(400);

    const badWorldDensity = await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send({
        ...validTheme,
        slug: 'bad-density',
        tokens: {
          ...validTheme.tokens,
          world: { fog: { density: 5 } },
        },
      });
    expect(badWorldDensity.status).toBe(400);
  });

  it('keeps legacy themes without world tokens valid', async () => {
    const { app, accessCookie } = await authenticatedApp();

    const created = await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send(validTheme);
    expect(created.status).toBe(201);
    expect(created.body.tokens.world).toBeUndefined();
  });

  it('updates theme content without changing lifecycle state', async () => {
    const { app, accessCookie } = await authenticatedApp();
    await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send(validTheme);

    const updated = await request(app)
      .patch('/api/admin/themes/midnight')
      .set('Cookie', accessCookie)
      .send({ name: 'Midnight Pro', description: null });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe('Midnight Pro');
    expect(updated.body.description).toBeNull();
    expect(updated.body.status).toBe('draft');
    expect(updated.body.version).toBe(2);
  });

  it('publishes, activates, and sets default with singleton flags', async () => {
    const { app, accessCookie } = await authenticatedApp();

    await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send(validTheme);
    const published = await request(app)
      .post('/api/admin/themes/midnight/publish')
      .set('Cookie', accessCookie);
    expect(published.status).toBe(200);
    expect(published.body.status).toBe('published');
    expect(published.body.publishedAt).toBeTruthy();
    expect(published.body.version).toBe(1);

    const activated = await request(app)
      .post('/api/admin/themes/midnight/activate')
      .set('Cookie', accessCookie);
    expect(activated.body.isActive).toBe(true);
    expect(activated.body.version).toBe(1);

    const defaulted = await request(app)
      .post('/api/admin/themes/midnight/default')
      .set('Cookie', accessCookie);
    expect(defaulted.body.isDefault).toBe(true);
    expect(defaulted.body.version).toBe(1);

    await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send({ ...validTheme, slug: 'dawn', name: 'Dawn' });
    await request(app)
      .post('/api/admin/themes/dawn/publish')
      .set('Cookie', accessCookie);
    await request(app)
      .post('/api/admin/themes/dawn/activate')
      .set('Cookie', accessCookie);
    await request(app)
      .post('/api/admin/themes/dawn/default')
      .set('Cookie', accessCookie);

    const list = await request(app)
      .get('/api/admin/themes')
      .set('Cookie', accessCookie);
    const midnight = list.body.items.find((t: Theme) => t.slug === 'midnight');
    const dawn = list.body.items.find((t: Theme) => t.slug === 'dawn');
    expect(midnight.isActive).toBe(false);
    expect(midnight.isDefault).toBe(false);
    expect(midnight.version).toBe(1);
    expect(dawn.isActive).toBe(true);
    expect(dawn.isDefault).toBe(true);
  });

  it('rejects activation and default for unpublished themes', async () => {
    const { app, accessCookie } = await authenticatedApp();
    await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send(validTheme);

    const activate = await request(app)
      .post('/api/admin/themes/midnight/activate')
      .set('Cookie', accessCookie);
    expect(activate.status).toBe(409);

    const setDefault = await request(app)
      .post('/api/admin/themes/midnight/default')
      .set('Cookie', accessCookie);
    expect(setDefault.status).toBe(409);
  });

  it('archives a published theme and clears its flags', async () => {
    const { app, accessCookie } = await authenticatedApp();
    await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send(validTheme);
    await request(app)
      .post('/api/admin/themes/midnight/publish')
      .set('Cookie', accessCookie);
    await request(app)
      .post('/api/admin/themes/midnight/activate')
      .set('Cookie', accessCookie);
    await request(app)
      .post('/api/admin/themes/midnight/default')
      .set('Cookie', accessCookie);

    const archived = await request(app)
      .post('/api/admin/themes/midnight/archive')
      .set('Cookie', accessCookie);
    expect(archived.status).toBe(200);
    expect(archived.body.status).toBe('archived');
    expect(archived.body.isActive).toBe(false);
    expect(archived.body.isDefault).toBe(false);
  });

  it('duplicates a theme as a new draft', async () => {
    const { app, accessCookie } = await authenticatedApp();
    await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send(validTheme);

    const duplicated = await request(app)
      .post('/api/admin/themes/midnight/duplicate')
      .set('Cookie', accessCookie);
    expect(duplicated.status).toBe(201);
    expect(duplicated.body.slug).toBe('midnight-copy');
    expect(duplicated.body.name).toBe('Midnight copy');
    expect(duplicated.body.status).toBe('draft');
    expect(duplicated.body.tokens.colors.primary).toBe('#60a5fa');
  });

  it('deletes a theme and returns 404 afterwards', async () => {
    const { app, accessCookie } = await authenticatedApp();
    await request(app)
      .post('/api/admin/themes')
      .set('Cookie', accessCookie)
      .send(validTheme);

    const removed = await request(app)
      .delete('/api/admin/themes/midnight')
      .set('Cookie', accessCookie);
    expect(removed.status).toBe(204);

    const detail = await request(app)
      .get('/api/admin/themes/midnight')
      .set('Cookie', accessCookie);
    expect(detail.status).toBe(404);
  });
});
