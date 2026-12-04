import request from 'supertest';
import { createApp } from '../app.js';
import type { PublicRepositories } from '../repositories/index.js';
import type { ProjectListQuery, ProjectWrite } from '../repositories/project.repository.js';
import type { Project } from '../entities/project.entity.js';
import type { QuestionTemplate } from '../entities/question.entity.js';
import type { Theme } from '../entities/theme.entity.js';

const now = new Date('2026-12-02T00:00:00.000Z');

function buildProject(overrides: Partial<Project> = {}): Project {
  return {
    id: '507f1f77bcf86cd799439011',
    slug: 'belles-rental-management',
    title: 'Belles Rental Management',
    tagline: 'Rental operations, minus the spreadsheet chaos.',
    shortDescription: 'Rental inventory and booking workflows.',
    fullDescription: 'A full operational surface for rental businesses.',
    category: 'client',
    status: 'live',
    visibility: 'public',
    publication: 'published',
    technologies: [{ name: 'Angular', category: 'frontend' }],
    accentColor: '#5eead4',
    isFeatured: true,
    displayOrder: 1,
    publishedAt: now,
    themeSlug: 'midnight-teal',
    links: [{ label: 'Live', url: 'https://example.com', kind: 'live' }],
    sections: [{ id: 's1', type: 'rich-text', body: 'Story body' }],
    story: null,
    internalNotes: 'internal only',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

const publishedProject = buildProject();

const activeTheme: Theme = {
  id: 'theme-1',
  slug: 'midnight-teal',
  name: 'Midnight Teal',
  description: 'Deep teal theme',
  status: 'published',
  isDefault: false,
  isActive: true,
  tokens: {
    colors: {
      background: '#0b0f0e',
      surface: '#101613',
      raised: '#151d1a',
      primary: '#2dd4bf',
      accent: '#a7f3d0',
      foreground: '#f3efe6',
      muted: '#9fb3ac',
      border: '#2a3a35',
    },
  },
  version: 3,
  publishedAt: now,
  createdAt: now,
  updatedAt: now,
};

const questionTemplate: QuestionTemplate = {
  id: 'qt-1',
  key: 'biggest-challenge',
  label: 'Biggest challenge',
  prompt: 'What was the hardest part?',
  inputType: 'long-text',
  options: [],
  required: true,
  status: 'published',
  version: 1,
  createdAt: now,
  updatedAt: now,
};

function createFakeRepositories(): PublicRepositories & {
  capturedQueries: ProjectListQuery[];
} {
  const capturedQueries: ProjectListQuery[] = [];

  return {
    capturedQueries,
    projects: {
      async listPublished(query: ProjectListQuery) {
        capturedQueries.push(query);
        return { items: [publishedProject], nextCursor: null };
      },
      async findPublishedBySlug(slug: string) {
        return slug === publishedProject.slug &&
          publishedProject.publication === 'published' &&
          publishedProject.visibility === 'public'
          ? publishedProject
          : null;
      },
      async findBySlug(slug: string) {
        return slug === publishedProject.slug ? publishedProject : null;
      },
      async save(project: ProjectWrite) {
        return { ...publishedProject, ...project, id: publishedProject.id } as Project;
      },
      async setPublication(slug: string, publication: Project['publication']) {
        return slug === publishedProject.slug
          ? { ...publishedProject, publication }
          : null;
      },
      async setVisibility(slug: string, visibility: Project['visibility']) {
        return slug === publishedProject.slug
          ? { ...publishedProject, visibility }
          : null;
      },
      async deleteBySlug(slug: string) {
        return slug === publishedProject.slug;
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
        return [{ name: 'Angular', category: 'frontend' as const, count: 1 }];
      },
      async listAll() {
        return [publishedProject];
      },
      async listMediaReferences(publicId: string) {
        const referenced = publishedProject.sections.some((section) =>
          section.images?.some((image) => image.publicId === publicId),
        );
        return referenced ? [publishedProject] : [];
      },
      async countAll() {
        return 1;
      },
    },
    themes: {
      async findActivePublished() {
        return activeTheme;
      },
      async findDefaultPublished() {
        return null;
      },
      async findPublishedBySlug(slug: string) {
        return slug === activeTheme.slug ? activeTheme : null;
      },
      async listPublished() {
        return [activeTheme];
      },
      async listAll() {
        return [activeTheme];
      },
      async findBySlug(slug: string) {
        return slug === activeTheme.slug ? activeTheme : null;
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
        return [questionTemplate];
      },
      async listAnswersForProject(projectSlug: string) {
        return projectSlug === publishedProject.slug
          ? [
              {
                id: 'ans-1',
                projectSlug,
                templateKey: 'biggest-challenge',
                value: 'Real-time sync.',
                createdAt: now,
                updatedAt: now,
              },
            ]
          : [];
      },
      async listTemplatesByKeys(keys: string[]) {
        return keys.includes(questionTemplate.key) ? [questionTemplate] : [];
      },
      async listAllTemplates() {
        return [questionTemplate];
      },
      async findTemplateByKey(key: string) {
        return key === questionTemplate.key ? questionTemplate : null;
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

describe('public API', () => {
  it('lists published projects as summary DTOs without internal fields', async () => {
    const repos = createFakeRepositories();
    const app = createApp(repos);

    const response = await request(app).get('/api/public/projects');

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0]).toMatchObject({
      slug: 'belles-rental-management',
      category: 'client',
      status: 'live',
    });
    expect(response.body.items[0]).not.toHaveProperty('internalNotes');
    expect(response.body.items[0]).not.toHaveProperty('fullDescription');
    expect(response.body.nextCursor).toBeNull();
  });

  it('passes validated filters through to the repository', async () => {
    const repos = createFakeRepositories();
    const app = createApp(repos);

    const response = await request(app).get(
      '/api/public/projects?category=client&status=live&featured=true&limit=5',
    );

    expect(response.status).toBe(200);
    expect(repos.capturedQueries[0]).toMatchObject({
      limit: 5,
      category: 'client',
      status: 'live',
      featuredOnly: true,
    });
  });

  it('rejects invalid query parameters with a validation error', async () => {
    const app = createApp(createFakeRepositories());

    const response = await request(app).get('/api/public/projects?category=not-a-category');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns featured and latest project lists', async () => {
    const app = createApp(createFakeRepositories());

    const featured = await request(app).get('/api/public/projects/featured');
    const latest = await request(app).get('/api/public/projects/latest');

    expect(featured.status).toBe(200);
    expect(featured.body.items[0].slug).toBe('belles-rental-management');
    expect(latest.status).toBe(200);
    expect(latest.body.items[0].slug).toBe('belles-rental-management');
  });

  it('returns category and technology facets', async () => {
    const app = createApp(createFakeRepositories());

    const categories = await request(app).get('/api/public/projects/categories');
    const technologies = await request(app).get('/api/public/projects/technologies');

    expect(categories.body.items).toEqual([{ category: 'client', count: 1 }]);
    expect(technologies.body.items).toEqual([
      { name: 'Angular', category: 'frontend', count: 1 },
    ]);
  });

  it('returns project detail with answers and resolved theme', async () => {
    const app = createApp(createFakeRepositories());

    const response = await request(app).get(
      '/api/public/projects/belles-rental-management',
    );

    expect(response.status).toBe(200);
    expect(response.body.fullDescription).toContain('operational surface');
    expect(response.body.answers).toEqual([
      {
        questionKey: 'biggest-challenge',
        label: 'Biggest challenge',
        value: 'Real-time sync.',
      },
    ]);
    expect(response.body.theme.slug).toBe('midnight-teal');
    expect(response.body).not.toHaveProperty('internalNotes');
  });

  it('returns 404 for unknown or non-public project slugs', async () => {
    const app = createApp(createFakeRepositories());

    const response = await request(app).get('/api/public/projects/secret-draft');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('PROJECT_NOT_FOUND');
  });

  it('rejects malformed slugs before hitting the repository', async () => {
    const app = createApp(createFakeRepositories());

    const response = await request(app).get('/api/public/projects/Bad_Slug!');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns the active theme and falls back safely', async () => {
    const app = createApp(createFakeRepositories());

    const response = await request(app).get('/api/public/themes/active');

    expect(response.status).toBe(200);
    expect(response.body.slug).toBe('midnight-teal');
    expect(response.body.tokens.colors.primary).toBe('#2dd4bf');
  });

  it('returns 404 for unknown theme slugs', async () => {
    const app = createApp(createFakeRepositories());

    const response = await request(app).get('/api/public/themes/unknown-theme');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('THEME_NOT_FOUND');
  });

  it('lists published question templates', async () => {
    const app = createApp(createFakeRepositories());

    const response = await request(app).get('/api/public/questions/templates');

    expect(response.status).toBe(200);
    expect(response.body.items).toEqual([
      {
        key: 'biggest-challenge',
        label: 'Biggest challenge',
        prompt: 'What was the hardest part?',
        inputType: 'long-text',
        options: [],
        required: true,
      },
    ]);
  });
});
