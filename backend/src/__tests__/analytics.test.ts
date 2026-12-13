import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../app.js';
import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import type { AdminUser, AuthSession } from '../entities/admin.entity.js';
import type { AdminRepository } from '../repositories/admin.repository.js';
import type { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import type { Project } from '../entities/project.entity.js';
import type { AnalyticsEventDocument } from '../entities/analytics.entity.js';
import type {
  AnalyticsCoverage,
  AnalyticsDailyAggregateRow,
  AnalyticsDailyPoint,
  AnalyticsEventListQuery,
  AnalyticsEventListResult,
  AnalyticsGroupPairQuery,
  AnalyticsGroupPairRow,
  AnalyticsGroupQuery,
  AnalyticsGroupRow,
  AnalyticsProjectStatRow,
  AnalyticsRepository,
  AnalyticsSessionStats,
  AnalyticsSessionTouch,
} from '../repositories/analytics.repository.js';

process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef';
process.env.NODE_ENV = 'test';

const now = new Date();

const publishedProject: Project = {
  id: '507f1f77bcf86cd799439011',
  slug: 'belles-rental-management',
  title: 'Belles Rental Management',
  tagline: 'Rental operations.',
  shortDescription: 'Rental inventory.',
  fullDescription: 'Full description.',
  category: 'client',
  status: 'live',
  visibility: 'public',
  publication: 'published',
  technologies: [{ name: 'Angular', category: 'frontend' }],
  accentColor: '#5eead4',
  isFeatured: true,
  displayOrder: 1,
  publishedAt: now,
  themeSlug: null,
  links: [],
  sections: [],
  story: null,
  seo: null,
  internalNotes: '',
  createdAt: now,
  updatedAt: now,
};

function createPublicRepos(): PublicRepositories {
  return {
    projects: {
      async listPublished() {
        return { items: [publishedProject], nextCursor: null };
      },
      async findPublishedBySlug(slug: string) {
        return slug === publishedProject.slug ? publishedProject : null;
      },
      async findBySlug(slug: string) {
        return slug === publishedProject.slug ? publishedProject : null;
      },
      async listFeaturedPublished() {
        return [publishedProject];
      },
      async listLatestPublished() {
        return [publishedProject];
      },
      async listPublishedCategories() {
        return [{ category: 'client' as const, count: 1 }];
      },
      async listPublishedTechnologies() {
        return [];
      },
      async explore() {
        return { items: [publishedProject], total: 1, page: 1, limit: 12, totalPages: 1, nextCursor: null };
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
        return [publishedProject];
      },
      async findPublishedBySlugs(slugs: string[]) {
        return slugs.includes(publishedProject.slug) ? [publishedProject] : [];
      },
      async listAll() {
        return [publishedProject];
      },
      async listMediaReferences() {
        return [];
      },
      async countAll() {
        return 1;
      },
      async save(project) {
        return { ...project, id: publishedProject.id } as Project;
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
        throw new Error('not implemented');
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
        throw new Error('not implemented');
      },
      async updateTemplate() {
        return null;
      },
      async deleteTemplateByKey() {
        return false;
      },
      async upsertAnswer() {
        throw new Error('not implemented');
      },
      async deleteAnswer() {
        return false;
      },
    },
  };
}

function createFakeAnalytics(): AnalyticsRepository & {
  inserted: AnalyticsEventDocument[];
  sessionTouches: AnalyticsSessionTouch[];
  capturedGroups: AnalyticsGroupQuery[];
  purgedBefore: Date[];
} {
  const inserted: AnalyticsEventDocument[] = [];
  const sessionTouches: AnalyticsSessionTouch[] = [];
  const capturedGroups: AnalyticsGroupQuery[] = [];
  const purgedBefore: Date[] = [];

  const cannedGroupRows: Record<string, AnalyticsGroupRow[]> = {
    'metadata.query': [
      { key: 'angular dashboard', totalEvents: 4, uniqueSessions: 3 },
      { key: 'rental', totalEvents: 2, uniqueSessions: 2 },
    ],
    'metadata.value': [
      { key: 'Angular', totalEvents: 5, uniqueSessions: 4 },
      { key: 'client', totalEvents: 3, uniqueSessions: 3 },
    ],
    'metadata.technology': [{ key: 'Angular', totalEvents: 2, uniqueSessions: 2 }],
    'metadata.context': [{ key: 'explore', totalEvents: 6, uniqueSessions: 4 }],
    projectSlug: [
      { key: 'belles-rental-management', totalEvents: 3, uniqueSessions: 2 },
    ],
  };

  return {
    inserted,
    sessionTouches,
    capturedGroups,
    purgedBefore,
    async insertEvents(docs) {
      inserted.push(...docs);
    },
    async touchSessions(touches) {
      sessionTouches.push(...touches);
      return new Set(touches.map((touch) => touch.sessionId));
    },
    async countEvents() {
      return 42;
    },
    async dailySeries(): Promise<AnalyticsDailyPoint[]> {
      return [
        {
          date: new Date().toISOString().slice(0, 10),
          totalEvents: 10,
          uniqueSessions: 4,
          pageViews: 6,
          projectViews: 3,
        },
      ];
    },
    async countByEventType() {
      return [
        { eventType: 'page_view' as const, totalEvents: 20, uniqueSessions: 8 },
        { eventType: 'project_view' as const, totalEvents: 10, uniqueSessions: 6 },
        {
          eventType: 'github_link_clicked' as const,
          totalEvents: 3,
          uniqueSessions: 3,
        },
        { eventType: 'compare_add' as const, totalEvents: 2, uniqueSessions: 2 },
        { eventType: 'search_submitted' as const, totalEvents: 5, uniqueSessions: 4 },
      ];
    },
    async groupBy(query) {
      capturedGroups.push(query);
      if (query.match && 'metadata.hasResults' in query.match) {
        return [{ key: 'rental', totalEvents: 1, uniqueSessions: 1 }];
      }
      return cannedGroupRows[query.field] ?? [];
    },
    async groupByPair(query: AnalyticsGroupPairQuery): Promise<AnalyticsGroupPairRow[]> {
      if (query.fieldA === 'projectSlug') {
        return [
          {
            a: 'belles-rental-management',
            b: 'google.com',
            totalEvents: 4,
            uniqueSessions: 3,
          },
        ];
      }
      return [
        {
          a: 'belles-rental-management',
          b: 'angular-field-ops',
          totalEvents: 2,
          uniqueSessions: 2,
        },
      ];
    },
    async projectStats(): Promise<AnalyticsProjectStatRow[]> {
      return [
        {
          projectSlug: 'belles-rental-management',
          views: 10,
          uniqueSessions: 6,
          interactions: 8,
          githubClicks: 3,
          demoClicks: 1,
          externalClicks: 2,
          compareAdds: 2,
          compareRemoves: 1,
          relatedClicks: 2,
          storyViews: 1,
          cardClicks: 4,
          searchSelections: 1,
        },
      ];
    },
    async sessionStats(): Promise<AnalyticsSessionStats> {
      return { total: 8, newSessions: 5, avgDurationMs: 90000, avgPageViews: 3.2 };
    },
    async sessionGroupBy(_range, field) {
      if (field === 'referrerDomain') {
        return [
          { key: 'google.com', sessions: 4, pageViews: 12 },
          { key: null, sessions: 4, pageViews: 8 },
        ];
      }
      if (field === 'landingPath') {
        return [{ key: '/', sessions: 5, pageViews: 10 }];
      }
      return [{ key: 'desktop', sessions: 6, pageViews: 15 }];
    },
    async listEvents(query: AnalyticsEventListQuery): Promise<AnalyticsEventListResult> {
      return {
        items: inserted.slice(0, query.limit),
        total: inserted.length,
        page: query.page,
        limit: query.limit,
      };
    },
    async listEventsForExport() {
      return inserted;
    },
    async listDailyAggregates(): Promise<AnalyticsDailyAggregateRow[]> {
      return [
        {
          date: new Date().toISOString().slice(0, 10),
          eventType: 'page_view',
          projectSlug: null,
          pagePath: '/',
          totalEvents: 6,
          uniqueSessions: 4,
        },
      ];
    },
    async latestAggregateDate() {
      return new Date().toISOString().slice(0, 10);
    },
    async aggregateDays(dates: string[]) {
      return dates.map((date) => ({ date, upserted: 3 }));
    },
    async purgeEventsBefore(cutoff: Date) {
      purgedBefore.push(cutoff);
      return 7;
    },
    async coverage(): Promise<AnalyticsCoverage> {
      return {
        earliestEventAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        latestAggregateDate: new Date().toISOString().slice(0, 10),
        totalEvents: 42,
      };
    },
    async tourDiscovery() {
      return [];
    },
    async tourSessionEvents() {
      return [];
    },
    async tourResourceEngagement() {
      return [];
    },
    async tourTimeline() {
      return [];
    },
  };
}

async function createAdminDeps() {
  const passwordHash = await bcrypt.hash('admin-password-123', 12);
  const adminUsers: AdminUser[] = [
    {
      id: 'admin-1',
      email: 'admin@example.com',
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
      if (session) session.revokedAt = new Date();
    },
    async revokeAllForAdmin() {},
  };

  return { admin: { admins, sessions } satisfies AdminRepositories };
}

function cookieValue(setCookie: unknown, name: string): string {
  const cookies = (Array.isArray(setCookie) ? setCookie : [setCookie]) as string[];
  const match = cookies.find((cookie) => cookie.startsWith(`${name}=`));
  if (!match) throw new Error(`Missing ${name} cookie`);
  return match.split(';')[0] ?? '';
}

const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

describe('analytics ingestion', () => {
  it('accepts a valid event batch and enriches events server-side', async () => {
    const analytics = createFakeAnalytics();
    const app = createApp(createPublicRepos(), undefined, analytics);

    const response = await request(app)
      .post('/api/public/analytics/events')
      .set('User-Agent', DESKTOP_UA)
      .send({
        sessionId: 'session-abc-123',
        referrerDomain: 'www.google.com',
        events: [
          { eventType: 'page_view', pagePath: '/' },
          {
            eventType: 'project_view',
            projectSlug: 'belles-rental-management',
            pagePath: '/projects/belles-rental-management',
          },
        ],
      });

    expect(response.status).toBe(202);
    expect(response.body.accepted).toBe(2);
    expect(analytics.inserted).toHaveLength(2);
    const projectEvent = analytics.inserted[1];
    expect(projectEvent?.projectId).toBe(publishedProject.id);
    expect(projectEvent?.projectSlug).toBe(publishedProject.slug);
    expect(projectEvent?.deviceCategory).toBe('desktop');
    expect(projectEvent?.browserCategory).toBe('chrome');
    expect(projectEvent?.referrerDomain).toBe('google.com');
    expect(projectEvent?.source).toBe('referral');
    expect(projectEvent?.sessionIsNew).toBe(true);
    expect(analytics.sessionTouches).toHaveLength(1);
    expect(analytics.sessionTouches[0]?.pageViews).toBe(1);
    expect(analytics.sessionTouches[0]?.landingPath).toBe('/');
  });

  it('rejects invalid event types and malformed payloads', async () => {
    const analytics = createFakeAnalytics();
    const app = createApp(createPublicRepos(), undefined, analytics);

    const badType = await request(app)
      .post('/api/public/analytics/events')
      .send({ events: [{ eventType: 'mouse_move', pagePath: '/' }] });
    expect(badType.status).toBe(400);

    const badPath = await request(app)
      .post('/api/public/analytics/events')
      .send({ events: [{ eventType: 'page_view', pagePath: 'https://evil.com' }] });
    expect(badPath.status).toBe(400);

    const tooMany = await request(app)
      .post('/api/public/analytics/events')
      .send({
        events: Array.from({ length: 21 }, () => ({
          eventType: 'page_view',
          pagePath: '/',
        })),
      });
    expect(tooMany.status).toBe(400);
    expect(analytics.inserted).toHaveLength(0);
  });

  it('drops project-scoped events for non-public projects', async () => {
    const analytics = createFakeAnalytics();
    const app = createApp(createPublicRepos(), undefined, analytics);

    const response = await request(app)
      .post('/api/public/analytics/events')
      .set('User-Agent', DESKTOP_UA)
      .send({
        sessionId: 'session-def-456',
        events: [
          {
            eventType: 'project_view',
            projectSlug: 'secret-unpublished-project',
            pagePath: '/projects/secret-unpublished-project',
          },
          { eventType: 'page_view', pagePath: '/' },
        ],
      });

    expect(response.status).toBe(202);
    expect(response.body.accepted).toBe(1);
    expect(response.body.dropped).toBe(1);
    expect(analytics.inserted[0]?.eventType).toBe('page_view');
  });

  it('filters bot user agents', async () => {
    const analytics = createFakeAnalytics();
    const app = createApp(createPublicRepos(), undefined, analytics);

    const response = await request(app)
      .post('/api/public/analytics/events')
      .set('User-Agent', 'Googlebot/2.1 (+http://www.google.com/bot.html)')
      .send({
        sessionId: 'session-bot-789',
        events: [{ eventType: 'page_view', pagePath: '/' }],
      });

    expect(response.status).toBe(202);
    expect(response.body.accepted).toBe(0);
    expect(analytics.inserted).toHaveLength(0);
  });

  it('rate limits event ingestion per IP', async () => {
    const analytics = createFakeAnalytics();
    const app = createApp(createPublicRepos(), undefined, analytics);

    let lastStatus = 0;
    for (let i = 0; i < 61; i += 1) {
      const response = await request(app)
        .post('/api/public/analytics/events')
        .send({
          sessionId: `session-rl-${i}`,
          events: [{ eventType: 'page_view', pagePath: '/' }],
        });
      lastStatus = response.status;
    }
    expect(lastStatus).toBe(429);
  }, 30000);
});

describe('admin analytics API', () => {
  it('requires authentication for all analytics endpoints', async () => {
    const analytics = createFakeAnalytics();
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin, analytics);

    for (const path of [
      '/api/admin/analytics/overview',
      '/api/admin/analytics/traffic',
      '/api/admin/analytics/projects',
      '/api/admin/analytics/discovery',
      '/api/admin/analytics/engagement',
      '/api/admin/analytics/events',
      '/api/admin/analytics/daily',
      '/api/admin/analytics/export',
    ]) {
      const response = await request(app).get(path);
      expect(response.status).toBe(401);
    }
    const maintenance = await request(app).post('/api/admin/analytics/maintenance');
    expect(maintenance.status).toBe(401);
  });

  async function loginApp() {
    const analytics = createFakeAnalytics();
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin, analytics);
    const login = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: 'admin@example.com', password: 'admin-password-123' });
    const cookie = cookieValue(login.headers['set-cookie'], 'pu_at');
    return { app, analytics, cookie };
  }

  it('returns overview metrics with previous-period deltas', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/overview?range=7d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.range.timezone).toBe('UTC');
    expect(response.body.totals.pageViews.current).toBe(20);
    expect(response.body.totals.uniqueSessions.current).toBe(8);
    expect(response.body.byEventType.length).toBeGreaterThan(0);
    expect(response.body.daily.length).toBeGreaterThan(0);
    expect(response.body.aggregatesThrough).toBeTruthy();
  });

  it('returns traffic sources, devices, and session stats', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/traffic?range=30d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.sessions.total).toBe(8);
    expect(response.body.sessions.avgDurationSeconds).toBe(90);
    expect(response.body.sources[0].domain).toBe('google.com');
    expect(response.body.landingPages[0].path).toBe('/');
  });

  it('returns per-project performance with resolved titles', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/projects?range=30d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0].projectTitle).toBe('Belles Rental Management');
    expect(response.body.items[0].views).toBe(10);
    expect(response.body.items[0].topReferrers[0].domain).toBe('google.com');
  });

  it('filters project stats by project slug', async () => {
    const { app, cookie } = await loginApp();
    const match = await request(app)
      .get(`/api/admin/analytics/projects?range=30d&project=${publishedProject.slug}`)
      .set('Cookie', cookie);
    expect(match.status).toBe(200);
    expect(match.body.items).toHaveLength(1);

    const miss = await request(app)
      .get('/api/admin/analytics/projects?range=30d&project=other-project')
      .set('Cookie', cookie);
    expect(miss.status).toBe(200);
    expect(miss.body.items).toHaveLength(0);
  });

  it('returns discovery insights including zero-result searches', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/discovery?range=30d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.searches.terms[0].query).toBe('angular dashboard');
    expect(response.body.searches.zeroResultTerms[0].query).toBe('rental');
    expect(response.body.technologies.filters[0].value).toBe('Angular');
    expect(response.body.comparedProjects[0].projectSlug).toBe(
      'belles-rental-management',
    );
  });

  it('returns engagement breakdowns', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/engagement?range=30d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.externalLinks.github).toBe(3);
    expect(response.body.compareActivity.adds).toBe(2);
    expect(response.body.relatedProjectClicks[0].targetSlug).toBe(
      'belles-rental-management',
    );
    expect(response.body.cardClicksByContext[0].context).toBe('explore');
  });

  it('lists recent events without exposing session ids', async () => {
    const { app, cookie, analytics } = await loginApp();
    analytics.inserted.push({
      eventType: 'page_view',
      projectId: null,
      projectSlug: null,
      pagePath: '/',
      referrerDomain: null,
      source: 'direct',
      deviceCategory: 'desktop',
      browserCategory: 'chrome',
      sessionId: 'secret-session-id',
      sessionIsNew: true,
      metadata: {},
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 86400000),
    });

    const response = await request(app)
      .get('/api/admin/analytics/events?range=7d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
    expect(response.body.items[0]).not.toHaveProperty('sessionId');
  });

  it('exports events as CSV', async () => {
    const { app, cookie, analytics } = await loginApp();
    analytics.inserted.push({
      eventType: 'search_submitted',
      projectId: null,
      projectSlug: null,
      pagePath: '/explore',
      referrerDomain: 'google.com',
      source: 'referral',
      deviceCategory: 'mobile',
      browserCategory: 'safari',
      sessionId: 's1',
      sessionIsNew: false,
      metadata: { query: 'rental' },
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
      expiresAt: new Date('2027-01-01T00:00:00.000Z'),
    });

    const response = await request(app)
      .get('/api/admin/analytics/export?range=30d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/csv');
    expect(response.headers['content-disposition']).toContain('.csv');
    expect(response.text).toContain('eventType');
    expect(response.text).toContain('search_submitted');
    expect(response.text).toContain('rental');
  });

  it('returns daily aggregates and runs maintenance', async () => {
    const { app, cookie } = await loginApp();

    const daily = await request(app)
      .get('/api/admin/analytics/daily?range=7d')
      .set('Cookie', cookie);
    expect(daily.status).toBe(200);
    expect(daily.body.items[0].totalEvents).toBe(6);

    const maintenance = await request(app)
      .post('/api/admin/analytics/maintenance')
      .set('Cookie', cookie);
    expect(maintenance.status).toBe(200);
    expect(maintenance.body.daysAggregated.length).toBeGreaterThan(0);
    expect(maintenance.body.retentionDays).toBe(90);
    expect(maintenance.body.rawEventsPurged).toBe(7);
  });

  it('rejects invalid range parameters', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/overview?range=custom')
      .set('Cookie', cookie);
    expect(response.status).toBe(400);
  });
});
