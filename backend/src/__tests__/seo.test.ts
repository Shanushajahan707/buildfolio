import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../app.js';
import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import type { AdminUser, AuthSession } from '../entities/admin.entity.js';
import type { AdminRepository } from '../repositories/admin.repository.js';
import type { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import type { Project } from '../entities/project.entity.js';
import type { ProjectSeo } from '../entities/seo.entity.js';
import { seoSchema } from '../validators/index.js';
import {
  isAllowedCanonicalUrl,
  getAllowedSiteOrigins,
} from '../config/site.js';
import { resolveProjectSeo } from '../usecases/seo-metadata.usecase.js';
import {
  auditProject,
  buildAuditContext,
} from '../usecases/seo-audit.usecase.js';
import {
  computeIncomingLinkCounts,
  scoreInternalLink,
  topInternalLinkSuggestions,
} from '../usecases/seo-links.usecase.js';

const now = new Date('2026-12-02T00:00:00.000Z');
process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef';
process.env.NODE_ENV = 'test';
process.env.PUBLIC_SITE_URL = 'https://portfolio.example.com';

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
    slug: 'belles-rental-management',
    title: 'Belles Rental Management',
    tagline: 'Rental operations, minus the spreadsheet chaos.',
    shortDescription: 'Rental inventory and booking workflows.',
    fullDescription:
      'A full operational surface for rental businesses with inventory, booking, and reporting workflows built for day-to-day use by real teams.',
    category: 'client',
    status: 'live',
    visibility: 'public',
    publication: 'published',
    technologies: [{ name: 'Angular', category: 'frontend' }],
    accentColor: '#5eead4',
    isFeatured: true,
    displayOrder: 1,
    approach: 'coded',
    complexity: 'moderate',
    publishedAt: now,
    themeSlug: 'midnight-teal',
    links: [],
    sections: [
      {
        id: 's1',
        type: 'rich-text',
        title: 'Overview',
        body: 'Story body with enough content to look substantive for the audit engine checks.',
      },
    ],
    story: null,
    seo: null,
    internalNotes: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

const richProject = buildProject();
const relatedProject = buildProject({
  id: '507f1f77bcf86cd799439012',
  slug: 'angular-field-ops',
  title: 'Angular Field Ops',
  tagline: 'Field operations dashboard for service crews.',
  technologies: [
    { name: 'Angular', category: 'frontend' },
    { name: 'Node.js', category: 'backend' },
  ],
});
const sparseProject = buildProject({
  id: '507f1f77bcf86cd799439013',
  slug: 'barebones-tool',
  title: 'Barebones Tool',
  tagline: '',
  shortDescription: '',
  fullDescription: '',
  technologies: [],
  sections: [],
  story: null,
});

const allProjects = [richProject, relatedProject, sparseProject];

function createPublicRepos(projects: Project[]): PublicRepositories {
  return {
    projects: {
      async listPublished() {
        return { items: [], nextCursor: null };
      },
      async findPublishedBySlug(slug: string) {
        const project = projects.find((p) => p.slug === slug);
        return project &&
          project.publication === 'published' &&
          project.visibility === 'public'
          ? project
          : null;
      },
      async findBySlug(slug: string) {
        return projects.find((p) => p.slug === slug) ?? null;
      },
      async save(project) {
        const existing = projects.find((p) => p.slug === project.slug);
        const merged: Project = {
          ...(existing ?? buildProject({ slug: project.slug })),
          ...project,
          id: existing?.id ?? `id-${project.slug}`,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        } as Project;
        const index = projects.findIndex((p) => p.slug === project.slug);
        if (index >= 0) {
          projects[index] = merged;
        } else {
          projects.push(merged);
        }
        return merged;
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
        return projects.filter(
          (p) => p.publication === 'published' && p.visibility === 'public',
        );
      },
      async findPublishedBySlugs(slugs: string[]) {
        return projects.filter(
          (p) =>
            p.publication === 'published' &&
            p.visibility === 'public' &&
            slugs.includes(p.slug),
        );
      },
      async listAll() {
        return projects;
      },
      async listMediaReferences() {
        return [];
      },
      async countAll() {
        return projects.length;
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
      if (user) user.lastLoginAt = new Date();
    },
    async updatePasswordHash(id: string, hash: string) {
      const user = adminUsers.find((entry) => entry.id === id);
      if (user) user.passwordHash = hash;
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
      if (session) session.revokedAt = new Date();
    },
    async revokeAllForAdmin(adminId: string) {
      for (const session of sessionStore) {
        if (session.adminId === adminId) session.revokedAt = new Date();
      }
    },
  };

  return { admin: { admins, sessions } satisfies AdminRepositories };
}

async function loginCookie(app: ReturnType<typeof createApp>): Promise<string> {
  const response = await request(app)
    .post('/api/admin/auth/login')
    .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  expect(response.status).toBe(200);
  return cookieValue(response.headers['set-cookie'], 'pu_at');
}

describe('seo schema validation', () => {
  it('accepts a fully populated seo object', () => {
    const seo: ProjectSeo = {
      metaTitle: 'Custom title',
      metaDescription: 'A description.',
      canonicalUrl: '/projects/custom',
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: 'OG title',
      ogImage: 'https://cdn.example.com/img.png',
      twitterTitle: 'Tweet title',
      focusKeywords: ['react', 'saas'],
      secondaryKeywords: ['dashboard'],
      imageAltText: 'Screenshot of the dashboard',
      structuredDataEnabled: true,
    };
    expect(seoSchema.safeParse(seo).success).toBe(true);
  });

  it('rejects over-length titles and descriptions', () => {
    expect(
      seoSchema.safeParse({ metaTitle: 'x'.repeat(71) }).success,
    ).toBe(false);
    expect(
      seoSchema.safeParse({ metaDescription: 'x'.repeat(201) }).success,
    ).toBe(false);
  });

  it('rejects non-http(s) image URLs and protocol-relative paths', () => {
    expect(seoSchema.safeParse({ ogImage: 'javascript:alert(1)' }).success).toBe(false);
    expect(seoSchema.safeParse({ ogImage: '//evil.example.com/x.png' }).success).toBe(false);
    expect(seoSchema.safeParse({ twitterImage: 'ftp://example.com/x.png' }).success).toBe(false);
    expect(seoSchema.safeParse({ ogImage: '/media/cover.png' }).success).toBe(true);
  });

  it('limits keyword array sizes', () => {
    expect(
      seoSchema.safeParse({ focusKeywords: Array(11).fill('kw') }).success,
    ).toBe(false);
    expect(
      seoSchema.safeParse({ secondaryKeywords: Array(21).fill('kw') }).success,
    ).toBe(false);
  });
});

describe('canonical URL safety', () => {
  it('allows site-relative paths', () => {
    expect(isAllowedCanonicalUrl('/projects/my-project')).toBe(true);
    expect(isAllowedCanonicalUrl('//evil.example.com')).toBe(false);
  });

  it('allows absolute URLs on configured site origins only', () => {
    expect(isAllowedCanonicalUrl('https://portfolio.example.com/projects/x')).toBe(true);
    // Only the configured https origin is allowed — the http variant is rejected.
    expect(isAllowedCanonicalUrl('http://portfolio.example.com/projects/x')).toBe(false);
    expect(isAllowedCanonicalUrl('https://evil.example.com/projects/x')).toBe(false);
    expect(isAllowedCanonicalUrl('javascript:alert(1)')).toBe(false);
    expect(getAllowedSiteOrigins().has('https://portfolio.example.com')).toBe(true);
  });
});

describe('resolveProjectSeo', () => {
  it('generates fallbacks from project content when seo is empty', () => {
    const resolved = resolveProjectSeo(richProject);
    expect(resolved.title).toBe('Belles Rental Management — Project Universe');
    expect(resolved.description).toContain('Rental operations');
    expect(resolved.canonicalUrl).toBe(
      'https://portfolio.example.com/projects/belles-rental-management',
    );
    expect(resolved.robotsIndex).toBe(true);
    expect(resolved.robotsFollow).toBe(true);
    expect(resolved.structuredDataEnabled).toBe(true);
  });

  it('prefers custom seo values over fallbacks', () => {
    const project = buildProject({
      seo: {
        metaTitle: 'Custom Title',
        metaDescription: 'Custom description here.',
        canonicalUrl: '/projects/alias',
        robotsIndex: false,
        ogTitle: 'Share me',
        ogImage: '/media/custom.png',
        twitterImage: 'https://portfolio.example.com/media/tw.png',
        structuredDataEnabled: false,
      },
    });
    const resolved = resolveProjectSeo(project);
    expect(resolved.title).toBe('Custom Title');
    expect(resolved.description).toBe('Custom description here.');
    expect(resolved.canonicalUrl).toBe('https://portfolio.example.com/projects/alias');
    expect(resolved.robotsIndex).toBe(false);
    expect(resolved.openGraph.title).toBe('Share me');
    expect(resolved.openGraph.image).toBe('https://portfolio.example.com/media/custom.png');
    expect(resolved.twitter.image).toBe('https://portfolio.example.com/media/tw.png');
    expect(resolved.structuredDataEnabled).toBe(false);
  });

  it('falls back twitter fields to open graph then meta', () => {
    const resolved = resolveProjectSeo(
      buildProject({ seo: { ogTitle: 'Only OG' } }),
    );
    expect(resolved.twitter.title).toBe('Only OG');
    expect(resolved.twitter.description).toBe(resolved.openGraph.description);
    expect(resolved.twitter.card).toBe('summary');
  });
});

describe('seo audit engine', () => {
  it('produces deterministic scores and category breakdowns', () => {
    const ctx = buildAuditContext(allProjects);
    const rich = auditProject(richProject, ctx);
    const sparse = auditProject(sparseProject, ctx);

    expect(rich.score).toBeGreaterThan(sparse.score);
    expect(rich.score).toBeGreaterThanOrEqual(0);
    expect(rich.score).toBeLessThanOrEqual(100);
    expect(rich.categories).toHaveLength(6);
    expect(rich.categories.every((c) => c.label.length > 0)).toBe(true);

    // Determinism: same input → same output
    const again = auditProject(richProject, ctx);
    expect(again.score).toBe(rich.score);
    expect(again.issues.map((i) => i.id)).toEqual(rich.issues.map((i) => i.id));
  });

  it('flags critical issues on sparse projects', () => {
    const ctx = buildAuditContext(allProjects);
    const audit = auditProject(sparseProject, ctx);
    const ids = audit.issues.map((i) => i.id);
    expect(ids).toContain('content.technologies-missing');
    expect(ids).toContain('meta.description-missing');
    expect(audit.issues.some((i) => i.severity === 'critical')).toBe(true);
  });

  it('detects duplicate resolved titles across projects', () => {
    const dupe = buildProject({
      id: '507f1f77bcf86cd799439014',
      slug: 'belles-copy',
      title: 'Belles Rental Management',
    });
    const projects = [richProject, dupe];
    const ctx = buildAuditContext(projects);
    const audit = auditProject(richProject, ctx);
    expect(audit.issues.map((i) => i.id)).toContain('meta.duplicate-title');
  });

  it('flags invalid custom canonical URLs', () => {
    const project = buildProject({
      seo: { canonicalUrl: 'https://evil.example.com/hijack' },
    });
    const ctx = buildAuditContext([project]);
    const audit = auditProject(project, ctx);
    expect(audit.issues.map((i) => i.id)).toContain('meta.canonical-invalid');
  });

  it('marks ineligible projects as not eligible', () => {
    const draft = buildProject({ publication: 'draft' });
    const ctx = buildAuditContext([draft]);
    const audit = auditProject(draft, ctx);
    expect(audit.eligible).toBe(false);
  });
});

describe('internal link intelligence', () => {
  it('scores shared technologies and categories with explainable reasons', () => {
    const result = scoreInternalLink(richProject, relatedProject);
    expect(result.score).toBeGreaterThan(0);
    expect(result.reasons.join(' ')).toContain('Angular');
    expect(result.reasons.join(' ')).toContain('category');
  });

  it('suggests related projects ordered by score', () => {
    const suggestions = topInternalLinkSuggestions(richProject, allProjects);
    expect(suggestions[0]?.targetSlug).toBe('angular-field-ops');
    expect(suggestions[0]?.reasons.length).toBeGreaterThan(0);
    expect(suggestions.some((s) => s.targetSlug === richProject.slug)).toBe(false);
  });

  it('counts incoming links from related projects', () => {
    const counts = computeIncomingLinkCounts(allProjects);
    expect(counts.get('angular-field-ops')).toBeGreaterThanOrEqual(1);
    expect(counts.get('belles-rental-management')).toBeGreaterThanOrEqual(1);
  });
});

describe('admin seo endpoints', () => {
  it('requires admin authentication', async () => {
    const app = createApp(createPublicRepos([...allProjects]));

    for (const path of [
      '/api/admin/seo/overview',
      '/api/admin/seo/projects',
      '/api/admin/seo/internal-links',
      '/api/admin/seo/insights',
    ]) {
      const response = await request(app).get(path);
      expect(response.status).toBe(401);
    }
    const post = await request(app).post('/api/admin/seo/audit/run');
    expect(post.status).toBe(401);
  });

  it('returns an overview with scores and issue counts', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos([...allProjects]), admin);
    const cookie = await loginCookie(app);

    const response = await request(app)
      .get('/api/admin/seo/overview')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.overview.totalProjects).toBe(3);
    expect(response.body.overview.averageScore).toBeGreaterThan(0);
    expect(response.body.overview.categoryAverages).toHaveLength(6);
    expect(response.body.overview.criticalIssues).toBeGreaterThan(0);
  });

  it('lists project rows with resolved metadata', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos([...allProjects]), admin);
    const cookie = await loginCookie(app);

    const response = await request(app)
      .get('/api/admin/seo/projects?sort=score-asc')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(3);
    expect(response.body.items[0].slug).toBe('barebones-tool');
    expect(response.body.items[0].metaTitle).toContain('Barebones Tool');
    expect(response.body.items[0].score).toBeLessThan(
      response.body.items[2].score,
    );
  });

  it('filters rows by severity', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos([...allProjects]), admin);
    const cookie = await loginCookie(app);

    const response = await request(app)
      .get('/api/admin/seo/projects?severity=critical')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
    expect(
      response.body.items.every((row: { critical: number }) => row.critical > 0),
    ).toBe(true);
  });

  it('returns project SEO detail with audit and link suggestions', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos([...allProjects]), admin);
    const cookie = await loginCookie(app);

    const response = await request(app)
      .get('/api/admin/seo/projects/belles-rental-management')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.project.slug).toBe('belles-rental-management');
    expect(response.body.audit.score).toBeGreaterThan(0);
    expect(response.body.resolved.canonicalUrl).toContain(
      '/projects/belles-rental-management',
    );
    expect(response.body.internalLinks.outgoing[0]?.targetSlug).toBe(
      'angular-field-ops',
    );
  });

  it('updates seo via PATCH and rejects unsafe canonical URLs', async () => {
    const { admin } = await createAdminDeps();
    const projects = [...allProjects];
    const app = createApp(createPublicRepos(projects), admin);
    const cookie = await loginCookie(app);

    const bad = await request(app)
      .patch('/api/admin/seo/projects/belles-rental-management')
      .set('Cookie', cookie)
      .send({ canonicalUrl: 'https://evil.example.com/x' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');

    const good = await request(app)
      .patch('/api/admin/seo/projects/belles-rental-management')
      .set('Cookie', cookie)
      .send({
        metaTitle: 'Custom SEO Title',
        metaDescription: 'A custom description for search results.',
        canonicalUrl: '/projects/belles-rental-management',
        robotsIndex: true,
        ogImage: '/media/cover.png',
        focusKeywords: ['rental', 'angular'],
        structuredDataEnabled: true,
      });
    expect(good.status).toBe(200);
    expect(good.body.seo.metaTitle).toBe('Custom SEO Title');
    expect(good.body.seo.focusKeywords).toEqual(['rental', 'angular']);
    expect(good.body.resolved.title).toBe('Custom SEO Title');

    const stored = projects.find((p) => p.slug === 'belles-rental-management');
    expect(stored?.seo?.metaTitle).toBe('Custom SEO Title');
  });

  it('clears seo fields when sent empty values', async () => {
    const { admin } = await createAdminDeps();
    const projects = [
      buildProject({
        seo: { metaTitle: 'Old Title', metaDescription: 'Old description.' },
      }),
      ...allProjects.slice(1),
    ];
    const app = createApp(createPublicRepos(projects), admin);
    const cookie = await loginCookie(app);

    const response = await request(app)
      .patch('/api/admin/seo/projects/belles-rental-management')
      .set('Cookie', cookie)
      .send({ metaTitle: '' });
    expect(response.status).toBe(200);
    expect(response.body.seo?.metaTitle).toBeUndefined();
    expect(response.body.seo?.metaDescription).toBe('Old description.');
  });

  it('runs an audit and returns internal link reports', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos([...allProjects]), admin);
    const cookie = await loginCookie(app);

    const audit = await request(app)
      .post('/api/admin/seo/audit/run')
      .set('Cookie', cookie);
    expect(audit.status).toBe(200);
    expect(audit.body.audited).toBe(3);

    const links = await request(app)
      .get('/api/admin/seo/internal-links')
      .set('Cookie', cookie);
    expect(links.status).toBe(200);
    expect(links.body.items).toHaveLength(3);
    const belles = links.body.items.find(
      (item: { projectSlug: string }) => item.projectSlug === 'belles-rental-management',
    );
    expect(belles.incomingCount).toBeGreaterThanOrEqual(1);
  });

  it('returns seo insights marked as first-party analytics', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos([...allProjects]), admin);
    const cookie = await loginCookie(app);

    const response = await request(app)
      .get('/api/admin/seo/insights')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.note).toContain('first-party');
    expect(response.body.note).toContain('do not represent');
  });
});

describe('public seo exposure', () => {
  it('includes resolved seo in project detail without leaking admin fields', async () => {
    const projects = [
      buildProject({
        seo: {
          metaTitle: 'Public Title',
          focusKeywords: ['internal-keyword'],
          structuredDataEnabled: true,
        },
      }),
    ];
    const app = createApp(createPublicRepos(projects));

    const response = await request(app).get(
      '/api/public/projects/belles-rental-management',
    );

    expect(response.status).toBe(200);
    expect(response.body.seo.title).toBe('Public Title');
    expect(response.body.seo.canonicalUrl).toContain(
      'https://portfolio.example.com/projects/belles-rental-management',
    );
    expect(response.body.seo.structuredDataEnabled).toBe(true);
    expect(response.body).not.toHaveProperty('internalNotes');
  });
});
