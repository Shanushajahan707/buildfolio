import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../app.js';
import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import type { AdminUser, AuthSession } from '../entities/admin.entity.js';
import type { AdminRepository } from '../repositories/admin.repository.js';
import type { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import type { Project } from '../entities/project.entity.js';
import type { ProjectTour, TourStep } from '../entities/tour.entity.js';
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
  AnalyticsRangeQuery,
  AnalyticsRepository,
  AnalyticsSessionStats,
  AnalyticsSessionTouch,
  TourDiscoveryRow,
  TourResourceRow,
  TourSessionRow,
  TourTimelineRow,
} from '../repositories/analytics.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';

process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef';
process.env.NODE_ENV = 'test';

const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

const now = new Date();
const base = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
const at = (offsetSeconds: number) =>
  new Date(base.getTime() + offsetSeconds * 1000);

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

function tourStep(
  id: string,
  order: number,
  optional = false,
): TourStep {
  return {
    id,
    title: `Step ${id}`,
    order,
    content: [],
    target: { type: 'custom-content' },
    completionMode: 'manual',
    optional,
    visibility: 'public',
  };
}

const onboardingTour: ProjectTour = {
  id: 'tour-1',
  projectId: publishedProject.id,
  projectSlug: publishedProject.slug,
  slug: 'onboarding',
  title: 'Onboarding tour',
  difficulty: 'beginner',
  audience: 'general',
  visibility: 'public',
  status: 'published',
  featured: false,
  order: 0,
  steps: [
    tourStep('s1', 0),
    tourStep('s2', 1),
    tourStep('s3', 2, true),
    tourStep('s4', 3),
  ],
  createdAt: now,
  updatedAt: now,
  publishedAt: now,
};

const deepDiveTour: ProjectTour = {
  ...onboardingTour,
  id: 'tour-2',
  slug: 'deep-dive',
  title: 'Deep dive',
  steps: [tourStep('d1', 0)],
};

const deletedStepTour: ProjectTour = {
  ...onboardingTour,
  id: 'tour-3',
  slug: 'legacy-tour',
  title: 'Legacy tour',
  steps: [tourStep('n1', 0), tourStep('n2', 1)],
};

function sessionRow(
  sessionId: string,
  tourSlug: string,
  events: Array<{
    type: AnalyticsEventDocument['eventType'];
    stepId?: string;
    stepIndex?: number;
    completionPercentage?: number;
    offset: number;
  }>,
): TourSessionRow {
  return {
    projectSlug: publishedProject.slug,
    tourSlug,
    sessionId,
    events: events.map((event) => ({
      type: event.type,
      stepId: event.stepId ?? null,
      stepIndex: event.stepIndex ?? null,
      completionPercentage: event.completionPercentage ?? null,
      at: at(event.offset),
    })),
  };
}

const TOUR_SESSIONS: TourSessionRow[] = [
  // Session A: full completion, all steps, 300s duration.
  sessionRow('sess-a', 'onboarding', [
    { type: 'tour_started', offset: 0 },
    { type: 'tour_step_viewed', stepId: 's1', stepIndex: 0, offset: 1 },
    { type: 'tour_step_completed', stepId: 's1', stepIndex: 0, offset: 20 },
    { type: 'tour_step_viewed', stepId: 's2', stepIndex: 1, offset: 61 },
    { type: 'tour_step_completed', stepId: 's2', stepIndex: 1, offset: 80 },
    { type: 'tour_resource_opened', offset: 90 },
    { type: 'tour_step_viewed', stepId: 's3', stepIndex: 2, offset: 100 },
    { type: 'tour_step_completed', stepId: 's3', stepIndex: 2, offset: 120 },
    { type: 'tour_step_viewed', stepId: 's4', stepIndex: 3, offset: 121 },
    { type: 'tour_step_completed', stepId: 's4', stepIndex: 3, offset: 140 },
    { type: 'tour_completed', offset: 300 },
  ]),
  // Session B: abandoned at step 2 with 40% completion.
  sessionRow('sess-b', 'onboarding', [
    { type: 'tour_started', offset: 0 },
    { type: 'tour_step_viewed', stepId: 's1', stepIndex: 0, offset: 1 },
    { type: 'tour_step_completed', stepId: 's1', stepIndex: 0, offset: 15 },
    { type: 'tour_step_viewed', stepId: 's2', stepIndex: 1, offset: 60 },
    { type: 'tour_abandoned', completionPercentage: 40, offset: 120 },
  ]),
  // Session C: bounce after first step, 25% completion.
  sessionRow('sess-c', 'onboarding', [
    { type: 'tour_started', offset: 0 },
    { type: 'tour_step_viewed', stepId: 's1', stepIndex: 0, offset: 1 },
    { type: 'tour_abandoned', completionPercentage: 25, offset: 60 },
  ]),
  // Session D: skips optional s3, completes tour.
  sessionRow('sess-d', 'onboarding', [
    { type: 'tour_started', offset: 0 },
    { type: 'tour_step_viewed', stepId: 's1', stepIndex: 0, offset: 1 },
    { type: 'tour_step_completed', stepId: 's1', stepIndex: 0, offset: 10 },
    { type: 'tour_step_viewed', stepId: 's2', stepIndex: 1, offset: 30 },
    { type: 'tour_step_completed', stepId: 's2', stepIndex: 1, offset: 45 },
    { type: 'tour_step_viewed', stepId: 's4', stepIndex: 3, offset: 70 },
    { type: 'tour_step_completed', stepId: 's4', stepIndex: 3, offset: 90 },
    { type: 'tour_completed', offset: 240 },
  ]),
  // Session E: engaged (viewed a step + opened resource) but never started.
  sessionRow('sess-e', 'onboarding', [
    { type: 'tour_step_viewed', stepId: 's1', stepIndex: 0, offset: 1 },
    { type: 'tour_resource_opened', offset: 5 },
  ]),
  // Session F: completed the deep-dive tour.
  sessionRow('sess-f', 'deep-dive', [
    { type: 'tour_started', offset: 0 },
    { type: 'tour_step_viewed', stepId: 'd1', stepIndex: 0, offset: 1 },
    { type: 'tour_step_completed', stepId: 'd1', stepIndex: 0, offset: 20 },
    { type: 'tour_completed', offset: 60 },
  ]),
  // Session G: viewed a step that was later deleted from the tour.
  sessionRow('sess-g', 'legacy-tour', [
    { type: 'tour_started', offset: 0 },
    { type: 'tour_step_viewed', stepId: 'old-step', stepIndex: 1, offset: 1 },
    { type: 'tour_step_completed', stepId: 'old-step', stepIndex: 1, offset: 20 },
    { type: 'tour_abandoned', completionPercentage: 50, offset: 90 },
  ]),
];

const DISCOVERY: TourDiscoveryRow[] = [
  {
    projectSlug: publishedProject.slug,
    tourSlug: 'onboarding',
    views: 10,
    uniqueSessions: 8,
  },
  {
    projectSlug: publishedProject.slug,
    tourSlug: 'deep-dive',
    views: 4,
    uniqueSessions: 3,
  },
];

const RESOURCES: TourResourceRow[] = [
  {
    projectSlug: publishedProject.slug,
    tourSlug: 'onboarding',
    resourceType: 'documentation-page',
    totalEvents: 3,
    uniqueSessions: 2,
  },
  {
    projectSlug: publishedProject.slug,
    tourSlug: 'onboarding',
    resourceType: 'external-link',
    totalEvents: 1,
    uniqueSessions: 1,
  },
  {
    projectSlug: publishedProject.slug,
    tourSlug: 'deep-dive',
    resourceType: 'architecture-diagram',
    totalEvents: 2,
    uniqueSessions: 1,
  },
];

const TIMELINE: TourTimelineRow[] = [
  {
    date: base.toISOString().slice(0, 10),
    tourPageViews: 6,
    starts: 4,
    completions: 2,
    abandons: 2,
    stepViews: 12,
    resourceOpens: 3,
  },
];

function createFakeAnalytics(): AnalyticsRepository {
  const empty = {
    inserted: [] as AnalyticsEventDocument[],
  };
  void empty;
  return {
    async insertEvents() {},
    async touchSessions(touches: AnalyticsSessionTouch[]) {
      return new Set(touches.map((touch) => touch.sessionId));
    },
    async countEvents() {
      return 0;
    },
    async dailySeries(): Promise<AnalyticsDailyPoint[]> {
      return [];
    },
    async countByEventType() {
      return [];
    },
    async groupBy(_query: AnalyticsGroupQuery): Promise<AnalyticsGroupRow[]> {
      return [];
    },
    async groupByPair(
      _query: AnalyticsGroupPairQuery,
    ): Promise<AnalyticsGroupPairRow[]> {
      return [];
    },
    async projectStats(): Promise<AnalyticsProjectStatRow[]> {
      return [];
    },
    async sessionStats(): Promise<AnalyticsSessionStats> {
      return { total: 0, newSessions: 0, avgDurationMs: null, avgPageViews: null };
    },
    async sessionGroupBy() {
      return [];
    },
    async listEvents(
      _query: AnalyticsEventListQuery,
    ): Promise<AnalyticsEventListResult> {
      return { items: [], total: 0, page: 1, limit: 25 };
    },
    async listEventsForExport() {
      return [];
    },
    async listDailyAggregates(): Promise<AnalyticsDailyAggregateRow[]> {
      return [];
    },
    async latestAggregateDate() {
      return null;
    },
    async aggregateDays(dates: string[]) {
      return dates.map((date) => ({ date, upserted: 0 }));
    },
    async purgeEventsBefore() {
      return 0;
    },
    async coverage(): Promise<AnalyticsCoverage> {
      return {
        earliestEventAt: base,
        latestAggregateDate: null,
        totalEvents: 0,
      };
    },
    async tourDiscovery(range: AnalyticsRangeQuery) {
      // Only serve data for the current range; the previous-period range
      // (which ends before `base`) returns nothing so trends are null.
      return range.to.getTime() > base.getTime() ? DISCOVERY : [];
    },
    async tourSessionEvents(
      range: AnalyticsRangeQuery,
      scope,
    ): Promise<TourSessionRow[]> {
      if (range.to.getTime() <= base.getTime()) return [];
      return TOUR_SESSIONS.filter((row) => {
        if (scope?.projectSlug && row.projectSlug !== scope.projectSlug) {
          return false;
        }
        if (scope?.tourSlug && row.tourSlug !== scope.tourSlug) return false;
        return true;
      });
    },
    async tourResourceEngagement(
      range: AnalyticsRangeQuery,
      scope,
    ): Promise<TourResourceRow[]> {
      if (range.to.getTime() <= base.getTime()) return [];
      return RESOURCES.filter((row) => {
        if (scope?.projectSlug && row.projectSlug !== scope.projectSlug) {
          return false;
        }
        if (scope?.tourSlug && row.tourSlug !== scope.tourSlug) return false;
        return true;
      });
    },
    async tourTimeline(range: AnalyticsRangeQuery) {
      return range.to.getTime() > base.getTime() ? TIMELINE : [];
    },
  };
}

function createFakeTours(): TourRepository {
  const tours = [onboardingTour, deepDiveTour, deletedStepTour];
  return {
    async listForProject(projectId: string) {
      return tours.filter((tour) => tour.projectId === projectId);
    },
    async listByProjectSlug(projectSlug: string) {
      return tours.filter((tour) => tour.projectSlug === projectSlug);
    },
    async findById(tourId: string) {
      return tours.find((tour) => tour.id === tourId) ?? null;
    },
    async findBySlug(projectId: string, slug: string) {
      return (
        tours.find(
          (tour) => tour.projectId === projectId && tour.slug === slug,
        ) ?? null
      );
    },
    async create() {
      throw new Error('not implemented');
    },
    async update() {
      return null;
    },
    async setStatus() {
      return null;
    },
    async delete() {
      return false;
    },
    async deleteByProject() {},
    async listPublicForProject(projectId: string) {
      return tours.filter(
        (tour) =>
          tour.projectId === projectId &&
          tour.status === 'published' &&
          tour.visibility !== 'private',
      );
    },
  };
}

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

function createTestApp() {
  const analytics = createFakeAnalytics();
  const tours = createFakeTours();
  return { analytics, tours };
}

async function loginApp() {
  const { analytics, tours } = createTestApp();
  const { admin } = await createAdminDeps();
  const app = createApp(createPublicRepos(), admin, analytics, undefined, tours);
  const login = await request(app)
    .post('/api/admin/auth/login')
    .send({ email: 'admin@example.com', password: 'admin-password-123' });
  const cookie = cookieValue(login.headers['set-cookie'], 'pu_at');
  return { app, analytics, tours, cookie };
}

describe('tour analytics API', () => {
  it('requires authentication for all tour analytics endpoints', async () => {
    const { analytics, tours } = createTestApp();
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin, analytics, undefined, tours);

    for (const path of [
      '/api/admin/analytics/tours/overview',
      '/api/admin/analytics/tours/timeline',
      '/api/admin/analytics/tours/performance',
      '/api/admin/analytics/tours/compare',
      '/api/admin/analytics/tours/resources',
      '/api/admin/analytics/projects/belles-rental-management/tours/onboarding',
    ]) {
      const response = await request(app).get(path);
      expect(response.status).toBe(401);
    }
  });

  it('returns overview totals, funnel and top tours', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/tours/overview?range=30d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    const { totals, funnel, topTours } = response.body;
    // onboarding: 5 engaged, 4 started, 2 completed; deep-dive: 1/1/1;
    // legacy-tour: 1 engaged, 1 started, 0 completed.
    expect(totals.engagedSessions).toBe(7);
    expect(totals.starts).toBe(6);
    expect(totals.completions).toBe(3);
    expect(totals.completionRate).toBeCloseTo(42.9, 1);
    expect(totals.resourceInteractions).toBe(2);
    expect(funnel.map((stage: { key: string }) => stage.key)).toEqual([
      'discovered',
      'started',
      'first_step',
      'progress_25',
      'progress_50',
      'progress_75',
      'completed',
    ]);
    expect(topTours[0].tourSlug).toBe('onboarding');
    expect(topTours[0].tourTitle).toBe('Onboarding tour');
    expect(topTours[0].completionRate).toBe(40);
  });

  it('returns a filled daily timeline', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/tours/timeline?range=7d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.daily.length).toBe(7);
    const withData = response.body.daily.find(
      (day: { starts: number }) => day.starts > 0,
    );
    expect(withData).toBeTruthy();
    expect(withData.starts).toBe(4);
    expect(withData.completions).toBe(2);
  });

  it('returns performance rows sorted by starts with trend field', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/tours/performance?range=30d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(3);
    expect(response.body.items[0].tourSlug).toBe('onboarding');
    expect(response.body.items[0].views).toBe(10);
    expect(response.body.items[0].starts).toBe(4);
    expect(response.body.items[0].engagedSessions).toBe(5);
    expect(response.body.items[0].completions).toBe(2);
    expect(response.body.items[0].abandons).toBe(2);
    expect(response.body.items[0].completionRate).toBe(40);
    expect(response.body.items[0].avgDurationSeconds).toBe(180);
    expect(response.body.items[0].trendPercent).toBeNull();
    expect(response.body.items[0].projectTitle).toBe('Belles Rental Management');
  });

  it('supports performance search and sorting', async () => {
    const { app, cookie } = await loginApp();
    const searched = await request(app)
      .get('/api/admin/analytics/tours/performance?q=deep&range=30d')
      .set('Cookie', cookie);
    expect(searched.status).toBe(200);
    expect(searched.body.total).toBe(1);
    expect(searched.body.items[0].tourSlug).toBe('deep-dive');

    const byViews = await request(app)
      .get('/api/admin/analytics/tours/performance?sort=views&dir=asc&range=30d')
      .set('Cookie', cookie);
    expect(byViews.status).toBe(200);
    // legacy-tour has no discovery row (0 views) and sorts first ascending.
    expect(byViews.body.items[0].tourSlug).toBe('legacy-tour');
    expect(byViews.body.items[0].views).toBe(0);
    expect(byViews.body.items[2].views).toBe(10);
  });

  it('returns detailed step analytics for a single tour', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get(
        '/api/admin/analytics/projects/belles-rental-management/tours/onboarding?range=30d',
      )
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    const { summary, steps, funnel, resources, tour } = response.body;
    expect(tour.title).toBe('Onboarding tour');
    expect(summary.engagedSessions).toBe(5);
    expect(summary.starts).toBe(4);
    expect(summary.completions).toBe(2);
    expect(summary.avgCompletionPercentage).toBeCloseTo(66.3, 1);
    expect(summary.avgDurationSeconds).toBe(180);

    expect(steps).toHaveLength(4);
    const s1 = steps.find((s: { stepId: string }) => s.stepId === 's1');
    const s3 = steps.find((s: { stepId: string }) => s.stepId === 's3');
    const s4 = steps.find((s: { stepId: string }) => s.stepId === 's4');
    // s1 viewed by all 5 engaged sessions, completed by A, B, D.
    expect(s1.viewedSessions).toBe(5);
    expect(s1.completedSessions).toBe(3);
    expect(s1.dropOffSessions).toBe(1); // session C stalled on step 1
    // s3 optional: only session A viewed it; session D skipped it.
    expect(s3.viewedSessions).toBe(1);
    expect(s3.skippedSessions).toBe(1);
    expect(s3.completedSessions).toBe(1);
    // s4 viewed by A and D.
    expect(s4.viewedSessions).toBe(2);
    expect(s4.position).toBe(3);
    expect(s1.position).toBe(0);

    const stage = (key: string) =>
      funnel.find((s: { key: string }) => s.key === key);
    expect(stage('discovered').sessions).toBe(8);
    expect(stage('started').sessions).toBe(5);
    expect(stage('first_step').sessions).toBe(5);
    expect(stage('completed').sessions).toBe(2);

    expect(resources.map((r: { resourceType: string }) => r.resourceType)).toEqual([
      'documentation-page',
      'external-link',
    ]);
  });

  it('keeps deleted steps identifiable in historical analytics', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get(
        '/api/admin/analytics/projects/belles-rental-management/tours/legacy-tour?range=30d',
      )
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.tour.title).toBe('Legacy tour');
    const deleted = response.body.steps.find(
      (s: { stepId: string }) => s.stepId === 'old-step',
    );
    expect(deleted).toBeTruthy();
    expect(deleted.existsInTour).toBe(false);
    expect(deleted.title).toBeNull();
    expect(deleted.viewedSessions).toBe(1);
    expect(deleted.completedSessions).toBe(1);
  });

  it('returns analytics for a deleted tour without a tour record', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get(
        '/api/admin/analytics/projects/belles-rental-management/tours/removed-tour?range=30d',
      )
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.tour).toBeNull();
    expect(response.body.summary.tourTitle).toBeNull();
  });

  it('returns 404 for an unknown project', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/projects/nope/tours/onboarding')
      .set('Cookie', cookie);
    expect(response.status).toBe(404);
  });

  it('compares multiple tours across the same range', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get(
        '/api/admin/analytics/tours/compare?tours=belles-rental-management/onboarding,belles-rental-management/deep-dive,belles-rental-management/missing&range=30d',
      )
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(3);
    const onboarding = response.body.items.find(
      (item: { tourSlug: string }) => item.tourSlug === 'onboarding',
    );
    const deepDive = response.body.items.find(
      (item: { tourSlug: string }) => item.tourSlug === 'deep-dive',
    );
    const missing = response.body.items.find(
      (item: { tourSlug: string }) => item.tourSlug === 'missing',
    );
    expect(onboarding.found).toBe(true);
    expect(onboarding.starts).toBe(4);
    expect(deepDive.found).toBe(true);
    expect(deepDive.completionRate).toBe(100);
    expect(missing.found).toBe(false);
    expect(missing.starts).toBe(0);
  });

  it('rejects invalid compare parameters', async () => {
    const { app, cookie } = await loginApp();
    const missing = await request(app)
      .get('/api/admin/analytics/tours/compare')
      .set('Cookie', cookie);
    expect(missing.status).toBe(400);

    const single = await request(app)
      .get('/api/admin/analytics/tours/compare?tours=belles-rental-management/onboarding')
      .set('Cookie', cookie);
    expect(single.status).toBe(400);

    const malformed = await request(app)
      .get('/api/admin/analytics/tours/compare?tours=not-a-pair,bad')
      .set('Cookie', cookie);
    expect(malformed.status).toBe(400);
  });

  it('returns resource engagement by type and tour', async () => {
    const { app, cookie } = await loginApp();
    const response = await request(app)
      .get('/api/admin/analytics/tours/resources?range=30d')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    const docType = response.body.byType.find(
      (row: { resourceType: string }) => row.resourceType === 'documentation-page',
    );
    expect(docType.totalEvents).toBe(3);
    expect(docType.uniqueSessions).toBe(2);
    expect(response.body.byTour.length).toBe(3);
    const onboardingRow = response.body.byTour.find(
      (row: { tourSlug: string }) => row.tourSlug === 'onboarding',
    );
    expect(onboardingRow.tourTitle).toBe('Onboarding tour');
  });

  it('handles empty analytics datasets gracefully', async () => {
    const analytics = {
      ...createFakeAnalytics(),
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
    } satisfies AnalyticsRepository;
    const { admin } = await createAdminDeps();
    const app = createApp(
      createPublicRepos(),
      admin,
      analytics,
      undefined,
      createFakeTours(),
    );
    const login = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: 'admin@example.com', password: 'admin-password-123' });
    const cookie = cookieValue(login.headers['set-cookie'], 'pu_at');

    const overview = await request(app)
      .get('/api/admin/analytics/tours/overview?range=30d')
      .set('Cookie', cookie);
    expect(overview.status).toBe(200);
    expect(overview.body.totals.engagedSessions).toBe(0);
    expect(overview.body.totals.completionRate).toBeNull();
    expect(overview.body.topTours).toEqual([]);

    const detail = await request(app)
      .get(
        '/api/admin/analytics/projects/belles-rental-management/tours/onboarding?range=30d',
      )
      .set('Cookie', cookie);
    expect(detail.status).toBe(200);
    expect(detail.body.summary.engagedSessions).toBe(0);
    // Current tour steps are still listed with zeroed metrics.
    expect(detail.body.steps).toHaveLength(4);
    expect(detail.body.steps[0].viewedSessions).toBe(0);
    expect(detail.body.funnel[0].sessions).toBe(0);
    expect(detail.body.funnel[6].sessions).toBe(0);
  });

  it('preserves tour metadata keys through ingestion sanitization', async () => {
    const inserted: AnalyticsEventDocument[] = [];
    const analytics: AnalyticsRepository = {
      ...createFakeAnalytics(),
      async insertEvents(docs: AnalyticsEventDocument[]) {
        inserted.push(...docs);
      },
    };
    const app = createApp(createPublicRepos(), undefined, analytics);

    const response = await request(app)
      .post('/api/public/analytics/events')
      .set('User-Agent', DESKTOP_UA)
      .send({
        sessionId: 'session-tour-meta-1',
        events: [
          {
            eventType: 'tour_step_viewed',
            projectSlug: 'belles-rental-management',
            pagePath: '/projects/belles-rental-management/tours/onboarding',
            metadata: {
              tour: 'onboarding',
              stepId: 's1',
              stepIndex: 0,
              targetType: 'custom-content',
              stepCount: 4,
              completionPercentage: 25,
              resourceType: 'documentation-page',
              count: 2,
              notAllowed: 'drop-me',
            },
          },
        ],
      });

    expect(response.status).toBe(202);
    expect(response.body.accepted).toBe(1);
    const metadata = inserted[0]?.metadata ?? {};
    expect(metadata.tour).toBe('onboarding');
    expect(metadata.stepId).toBe('s1');
    expect(metadata.stepIndex).toBe(0);
    expect(metadata.targetType).toBe('custom-content');
    expect(metadata.stepCount).toBe(4);
    expect(metadata.completionPercentage).toBe(25);
    expect(metadata.resourceType).toBe('documentation-page');
    expect(metadata.count).toBe(2);
    expect(metadata.notAllowed).toBeUndefined();
  });
});
