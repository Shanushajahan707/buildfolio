import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../app.js';
import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';
import type { AdminUser, AuthSession } from '../entities/admin.entity.js';
import type { Project } from '../entities/project.entity.js';
import type {
  CommunityOverview,
  CommunityRepository,
  DiscussionPatch,
  DiscussionWrite,
  FeedbackPatch,
  FeedbackWrite,
  ReplyPatch,
  ReplyWrite,
  ReportPatch,
  ReportWrite,
} from '../repositories/community.repository.js';
import type {
  CommunityAuditEntry,
  ContentReport,
  DiscussionReply,
  ProjectAppreciation,
  ProjectDiscussion,
  ProjectFeedback,
} from '../entities/community.entity.js';
import type { QuestionRepository } from '../repositories/question.repository.js';
import type { ThemeRepository } from '../repositories/theme.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';

process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef';
process.env.NODE_ENV = 'test';

const now = new Date('2026-12-06T00:00:00.000Z');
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

function createProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'project-1',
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

// ---------------- In-memory community repository ----------------

function applyPatch<T extends object>(item: T, patch: Record<string, unknown>): T {
  const clean = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  );
  return { ...item, ...clean, updatedAt: new Date() };
}

function createCommunityRepo(): CommunityRepository {
  const feedbackItems = new Map<string, ProjectFeedback>();
  const discussions = new Map<string, ProjectDiscussion>();
  const replyItems = new Map<string, DiscussionReply>();
  const appreciations = new Map<string, ProjectAppreciation>();
  const votes = new Set<string>();
  const reportItems = new Map<string, ContentReport>();
  const auditEntries: CommunityAuditEntry[] = [];
  let seq = 0;
  const nextId = () => `c${++seq}`;

  return {
    async createFeedback(write: FeedbackWrite) {
      const item: ProjectFeedback = {
        id: nextId(),
        ...write,
        status: 'pending',
        moderation: 'pending',
        adminResponse: null,
        adminResponseAt: null,
        voteCount: 0,
        pinned: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      feedbackItems.set(item.id, item);
      return item;
    },
    async findFeedbackById(id) {
      return feedbackItems.get(id) ?? null;
    },
    async listApprovedFeedback(projectSlug, query) {
      const items = [...feedbackItems.values()].filter(
        (item) =>
          item.projectSlug === projectSlug &&
          item.moderation === 'approved' &&
          (!query.category || item.category === query.category) &&
          (!query.status || item.status === query.status),
      );
      const sorted = items.sort(
        (a, b) => Number(b.pinned) - Number(a.pinned) || b.voteCount - a.voteCount,
      );
      const pageItems = sorted.slice((query.page - 1) * query.limit, query.page * query.limit);
      return { items: pageItems, total: items.length, page: query.page };
    },
    async listFeedbackAdmin(query) {
      const items = [...feedbackItems.values()].filter(
        (item) =>
          (!query.projectSlug || item.projectSlug === query.projectSlug) &&
          (!query.category || item.category === query.category) &&
          (!query.status || item.status === query.status) &&
          (!query.moderation || item.moderation === query.moderation) &&
          (!query.q ||
            item.title.toLowerCase().includes(query.q.toLowerCase()) ||
            item.author.name.toLowerCase().includes(query.q.toLowerCase())),
      );
      return { items, total: items.length, page: query.page };
    },
    async findDuplicateFeedback(projectSlug, authorKey, titleKey) {
      return (
        [...feedbackItems.values()].find(
          (item) =>
            item.projectSlug === projectSlug &&
            item.author.key === authorKey &&
            item.titleKey === titleKey &&
            (item.moderation === 'pending' || item.moderation === 'approved'),
        ) ?? null
      );
    },
    async updateFeedback(id, patch: FeedbackPatch) {
      const existing = feedbackItems.get(id);
      if (!existing) return null;
      const { authorName, authorEmail, ...rest } = patch;
      const updated = applyPatch(existing, rest as Record<string, unknown>);
      if (authorName !== undefined) updated.author = { ...updated.author, name: authorName };
      if (authorEmail !== undefined) updated.author = { ...updated.author, email: authorEmail };
      feedbackItems.set(id, updated);
      return updated;
    },
    async deleteFeedback(id) {
      for (const key of votes) {
        if (key.startsWith(`feedback:${id}:`)) votes.delete(key);
      }
      return feedbackItems.delete(id);
    },
    async countFeedbackByProject(projectSlug) {
      return [...feedbackItems.values()].filter((i) => i.projectSlug === projectSlug).length;
    },
    async createDiscussion(write: DiscussionWrite) {
      const item: ProjectDiscussion = {
        id: nextId(),
        ...write,
        moderation: 'pending',
        pinned: false,
        locked: false,
        replyCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      discussions.set(item.id, item);
      return item;
    },
    async findDiscussionById(id) {
      return discussions.get(id) ?? null;
    },
    async listApprovedDiscussions(projectSlug, page, limit) {
      const items = [...discussions.values()].filter(
        (d) => d.projectSlug === projectSlug && d.moderation === 'approved',
      );
      return {
        items: items.slice((page - 1) * limit, page * limit),
        total: items.length,
        page,
      };
    },
    async listDiscussionsAdmin(query) {
      const items = [...discussions.values()].filter(
        (d) =>
          (!query.projectSlug || d.projectSlug === query.projectSlug) &&
          (!query.category || d.category === query.category) &&
          (!query.moderation || d.moderation === query.moderation) &&
          (!query.q || d.title.toLowerCase().includes(query.q.toLowerCase())),
      );
      return { items, total: items.length, page: query.page };
    },
    async findDuplicateDiscussion(projectSlug, authorKey, titleKey) {
      return (
        [...discussions.values()].find(
          (d) =>
            d.projectSlug === projectSlug &&
            d.author.key === authorKey &&
            d.titleKey === titleKey &&
            (d.moderation === 'pending' || d.moderation === 'approved'),
        ) ?? null
      );
    },
    async updateDiscussion(id, patch: DiscussionPatch) {
      const existing = discussions.get(id);
      if (!existing) return null;
      const { authorName, authorEmail, ...rest } = patch;
      const updated = applyPatch(existing, rest as Record<string, unknown>);
      if (authorName !== undefined) updated.author = { ...updated.author, name: authorName };
      if (authorEmail !== undefined) updated.author = { ...updated.author, email: authorEmail };
      discussions.set(id, updated);
      return updated;
    },
    async deleteDiscussion(id) {
      for (const [replyId, reply] of replyItems) {
        if (reply.discussionId === id) replyItems.delete(replyId);
      }
      return discussions.delete(id);
    },
    async createReply(write: ReplyWrite) {
      const approved = write.isAdminReply === true;
      const item: DiscussionReply = {
        id: nextId(),
        discussionId: write.discussionId,
        projectSlug: write.projectSlug,
        content: write.content,
        author: write.author,
        moderation: approved ? 'approved' : 'pending',
        isAdminReply: approved,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      replyItems.set(item.id, item);
      if (approved) {
        const discussion = discussions.get(write.discussionId);
        if (discussion) {
          discussions.set(write.discussionId, {
            ...discussion,
            replyCount: discussion.replyCount + 1,
          });
        }
      }
      return item;
    },
    async findReplyById(id) {
      return replyItems.get(id) ?? null;
    },
    async listApprovedReplies(discussionId) {
      return [...replyItems.values()]
        .filter((r) => r.discussionId === discussionId && r.moderation === 'approved')
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    },
    async listRepliesForDiscussion(discussionId) {
      return [...replyItems.values()].filter((r) => r.discussionId === discussionId);
    },
    async updateReply(id, patch: ReplyPatch) {
      const existing = replyItems.get(id);
      if (!existing) return null;
      const { authorName, ...rest } = patch;
      const updated = applyPatch(existing, rest as Record<string, unknown>);
      if (authorName !== undefined) updated.author = { ...updated.author, name: authorName };
      replyItems.set(id, updated);
      return updated;
    },
    async deleteReply(id) {
      return replyItems.delete(id);
    },
    async addAppreciation(projectId, projectSlug, identityKey) {
      const key = `${projectId}:${identityKey}`;
      if (appreciations.has(key)) return null;
      const item: ProjectAppreciation = {
        id: nextId(),
        projectId,
        projectSlug,
        identityKey,
        createdAt: new Date(),
      };
      appreciations.set(key, item);
      return item;
    },
    async removeAppreciation(projectId, identityKey) {
      return appreciations.delete(`${projectId}:${identityKey}`);
    },
    async hasAppreciation(projectId, identityKey) {
      return appreciations.has(`${projectId}:${identityKey}`);
    },
    async countAppreciations(projectId) {
      return [...appreciations.values()].filter((a) => a.projectId === projectId).length;
    },
    async addVote(targetType, targetId, identityKey) {
      const key = `${targetType}:${targetId}:${identityKey}`;
      if (votes.has(key)) return false;
      votes.add(key);
      return true;
    },
    async removeVote(targetType, targetId, identityKey) {
      return votes.delete(`${targetType}:${targetId}:${identityKey}`);
    },
    async hasVote(targetType, targetId, identityKey) {
      return votes.has(`${targetType}:${targetId}:${identityKey}`);
    },
    async createReport(write: ReportWrite) {
      const item: ContentReport = {
        id: nextId(),
        ...write,
        status: 'open',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      reportItems.set(item.id, item);
      return item;
    },
    async findOpenReport(contentType, contentId, reporterKey) {
      return (
        [...reportItems.values()].find(
          (r) =>
            r.contentType === contentType &&
            r.contentId === contentId &&
            r.reporterKey === reporterKey &&
            r.status === 'open',
        ) ?? null
      );
    },
    async findReportById(id) {
      return reportItems.get(id) ?? null;
    },
    async listReports(query) {
      const items = [...reportItems.values()].filter(
        (r) =>
          (!query.status || r.status === query.status) &&
          (!query.contentType || r.contentType === query.contentType),
      );
      return { items, total: items.length, page: query.page };
    },
    async updateReport(id, patch: ReportPatch) {
      const existing = reportItems.get(id);
      if (!existing) return null;
      const updated = applyPatch(existing, patch as Record<string, unknown>);
      reportItems.set(id, updated);
      return updated;
    },
    async recordAudit(entry) {
      auditEntries.unshift({
        id: `audit-${auditEntries.length + 1}`,
        ...entry,
        createdAt: new Date(),
      });
    },
    async listAuditEntries(limit) {
      return auditEntries.slice(0, limit);
    },
    async getOverview(): Promise<CommunityOverview> {
      const all = [...feedbackItems.values()];
      const allDiscussions = [...discussions.values()];
      return {
        feedbackTotal: all.length,
        feedbackPending: all.filter((f) => f.moderation === 'pending').length,
        discussionsTotal: allDiscussions.filter((d) => d.moderation === 'approved').length,
        discussionsPending: allDiscussions.filter((d) => d.moderation === 'pending').length,
        suggestionsApproved: all.filter(
          (f) =>
            f.moderation === 'approved' &&
            ['feature-suggestion', 'ui-ux', 'performance'].includes(f.category),
        ).length,
        resolvedFeedback: all.filter((f) => f.status === 'resolved').length,
        openReports: [...reportItems.values()].filter((r) => r.status === 'open').length,
        appreciationsTotal: appreciations.size,
        recentActivity: auditEntries.slice(0, 10),
      };
    },
  };
}

// ---------------- Minimal project/theme/question fakes ----------------

function createProjectsRepo(project: Project | null): ProjectRepository {
  return {
    async listPublished() {
      return { items: [], nextCursor: null };
    },
    async findPublishedBySlug(slug: string) {
      return project && project.slug === slug && project.publication === 'published' && project.visibility === 'public'
        ? project
        : null;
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
      return { technologies: [], categories: [], statuses: [], approaches: [], complexities: [], years: [] };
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
    async listMediaReferences() {
      return [];
    },
    async countAll() {
      return project ? 1 : 0;
    },
    async save() {
      throw new Error('not implemented');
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
  };
}

const emptyThemes: ThemeRepository = {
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
};

const emptyQuestions: QuestionRepository = {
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
};

function createPublicRepos(project: Project | null = createProject()): PublicRepositories {
  return {
    projects: createProjectsRepo(project),
    themes: emptyThemes,
    questions: emptyQuestions,
    community: createCommunityRepo(),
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
  return {
    admins: {
      async findByEmail(email: string) {
        return adminUsers.find((u) => u.email === email.toLowerCase()) ?? null;
      },
      async findById(id: string) {
        return adminUsers.find((u) => u.id === id) ?? null;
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
        const user = adminUsers.find((u) => u.id === id);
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
            (s) => s.tokenHash === tokenHash && s.revokedAt === null && s.expiresAt > at,
          ) ?? null
        );
      },
      async revoke(id: string) {
        const session = sessionStore.find((s) => s.id === id);
        if (session) session.revokedAt = new Date();
      },
      async revokeAllForAdmin(adminId: string) {
        for (const session of sessionStore) {
          if (session.adminId === adminId) session.revokedAt = new Date();
        }
      },
    },
  };
}

async function authenticatedApp(project: Project | null = createProject()) {
  const admin = await createAdminDeps();
  const publicRepos = createPublicRepos(project);
  const app = createApp(publicRepos, admin);
  const login = await request(app)
    .post('/api/admin/auth/login')
    .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  const accessCookie = cookieValue(login.headers['set-cookie'], 'pu_at');
  return { app, accessCookie, publicRepos };
}

const validFeedback = {
  category: 'bug-report',
  title: 'Search filters reset on mobile',
  content: 'When I apply a technology filter on mobile and rotate the device, the filter state is lost.',
  authorName: 'Guest Tester',
  email: 'guest@example.com',
};

// ---------------- Tests ----------------

describe('public community feedback', () => {
  it('accepts guest feedback as pending and hides it publicly', async () => {
    const { app } = await authenticatedApp();

    const created = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send(validFeedback);
    expect(created.status).toBe(201);
    expect(created.body.moderation).toBe('pending');

    const list = await request(app).get(`/api/public/projects/${PROJECT_SLUG}/feedback`);
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(0);
  });

  it('rejects invalid categories and short content', async () => {
    const { app } = await authenticatedApp();
    const badCategory = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send({ ...validFeedback, category: 'not-a-category' });
    expect(badCategory.status).toBe(400);

    const short = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send({ ...validFeedback, content: 'short' });
    expect(short.status).toBe(400);
  });

  it('returns 404 for unpublished or missing projects', async () => {
    const { app } = await authenticatedApp();
    const response = await request(app)
      .post('/api/public/projects/no-such-project/feedback')
      .send(validFeedback);
    expect(response.status).toBe(404);
  });

  it('prevents duplicate submissions from the same visitor', async () => {
    const { app } = await authenticatedApp();
    const first = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send(validFeedback);
    expect(first.status).toBe(201);

    const second = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send(validFeedback);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('DUPLICATE_SUBMISSION');
  });

  it('never exposes guest email addresses in public responses', async () => {
    const { app, accessCookie } = await authenticatedApp();
    const created = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send(validFeedback);
    const id = created.body.id;

    await request(app)
      .patch(`/api/admin/community/feedback/${id}`)
      .set('Cookie', accessCookie)
      .send({ moderation: 'approved' });

    const list = await request(app).get(`/api/public/projects/${PROJECT_SLUG}/feedback`);
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);
    const item = list.body.items[0];
    expect(item.authorName).toBe('Guest Tester');
    expect(JSON.stringify(item)).not.toContain('guest@example.com');
    expect(item.email).toBeUndefined();
    expect(item.author).toBeUndefined();
  });

  it('lets admins approve feedback with a response and status', async () => {
    const { app, accessCookie } = await authenticatedApp();
    const created = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send(validFeedback);
    const id = created.body.id;

    const patched = await request(app)
      .patch(`/api/admin/community/feedback/${id}`)
      .set('Cookie', accessCookie)
      .send({
        moderation: 'approved',
        status: 'in-progress',
        adminResponse: 'Thanks — tracking this for the next release.',
      });
    expect(patched.status).toBe(200);
    expect(patched.body.adminResponse).toContain('next release');

    const list = await request(app).get(`/api/public/projects/${PROJECT_SLUG}/feedback`);
    expect(list.body.items[0].status).toBe('in-progress');
    expect(list.body.items[0].adminResponse).toContain('next release');
  });
});

describe('community appreciation and voting', () => {
  it('toggles appreciation once per visitor identity', async () => {
    const { app } = await authenticatedApp();

    const first = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/appreciate`)
      .send({});
    expect(first.status).toBe(200);
    expect(first.body).toEqual({ count: 1, appreciated: true });

    // Second toggle removes it — still the same identity (same test agent).
    const second = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/appreciate`)
      .send({});
    expect(second.body).toEqual({ count: 0, appreciated: false });

    const third = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/appreciate`)
      .send({});
    expect(third.body).toEqual({ count: 1, appreciated: true });
  });

  it('allows one vote per visitor on suggestions only', async () => {
    const { app, accessCookie } = await authenticatedApp();
    const created = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send({ ...validFeedback, category: 'feature-suggestion', title: 'Add dark mode toggle' });
    const id = created.body.id;

    await request(app)
      .patch(`/api/admin/community/feedback/${id}`)
      .set('Cookie', accessCookie)
      .send({ moderation: 'approved' });

    const vote1 = await request(app).post(`/api/public/feedback/${id}/vote`).send({});
    expect(vote1.status).toBe(200);
    expect(vote1.body).toEqual({ voteCount: 1, viewerVoted: true });

    const vote2 = await request(app).post(`/api/public/feedback/${id}/vote`).send({});
    expect(vote2.body).toEqual({ voteCount: 0, viewerVoted: false });
  });

  it('rejects votes on non-suggestion categories', async () => {
    const { app, accessCookie } = await authenticatedApp();
    const created = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send(validFeedback);
    const id = created.body.id;
    await request(app)
      .patch(`/api/admin/community/feedback/${id}`)
      .set('Cookie', accessCookie)
      .send({ moderation: 'approved' });

    const vote = await request(app).post(`/api/public/feedback/${id}/vote`).send({});
    expect(vote.status).toBe(422);
    expect(vote.body.error.code).toBe('NOT_VOTABLE');
  });
});

describe('project discussions', () => {
  it('moderates discussions and replies before they appear publicly', async () => {
    const { app, accessCookie } = await authenticatedApp();

    const created = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/discussions`)
      .send({
        category: 'technical-question',
        title: 'How is state managed?',
        content: 'Does the explorer keep filter state in the URL or in memory?',
        authorName: 'Curious Dev',
      });
    expect(created.status).toBe(201);
    expect(created.body.moderation).toBe('pending');
    const discussionId = created.body.id;

    // Pending discussion is invisible publicly.
    const detail = await request(app).get(`/api/public/discussions/${discussionId}`);
    expect(detail.status).toBe(404);

    // Guest reply on a pending discussion is rejected.
    const earlyReply = await request(app)
      .post(`/api/public/discussions/${discussionId}/replies`)
      .send({ content: 'Trying this before approval.' });
    expect(earlyReply.status).toBe(404);

    // Approve the discussion.
    await request(app)
      .patch(`/api/admin/community/discussions/${discussionId}`)
      .set('Cookie', accessCookie)
      .send({ moderation: 'approved' });

    const approved = await request(app).get(`/api/public/discussions/${discussionId}`);
    expect(approved.status).toBe(200);
    expect(approved.body.title).toBe('How is state managed?');

    // Guest reply stays pending until moderated.
    const reply = await request(app)
      .post(`/api/public/discussions/${discussionId}/replies`)
      .send({ content: 'It uses URL search params for shareable state.', authorName: 'Helper' });
    expect(reply.status).toBe(201);
    expect(reply.body.moderation).toBe('pending');

    const beforeModeration = await request(app).get(`/api/public/discussions/${discussionId}`);
    expect(beforeModeration.body.replies).toHaveLength(0);

    // Admin reply appears immediately.
    const adminReply = await request(app)
      .post(`/api/admin/community/discussions/${discussionId}/replies`)
      .set('Cookie', accessCookie)
      .send({ content: 'Short answer: URL state plus a small in-memory store.' });
    expect(adminReply.status).toBe(201);

    const after = await request(app).get(`/api/public/discussions/${discussionId}`);
    expect(after.body.replies).toHaveLength(1);
    expect(after.body.replies[0].isAdminReply).toBe(true);
    expect(after.body.replyCount).toBe(1);
  });

  it('locks discussions against new guest replies', async () => {
    const { app, accessCookie } = await authenticatedApp();
    const created = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/discussions`)
      .send({
        category: 'general',
        title: 'Lock test thread',
        content: 'This thread will be locked by the admin.',
      });
    const discussionId = created.body.id;
    await request(app)
      .patch(`/api/admin/community/discussions/${discussionId}`)
      .set('Cookie', accessCookie)
      .send({ moderation: 'approved', locked: true });

    const reply = await request(app)
      .post(`/api/public/discussions/${discussionId}/replies`)
      .send({ content: 'Can I still reply?' });
    expect(reply.status).toBe(409);
    expect(reply.body.error.code).toBe('DISCUSSION_LOCKED');
  });
});

describe('content reports', () => {
  it('creates a report and dedupes open reports per reporter', async () => {
    const { app, accessCookie } = await authenticatedApp();
    const created = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send(validFeedback);
    const id = created.body.id;

    const report = await request(app)
      .post('/api/public/community/reports')
      .send({ contentType: 'feedback', contentId: id, reason: 'spam' });
    expect(report.status).toBe(201);
    expect(report.body.duplicate).toBe(false);

    const dupe = await request(app)
      .post('/api/public/community/reports')
      .send({ contentType: 'feedback', contentId: id, reason: 'spam' });
    expect(dupe.status).toBe(200);
    expect(dupe.body.duplicate).toBe(true);

    const list = await request(app)
      .get('/api/admin/community/reports')
      .set('Cookie', accessCookie);
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0].reason).toBe('spam');

    const resolved = await request(app)
      .patch(`/api/admin/community/reports/${report.body.id}`)
      .set('Cookie', accessCookie)
      .send({ status: 'resolved' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.status).toBe('resolved');
  });
});

describe('admin community authorization and overview', () => {
  it('requires admin authentication for community management', async () => {
    const { admin } = await createAdminDeps();
    const app = createApp(createPublicRepos(), admin);

    expect((await request(app).get('/api/admin/community/overview')).status).toBe(401);
    expect((await request(app).get('/api/admin/community/feedback')).status).toBe(401);
    expect((await request(app).get('/api/admin/community/reports')).status).toBe(401);
  });

  it('returns overview metrics and recent audit activity', async () => {
    const { app, accessCookie } = await authenticatedApp();
    await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send(validFeedback);

    const overview = await request(app)
      .get('/api/admin/community/overview')
      .set('Cookie', accessCookie);
    expect(overview.status).toBe(200);
    expect(overview.body.feedbackTotal).toBe(1);
    expect(overview.body.feedbackPending).toBe(1);
    expect(overview.body.recentActivity.length).toBeGreaterThan(0);
  });

  it('lets owners edit their own pending submission but not others', async () => {
    const { app } = await authenticatedApp();
    const created = await request(app)
      .post(`/api/public/projects/${PROJECT_SLUG}/feedback`)
      .send(validFeedback);
    const id = created.body.id;

    // Same agent (same identity key) can edit.
    const edit = await request(app)
      .patch(`/api/public/feedback/${id}`)
      .send({ content: 'Updated description with more detail about the bug.' });
    expect(edit.status).toBe(200);

    // A different identity cannot edit — simulate by using a different UA.
    const foreign = await request(app)
      .patch(`/api/public/feedback/${id}`)
      .set('User-Agent', 'different-agent/1.0')
      .send({ content: 'Hijacked content attempt here.' });
    expect(foreign.status).toBe(403);
  });
});
