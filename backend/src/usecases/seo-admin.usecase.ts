import type { Project } from '../entities/project.entity.js';
import type {
  InternalLinkReport,
  ProjectSeo,
  SeoInsights,
  SeoOverview,
  SeoProjectDetail,
  SeoProjectRow,
  SeoAuditResult,
} from '../entities/seo.entity.js';
import type { PublicRepositories } from '../repositories/index.js';
import type { AnalyticsRepository } from '../repositories/analytics.repository.js';
import { AppError } from '../utils/app-error.js';
import { isAllowedCanonicalUrl } from '../config/site.js';
import { projectSlugSchema } from '../validators/index.js';
import { resolveProjectSeo } from './seo-metadata.usecase.js';
import {
  auditAllProjects,
  CATEGORY_LABELS,
  relatedLinkSuggestionsFor,
  SEO_CATEGORY_ORDER,
  SEO_CATEGORY_WEIGHTS,
} from './seo-audit.usecase.js';
import {
  computeIncomingLinkCounts,
  isEligiblePublicProject,
  topInternalLinkSuggestions,
} from './seo-links.usecase.js';
import { updateProject } from './project-management.usecase.js';
import type { z } from 'zod';
import type { seoSchema } from '../validators/admin.validator.js';

function assertSlug(slug: string): void {
  if (!projectSlugSchema.safeParse(slug).success) {
    throw new AppError(400, 'Invalid project slug', 'VALIDATION_ERROR');
  }
}

async function requireProject(
  repos: PublicRepositories,
  slug: string,
): Promise<Project> {
  assertSlug(slug);
  const project = await repos.projects.findBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  return project;
}

function toRow(project: Project, audit: SeoAuditResult): SeoProjectRow {
  const resolved = resolveProjectSeo(project);
  const seo = project.seo ?? {};
  const custom = seo.canonicalUrl?.trim();
  return {
    slug: project.slug,
    title: project.title,
    publication: project.publication,
    visibility: project.visibility,
    eligible: audit.eligible,
    score: audit.score,
    critical: audit.issues.filter((i) => i.severity === 'critical').length,
    warning: audit.issues.filter((i) => i.severity === 'warning').length,
    suggestion: audit.issues.filter((i) => i.severity === 'suggestion').length,
    hasCustomMeta: Boolean(seo.metaTitle?.trim() || seo.metaDescription?.trim()),
    canonicalStatus: custom
      ? isAllowedCanonicalUrl(custom)
        ? 'custom'
        : 'invalid'
      : 'default',
    structuredDataEnabled: seo.structuredDataEnabled !== false,
    metaTitle: resolved.title,
    metaDescription: resolved.description || null,
  };
}

export async function getSeoOverview(
  repos: PublicRepositories,
): Promise<{ overview: SeoOverview; generatedAt: string }> {
  const { projects, audits } = await auditAllProjects(repos);
  const projectsBySlug = new Map(projects.map((p) => [p.slug, p]));
  const eligible = [...audits.values()].filter((audit) => audit.eligible);
  const severity = { critical: 0, warning: 0, suggestion: 0 };
  const categorySums = new Map<string, { total: number; count: number }>();
  let scoreSum = 0;
  let completeMetadata = 0;

  for (const audit of eligible) {
    scoreSum += audit.score;
    for (const issue of audit.issues) {
      severity[issue.severity] += 1;
    }
    for (const category of audit.categories) {
      const entry = categorySums.get(category.category) ?? { total: 0, count: 0 };
      entry.total += category.score;
      entry.count += 1;
      categorySums.set(category.category, entry);
    }
    const seo = projectsBySlug.get(audit.slug)?.seo;
    if (seo?.metaTitle?.trim() && seo?.metaDescription?.trim()) {
      completeMetadata += 1;
    }
  }

  const total = eligible.length;
  return {
    overview: {
      totalProjects: total,
      eligibleProjects: total,
      projectsWithCompleteMetadata: completeMetadata,
      projectsWithMissingMetadata: total - completeMetadata,
      criticalIssues: severity.critical,
      warningIssues: severity.warning,
      suggestionIssues: severity.suggestion,
      averageScore: total === 0 ? 0 : Math.round(scoreSum / total),
      categoryAverages: SEO_CATEGORY_ORDER.map((category) => {
        const entry = categorySums.get(category);
        return {
          category,
          label: CATEGORY_LABELS[category],
          score: entry && entry.count > 0 ? Math.round(entry.total / entry.count) : 0,
          weight: SEO_CATEGORY_WEIGHTS[category],
        };
      }),
    },
    generatedAt: new Date().toISOString(),
  };
}

export interface SeoListQuery {
  q?: string;
  severity?: 'critical' | 'warning' | 'suggestion' | 'none';
  sort?: 'score-asc' | 'score-desc' | 'issues' | 'title';
  eligibleOnly?: boolean;
}

export async function listSeoProjects(
  repos: PublicRepositories,
  query: SeoListQuery,
): Promise<SeoProjectRow[]> {
  const { projects, audits } = await auditAllProjects(repos);
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  let rows = [...audits.entries()].map(([slug, audit]) =>
    toRow(bySlug.get(slug) as Project, audit),
  );

  if (query.eligibleOnly !== false) {
    rows = rows.filter((row) => row.eligible);
  }
  if (query.q) {
    const needle = query.q.toLowerCase();
    rows = rows.filter(
      (row) =>
        row.title.toLowerCase().includes(needle) ||
        row.slug.toLowerCase().includes(needle),
    );
  }
  if (query.severity && query.severity !== 'none') {
    rows = rows.filter((row) => {
      if (query.severity === 'critical') return row.critical > 0;
      if (query.severity === 'warning') return row.warning > 0;
      return row.suggestion > 0;
    });
  } else if (query.severity === 'none') {
    rows = rows.filter((row) => row.critical + row.warning + row.suggestion === 0);
  }

  switch (query.sort) {
    case 'score-asc':
      rows.sort((a, b) => a.score - b.score);
      break;
    case 'issues':
      rows.sort(
        (a, b) =>
          b.critical + b.warning + b.suggestion - (a.critical + a.warning + a.suggestion),
      );
      break;
    case 'title':
      rows.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'score-desc':
    default:
      rows.sort((a, b) => b.score - a.score);
      break;
  }
  return rows;
}

export async function getSeoProjectDetail(
  repos: PublicRepositories,
  slug: string,
): Promise<SeoProjectDetail> {
  const project = await requireProject(repos, slug);
  const { projects, audits } = await auditAllProjects(repos);
  const audit = audits.get(project.slug);
  if (!audit) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }

  const eligible = projects.filter(isEligiblePublicProject);
  const outgoing = relatedLinkSuggestionsFor(project, projects);
  const incomingCounts = computeIncomingLinkCounts(projects);
  const incomingFrom = eligible
    .filter((candidate) => candidate.slug !== project.slug)
    .filter(
      (candidate) =>
        topInternalLinkSuggestions(candidate, eligible).some(
          (s) => s.targetSlug === project.slug,
        ),
    )
    .map((candidate) => candidate.slug)
    .slice(0, 20);

  const internalLinks: InternalLinkReport = {
    projectSlug: project.slug,
    outgoing,
    incomingCount: incomingCounts.get(project.slug) ?? 0,
    incomingFrom,
  };

  return {
    project: {
      slug: project.slug,
      title: project.title,
      publication: project.publication,
      visibility: project.visibility,
      eligible: audit.eligible,
    },
    seo: project.seo ?? null,
    resolved: resolveProjectSeo(project),
    audit,
    internalLinks,
  };
}

export async function updateProjectSeo(
  repos: PublicRepositories,
  slug: string,
  patch: z.infer<typeof seoSchema>,
): Promise<SeoProjectDetail> {
  const project = await requireProject(repos, slug);

  if (patch.canonicalUrl !== undefined && patch.canonicalUrl !== '') {
    if (!isAllowedCanonicalUrl(patch.canonicalUrl)) {
      throw new AppError(
        400,
        'Canonical URL must be a site-relative path or an absolute URL on an allowed site origin',
        'VALIDATION_ERROR',
        { field: 'canonicalUrl' },
      );
    }
  }

  const existing: ProjectSeo = { ...(project.seo ?? {}) };
  const merged: ProjectSeo = { ...existing };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    const k = key as keyof ProjectSeo;
    if (value === null || value === '') {
      delete merged[k];
    } else {
      (merged as Record<string, unknown>)[k] = value;
    }
  }
  const seo = Object.keys(merged).length > 0 ? merged : null;

  await updateProject(repos, slug, { seo });
  return getSeoProjectDetail(repos, slug);
}

export async function getSeoInternalLinks(
  repos: PublicRepositories,
): Promise<{ items: InternalLinkReport[]; generatedAt: string }> {
  const projects = (await repos.projects.listAll({ limit: 1000 })).filter(
    isEligiblePublicProject,
  );
  const incomingCounts = computeIncomingLinkCounts(projects);
  const items = projects.map((project) => ({
    projectSlug: project.slug,
    outgoing: topInternalLinkSuggestions(project, projects),
    incomingCount: incomingCounts.get(project.slug) ?? 0,
    incomingFrom: projects
      .filter((candidate) => candidate.slug !== project.slug)
      .filter((candidate) =>
        topInternalLinkSuggestions(candidate, projects).some(
          (s) => s.targetSlug === project.slug,
        ),
      )
      .map((candidate) => candidate.slug)
      .slice(0, 20),
  }));
  return { items, generatedAt: new Date().toISOString() };
}

const INSIGHTS_NOTE =
  'Figures come from first-party analytics only. They do not represent search-engine impressions, clicks, or rankings.';

export async function getSeoInsights(
  repos: PublicRepositories,
  analytics?: AnalyticsRepository,
): Promise<SeoInsights> {
  const to = new Date();
  const from = new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
  const range = { from: from.toISOString(), to: to.toISOString() };

  if (!analytics) {
    return {
      available: false,
      range,
      topProjects: [],
      topTechnologyPages: [],
      note: INSIGHTS_NOTE,
    };
  }

  const [projectStats, techGroups] = await Promise.all([
    analytics.projectStats({ from, to }),
    analytics.groupBy({
      from,
      to,
      field: 'pagePath',
      eventTypes: ['technology_visit', 'page_view'],
      limit: 2000,
    }),
  ]);

  const projects = await repos.projects.listAll({ limit: 1000 });
  const titleBySlug = new Map(projects.map((p) => [p.slug, p.title]));

  const techVisits = new Map<string, number>();
  for (const row of techGroups) {
    const key = row.key;
    if (!key || !key.startsWith('/explore/technology/')) continue;
    const name = decodeURIComponent(key.slice('/explore/technology/'.length)).split('/')[0];
    if (!name) continue;
    techVisits.set(name, (techVisits.get(name) ?? 0) + row.totalEvents);
  }
  const topTechnologyPages = [...techVisits.entries()]
    .map(([name, visits]) => ({ name, visits }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 10);

  return {
    available: true,
    range,
    topProjects: projectStats
      .slice()
      .sort((a, b) => b.views - a.views)
      .slice(0, 10)
      .map((row) => ({
        slug: row.projectSlug,
        title: titleBySlug.get(row.projectSlug) ?? null,
        views: row.views,
        uniqueSessions: row.uniqueSessions,
        externalClicks: row.externalClicks,
      })),
    topTechnologyPages,
    note: INSIGHTS_NOTE,
  };
}
