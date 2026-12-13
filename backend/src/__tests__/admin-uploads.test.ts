import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../app.js';
import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import type { AdminUser, AuthSession } from '../entities/admin.entity.js';
import type { AdminRepository } from '../repositories/admin.repository.js';
import type { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import type { Project } from '../entities/project.entity.js';
import type { MediaProvider, UploadSignature } from '../providers/cloudinary.provider.js';
import {
  createUploadSignature,
  deleteMedia,
} from '../usecases/admin-uploads.usecase.js';

process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef';
process.env.NODE_ENV = 'test';
process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
process.env.CLOUDINARY_API_KEY = 'test-key';
process.env.CLOUDINARY_API_SECRET = 'test-secret';

const now = new Date('2026-12-04T00:00:00.000Z');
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

function buildProject(overrides: Partial<Project> = {}): Project {
  return {
    id: '507f1f77bcf86cd799439011',
    slug: 'demo-project',
    title: 'Demo Project',
    tagline: 'A demo.',
    shortDescription: 'Short.',
    fullDescription: 'Full description.',
    category: 'personal',
    status: 'development',
    visibility: 'private',
    publication: 'draft',
    technologies: [],
    accentColor: '#2dd4bf',
    isFeatured: false,
    displayOrder: 1,
    publishedAt: null,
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

function createMediaProviderFake(): MediaProvider & { destroyed: string[] } {
  const destroyed: string[] = [];
  return {
    destroyed,
    isConfigured: () => true,
    cloudName: () => 'test-cloud',
    createUploadSignature({ folder, publicId }): UploadSignature {
      return {
        apiKey: 'test-key',
        cloudName: 'test-cloud',
        signature: 'fakesignature',
        timestamp: 1765000000,
        folder,
        publicId: publicId ?? 'generated-id',
        allowedFormats: 'jpg,jpeg,png,webp,gif,avif',
      };
    },
    async destroy(publicId: string) {
      destroyed.push(publicId);
      return publicId === 'pu/missing/asset' ? 'missing' : 'deleted';
    },
  };
}

function createPublicRepos(projects: Project[] = []): PublicRepositories {
  return {
    projects: {
      async listPublished() {
        return { items: [], nextCursor: null };
      },
      async findPublishedBySlug() {
        return null;
      },
      async findBySlug(slug: string) {
        return projects.find((project) => project.slug === slug) ?? null;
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
        return projects;
      },
      async listMediaReferences(publicId: string) {
        return projects.filter((project) =>
          project.sections.some((section) =>
            section.images?.some((image) => image.publicId === publicId),
          ),
        );
      },
      async countAll() {
        return projects.length;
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

async function createAdminDeps(): Promise<AdminRepositories> {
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
    async touchLastLogin() {},
    async updatePasswordHash() {},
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

  return { admins, sessions };
}

async function loginAndGetCookie(app: ReturnType<typeof createApp>): Promise<string> {
  const loginResponse = await request(app)
    .post('/api/admin/auth/login')
    .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  expect(loginResponse.status).toBe(200);
  return cookieValue(loginResponse.headers['set-cookie'], 'pu_at');
}

describe('upload routes', () => {
  it('requires admin authentication for signature and delete', async () => {
    const admin = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    const signature = await request(app).post('/api/admin/uploads/signature').send({});
    expect(signature.status).toBe(401);

    const remove = await request(app)
      .delete('/api/admin/uploads')
      .send({ publicId: 'pu/x/y' });
    expect(remove.status).toBe(401);
  });

  it('rejects mutations from disallowed origins', async () => {
    const admin = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);
    const cookie = await loginAndGetCookie(app);

    const response = await request(app)
      .post('/api/admin/uploads/signature')
      .set('Cookie', cookie)
      .set('Origin', 'https://evil.example.com')
      .send({});
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN_ORIGIN');
  });

  it('returns a signed upload payload for authenticated admins', async () => {
    const admin = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);
    const cookie = await loginAndGetCookie(app);

    const response = await request(app)
      .post('/api/admin/uploads/signature')
      .set('Cookie', cookie)
      .send({ projectSlug: 'demo-project' });

    expect(response.status).toBe(200);
    expect(response.body.upload).toMatchObject({
      apiKey: 'test-key',
      cloudName: 'test-cloud',
      folder: 'pu/demo-project',
      allowedFormats: 'jpg,jpeg,png,webp,gif,avif',
    });
    expect(typeof response.body.upload.signature).toBe('string');
    expect(typeof response.body.upload.timestamp).toBe('number');
    expect(typeof response.body.upload.publicId).toBe('string');
    expect(JSON.stringify(response.body)).not.toContain('test-secret');
  });

  it('rejects invalid delete payloads before touching the provider', async () => {
    const admin = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);
    const cookie = await loginAndGetCookie(app);

    const badId = await request(app)
      .delete('/api/admin/uploads')
      .set('Cookie', cookie)
      .send({ publicId: 'not-our-namespace' });
    expect(badId.status).toBe(400);

    const missing = await request(app)
      .delete('/api/admin/uploads')
      .set('Cookie', cookie)
      .send({});
    expect(missing.status).toBe(400);
  });

  it('returns 409 when deleting media referenced by a published project', async () => {
    const project = buildProject({
      publication: 'published',
      visibility: 'public',
      sections: [
        {
          id: 's1',
          type: 'gallery',
          images: [
            {
              url: 'https://res.cloudinary.com/test-cloud/image/upload/f_auto,q_auto,w_1600/pu/demo-project/abc.jpg',
              alt: '',
              publicId: 'pu/demo-project/abc',
            },
          ],
        },
      ],
    });
    const admin = await createAdminDeps();
    const app = createApp(createPublicRepos([project]), admin);
    const cookie = await loginAndGetCookie(app);

    const response = await request(app)
      .delete('/api/admin/uploads')
      .set('Cookie', cookie)
      .send({ publicId: 'pu/demo-project/abc', projectSlug: 'demo-project' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('MEDIA_IN_USE');
  });

  it('rate limits repeated signature requests', async () => {
    const admin = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);
    const cookie = await loginAndGetCookie(app);

    let lastStatus = 0;
    for (let attempt = 0; attempt < 31; attempt += 1) {
      const response = await request(app)
        .post('/api/admin/uploads/signature')
        .set('Cookie', cookie)
        .send({});
      lastStatus = response.status;
    }
    expect(lastStatus).toBe(429);
  }, 30000);
});

describe('upload signature usecase', () => {
  it('returns signed upload parameters without exposing the secret', () => {
    const media = createMediaProviderFake();
    const signature = createUploadSignature(media, { projectSlug: 'demo-project' });

    expect(signature.folder).toBe('pu/demo-project');
    expect(signature.apiKey).toBe('test-key');
    expect(signature.cloudName).toBe('test-cloud');
    expect(signature.signature).toBe('fakesignature');
    expect(JSON.stringify(signature)).not.toContain('test-secret');
  });

  it('uses the pu namespace when no project slug is provided', () => {
    const media = createMediaProviderFake();
    const signature = createUploadSignature(media, {});
    expect(signature.folder).toBe('pu');
  });

  it('rejects invalid project slugs', () => {
    const media = createMediaProviderFake();
    try {
      createUploadSignature(media, { projectSlug: 'Bad Slug!' });
      throw new Error('expected validation error');
    } catch (error) {
      expect(error).toMatchObject({ statusCode: 400 });
    }
  });

  it('fails closed when media storage is not configured', () => {
    const media: MediaProvider = {
      isConfigured: () => false,
      cloudName: () => null,
      createUploadSignature: () => {
        throw new Error('should not be called');
      },
      destroy: async () => 'deleted',
    };
    try {
      createUploadSignature(media, {});
      throw new Error('expected configuration error');
    } catch (error) {
      expect(error).toMatchObject({
        statusCode: 503,
        code: 'MEDIA_NOT_CONFIGURED',
      });
    }
  });
});

describe('media delete usecase', () => {
  it('deletes an unreferenced asset inside the pu namespace', async () => {
    const media = createMediaProviderFake();
    const repos = createPublicRepos();

    await expect(
      deleteMedia(repos, media, { publicId: 'pu/demo-project/abc123' }),
    ).resolves.toEqual({ deleted: true });
    expect(media.destroyed).toEqual(['pu/demo-project/abc123']);
  });

  it('rejects public IDs outside the pu namespace', async () => {
    const media = createMediaProviderFake();
    const repos = createPublicRepos();

    await expect(
      deleteMedia(repos, media, { publicId: 'other-cloud/asset' }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      deleteMedia(repos, media, { publicId: 'pu/../escape' }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(media.destroyed).toEqual([]);
  });

  it('blocks deletion when a published project references the asset', async () => {
    const media = createMediaProviderFake();
    const project = buildProject({
      publication: 'published',
      visibility: 'public',
      sections: [
        {
          id: 's1',
          type: 'gallery',
          images: [{ url: 'https://res.cloudinary.com/x/upload/a.jpg', alt: '', publicId: 'pu/demo-project/abc' }],
        },
      ],
    });
    const repos = createPublicRepos([project]);

    await expect(
      deleteMedia(repos, media, {
        publicId: 'pu/demo-project/abc',
        projectSlug: 'demo-project',
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: 'MEDIA_IN_USE' });
    expect(media.destroyed).toEqual([]);
  });

  it('blocks deletion when another project references the asset', async () => {
    const media = createMediaProviderFake();
    const owner = buildProject({
      slug: 'owner-project',
      sections: [
        {
          id: 's1',
          type: 'gallery',
          images: [{ url: 'https://res.cloudinary.com/x/upload/a.jpg', alt: '', publicId: 'pu/shared/abc' }],
        },
      ],
    });
    const repos = createPublicRepos([owner]);

    await expect(
      deleteMedia(repos, media, {
        publicId: 'pu/shared/abc',
        projectSlug: 'different-project',
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: 'MEDIA_IN_USE' });
  });

  it('allows deletion when only the editing draft project references the asset', async () => {
    const media = createMediaProviderFake();
    const project = buildProject({
      slug: 'demo-project',
      publication: 'draft',
      sections: [
        {
          id: 's1',
          type: 'gallery',
          images: [{ url: 'https://res.cloudinary.com/x/upload/a.jpg', alt: '', publicId: 'pu/demo-project/abc' }],
        },
      ],
    });
    const repos = createPublicRepos([project]);

    await expect(
      deleteMedia(repos, media, {
        publicId: 'pu/demo-project/abc',
        projectSlug: 'demo-project',
      }),
    ).resolves.toEqual({ deleted: true });
    expect(media.destroyed).toEqual(['pu/demo-project/abc']);
  });

  it('returns 404 when the provider reports the asset missing', async () => {
    const media = createMediaProviderFake();
    const repos = createPublicRepos();

    await expect(
      deleteMedia(repos, media, { publicId: 'pu/missing/asset' }),
    ).rejects.toMatchObject({ statusCode: 404, code: 'MEDIA_NOT_FOUND' });
  });

  it('maps provider failures to a safe 502', async () => {
    const media: MediaProvider = {
      isConfigured: () => true,
      cloudName: () => 'test-cloud',
      createUploadSignature: () => {
        throw new Error('unused');
      },
      destroy: async () => {
        throw new Error('cloudinary down');
      },
    };
    const repos = createPublicRepos();

    await expect(
      deleteMedia(repos, media, { publicId: 'pu/x/y' }),
    ).rejects.toMatchObject({ statusCode: 502, code: 'MEDIA_PROVIDER_ERROR' });
  });
});
