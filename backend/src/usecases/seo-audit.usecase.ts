import type { Project } from '../entities/project.entity.js';
import {
  SEO_RECOMMENDED,
  type ProjectSeo,
  type SeoAuditResult,
  type SeoCategoryScore,
  type SeoIssue,
  type SeoIssueCategory,
} from '../entities/seo.entity.js';
import { isAllowedCanonicalUrl } from '../config/site.js';
import {
  findProjectImage,
  projectHasMeaningfulStory,
  projectHeadingCount,
  resolveProjectSeo,
} from './seo-metadata.usecase.js';
import {
  computeIncomingLinkCounts,
  isEligiblePublicProject,
  topInternalLinkSuggestions,
} from './seo-links.usecase.js';
import type { PublicRepositories } from '../repositories/index.js';

export interface SeoAuditContext {
  titleCounts: Map<string, number>;
  descriptionCounts: Map<string, number>;
  incomingLinks: Map<string, number>;
}

export const SEO_CATEGORY_WEIGHTS: Record<SeoIssueCategory, number> = {
  metadata: 0.22,
  content: 0.25,
  technical: 0.2,
  'structured-data': 0.1,
  social: 0.1,
  'internal-linking': 0.13,
};

export const CATEGORY_LABELS: Record<SeoIssueCategory, string> = {
  metadata: 'Metadata quality',
  content: 'Content quality',
  technical: 'Technical SEO',
  'structured-data': 'Structured data',
  social: 'Social sharing',
  'internal-linking': 'Internal linking',
};

interface AuditRule {
  id: string;
  category: SeoIssueCategory;
  weight: number;
  issue: Omit<SeoIssue, 'id' | 'category'>;
  test: (view: ProjectAuditView) => boolean;
}

interface ProjectAuditView {
  project: Project;
  seo: ProjectSeo;
  eligible: boolean;
  resolvedTitle: string;
  resolvedDescription: string;
  resolvedCanonical: string;
  resolvedImage: string | null;
  imageCount: number;
  imagesMissingAlt: number;
  headingCount: number;
  hasStoryContent: boolean;
  journeyFilled: number;
  hasArchitecture: boolean;
  hasTimeline: boolean;
  hasBlocks: boolean;
  incomingLinks: number;
  titleDuplicates: number;
  descriptionDuplicates: number;
}

function countStoryJourneyFields(project: Project): number {
  const journey = project.story?.journey;
  if (!journey) return 0;
  return Object.values(journey).filter((value) => value?.trim()).length;
}

function countProjectImages(project: Project): { total: number; missingAlt: number } {
  let total = 0;
  let missingAlt = 0;
  const visit = (images: { alt: string }[] | undefined) => {
    for (const image of images ?? []) {
      total += 1;
      if (!image.alt.trim()) missingAlt += 1;
    }
  };
  for (const section of project.sections) visit(section.images);
  const story = project.story;
  if (story) {
    for (const milestone of story.timeline ?? []) visit(milestone.images);
    visit(story.architecture?.diagrams);
    for (const version of story.versions ?? []) visit(version.media);
    for (const block of story.blocks ?? []) {
      if (block.type === 'image') {
        total += 1;
        if (!block.image.alt.trim()) missingAlt += 1;
      } else if (block.type === 'gallery') {
        visit(block.images);
      } else if (block.type === 'feature' && block.media) {
        total += 1;
        if (!block.media.alt.trim()) missingAlt += 1;
      }
    }
  }
  return { total, missingAlt };
}

function buildView(
  project: Project,
  ctx: SeoAuditContext,
): ProjectAuditView {
  const resolved = resolveProjectSeo(project);
  const { total, missingAlt } = countProjectImages(project);
  const story = project.story;
  return {
    project,
    seo: project.seo ?? {},
    eligible: isEligiblePublicProject(project),
    resolvedTitle: resolved.title,
    resolvedDescription: resolved.description,
    resolvedCanonical: resolved.canonicalUrl,
    resolvedImage: resolved.openGraph.image,
    imageCount: total,
    imagesMissingAlt: missingAlt,
    headingCount: projectHeadingCount(project),
    hasStoryContent: projectHasMeaningfulStory(project),
    journeyFilled: countStoryJourneyFields(project),
    hasArchitecture: Boolean(
      story?.architecture && Object.keys(story.architecture).length > 0,
    ),
    hasTimeline: (story?.timeline?.length ?? 0) > 0,
    hasBlocks: (story?.blocks?.length ?? 0) > 0,
    incomingLinks: ctx.incomingLinks.get(project.slug) ?? 0,
    titleDuplicates: ctx.titleCounts.get(resolved.title.toLowerCase()) ?? 1,
    descriptionDuplicates:
      ctx.descriptionCounts.get(resolved.description.toLowerCase()) ?? 1,
  };
}

const RULES: AuditRule[] = [
  // ---- Metadata ----
  {
    id: 'meta.title-short',
    category: 'metadata',
    weight: 2,
    issue: {
      severity: 'suggestion',
      message: 'Resolved meta title is very short.',
      recommendation:
        'Aim for 20–60 characters so the title is descriptive in search results.',
      autofix: true,
      suggestion: 'Set a custom meta title including the project name and focus keyword.',
    },
    test: (v) => v.resolvedTitle.trim().length < SEO_RECOMMENDED.titleMin,
  },
  {
    id: 'meta.title-long',
    category: 'metadata',
    weight: 4,
    issue: {
      severity: 'warning',
      message: 'Resolved meta title exceeds the recommended length.',
      recommendation:
        'Keep titles under ~60 characters; search engines may truncate longer titles.',
      autofix: true,
      suggestion: 'Shorten the custom meta title or project title.',
    },
    test: (v) => v.resolvedTitle.trim().length > SEO_RECOMMENDED.titleMax,
  },
  {
    id: 'meta.description-missing',
    category: 'metadata',
    weight: 8,
    issue: {
      severity: 'critical',
      message: 'No meta description could be resolved.',
      recommendation: 'Add a tagline or short description to the project.',
      autofix: false,
    },
    test: (v) => v.resolvedDescription.trim().length === 0,
  },
  {
    id: 'meta.description-short',
    category: 'metadata',
    weight: 3,
    issue: {
      severity: 'suggestion',
      message: 'Meta description is shorter than recommended.',
      recommendation:
        'Descriptions of 70–160 characters give searchers enough context to click.',
      autofix: true,
      suggestion: 'Write a custom meta description summarizing the project.',
    },
    test: (v) =>
      v.resolvedDescription.trim().length > 0 &&
      v.resolvedDescription.trim().length < SEO_RECOMMENDED.descriptionMin,
  },
  {
    id: 'meta.description-long',
    category: 'metadata',
    weight: 3,
    issue: {
      severity: 'warning',
      message: 'Meta description exceeds the recommended length.',
      recommendation:
        'Keep descriptions under ~160 characters to avoid truncation in results.',
      autofix: true,
      suggestion: 'Trim the custom meta description.',
    },
    test: (v) => v.resolvedDescription.trim().length > SEO_RECOMMENDED.descriptionMax,
  },
  {
    id: 'meta.duplicate-title',
    category: 'metadata',
    weight: 6,
    issue: {
      severity: 'warning',
      message: 'Another project resolves to the same meta title.',
      recommendation:
        'Give each project a unique meta title so search results are distinguishable.',
      autofix: false,
    },
    test: (v) => v.titleDuplicates > 1,
  },
  {
    id: 'meta.duplicate-description',
    category: 'metadata',
    weight: 4,
    issue: {
      severity: 'warning',
      message: 'Another project resolves to the same meta description.',
      recommendation:
        'Write a unique meta description per project to improve snippet quality.',
      autofix: false,
    },
    test: (v) => v.descriptionDuplicates > 1,
  },
  {
    id: 'meta.custom-missing',
    category: 'metadata',
    weight: 2,
    issue: {
      severity: 'suggestion',
      message: 'No custom meta title or description configured.',
      recommendation:
        'Custom metadata gives better control over search snippets than auto-generated fallbacks.',
      autofix: true,
      suggestion: 'Use the generated defaults as a starting point and refine them.',
    },
    test: (v) => !v.seo.metaTitle?.trim() && !v.seo.metaDescription?.trim(),
  },
  {
    id: 'meta.canonical-invalid',
    category: 'metadata',
    weight: 8,
    issue: {
      severity: 'critical',
      message: 'Custom canonical URL is invalid or points outside allowed site origins.',
      recommendation:
        'Use a site-relative path or an absolute URL on this site’s domain.',
      autofix: false,
    },
    test: (v) => {
      const custom = v.seo.canonicalUrl?.trim();
      return Boolean(custom) && !isAllowedCanonicalUrl(custom as string);
    },
  },
  {
    id: 'meta.canonical-custom',
    category: 'metadata',
    weight: 1,
    issue: {
      severity: 'suggestion',
      message: 'A custom canonical URL is set.',
      recommendation:
        'Verify the canonical intentionally points at the preferred URL for this page.',
      autofix: false,
    },
    test: (v) => {
      const custom = v.seo.canonicalUrl?.trim();
      return Boolean(custom) && isAllowedCanonicalUrl(custom as string);
    },
  },

  // ---- Content ----
  {
    id: 'content.description-thin',
    category: 'content',
    weight: 6,
    issue: {
      severity: 'warning',
      message: 'Full project description is very short.',
      recommendation:
        'Expand the description so the page offers substantive content for visitors and search engines.',
      autofix: false,
    },
    test: (v) => v.project.fullDescription.trim().length < 200,
  },
  {
    id: 'content.no-sections',
    category: 'content',
    weight: 8,
    issue: {
      severity: 'warning',
      message: 'Project has no story sections or storytelling content.',
      recommendation:
        'Add story sections or a development story to give the page meaningful depth.',
      autofix: false,
    },
    test: (v) => v.project.sections.length === 0 && !v.hasStoryContent,
  },
  {
    id: 'content.technologies-missing',
    category: 'content',
    weight: 10,
    issue: {
      severity: 'critical',
      message: 'Project has no technologies listed.',
      recommendation: 'Add at least one technology so the project can be discovered.',
      autofix: false,
    },
    test: (v) => v.project.technologies.length === 0,
  },
  {
    id: 'content.headings-missing',
    category: 'content',
    weight: 3,
    issue: {
      severity: 'suggestion',
      message: 'Page has no clear section headings.',
      recommendation:
        'Use titled sections or heading blocks to structure the content for readers and crawlers.',
      autofix: false,
    },
    test: (v) => v.headingCount === 0,
  },
  {
    id: 'content.images-missing',
    category: 'content',
    weight: 3,
    issue: {
      severity: 'suggestion',
      message: 'Project has no images.',
      recommendation:
        'Add screenshots or diagrams — they improve engagement and social previews.',
      autofix: false,
    },
    test: (v) => v.imageCount === 0,
  },
  {
    id: 'content.image-alt-missing',
    category: 'content',
    weight: 4,
    issue: {
      severity: 'warning',
      message: 'Some images are missing alternative text.',
      recommendation:
        'Describe each image for accessibility and image-search context.',
      autofix: false,
    },
    test: (v) => v.imagesMissingAlt > 0,
  },
  {
    id: 'content.story-sparse',
    category: 'content',
    weight: 3,
    issue: {
      severity: 'suggestion',
      message: 'Story exists but has little meaningful content.',
      recommendation:
        'Fill in journey fields, milestones, or content blocks to enrich the story.',
      autofix: false,
    },
    test: (v) =>
      v.project.story !== null &&
      v.journeyFilled === 0 &&
      !v.hasTimeline &&
      !v.hasBlocks &&
      !v.hasArchitecture,
  },

  // ---- Storytelling (only penalized lightly; optional sections) ----
  {
    id: 'story.journey-empty',
    category: 'content',
    weight: 2,
    issue: {
      severity: 'suggestion',
      message: 'Development journey section is empty.',
      recommendation: 'Describe the inspiration, problem, and approach.',
      autofix: false,
    },
    test: (v) => v.project.story !== null && v.journeyFilled === 0,
  },
  {
    id: 'story.architecture-missing',
    category: 'content',
    weight: 1,
    issue: {
      severity: 'suggestion',
      message: 'No architecture explanation in the story.',
      recommendation: 'Explain the technical architecture for depth.',
      autofix: false,
    },
    test: (v) => v.project.story !== null && !v.hasArchitecture,
  },
  {
    id: 'story.timeline-empty',
    category: 'content',
    weight: 1,
    issue: {
      severity: 'suggestion',
      message: 'Development timeline has no milestones.',
      recommendation: 'Add key milestones to show project evolution.',
      autofix: false,
    },
    test: (v) => v.project.story !== null && !v.hasTimeline,
  },
  {
    id: 'story.blocks-empty',
    category: 'content',
    weight: 1,
    issue: {
      severity: 'suggestion',
      message: 'No custom content blocks in the story.',
      recommendation: 'Add text, feature, or media blocks for richer storytelling.',
      autofix: false,
    },
    test: (v) => v.project.story !== null && !v.hasBlocks,
  },

  // ---- Technical ----
  {
    id: 'tech.robots-noindex',
    category: 'technical',
    weight: 6,
    issue: {
      severity: 'warning',
      message: 'Project is set to noindex.',
      recommendation:
        'Enable indexing if this project should appear in search results.',
      autofix: true,
      suggestion: 'Set robotsIndex to true.',
    },
    test: (v) => v.eligible && v.seo.robotsIndex === false,
  },
  {
    id: 'tech.structured-data-disabled',
    category: 'technical',
    weight: 6,
    issue: {
      severity: 'warning',
      message: 'Structured data (JSON-LD) is disabled for this project.',
      recommendation: 'Enable structured data to improve rich-result eligibility.',
      autofix: true,
      suggestion: 'Set structuredDataEnabled to true.',
    },
    test: (v) => v.seo.structuredDataEnabled === false,
  },

  // ---- Structured data ----
  {
    id: 'sd.enabled',
    category: 'structured-data',
    weight: 10,
    issue: {
      severity: 'warning',
      message: 'JSON-LD structured data is disabled.',
      recommendation: 'Enable it so the page emits CreativeWork/WebPage markup.',
      autofix: true,
      suggestion: 'Set structuredDataEnabled to true.',
    },
    test: (v) => v.seo.structuredDataEnabled === false,
  },

  // ---- Social ----
  {
    id: 'social.og-image-missing',
    category: 'social',
    weight: 6,
    issue: {
      severity: 'warning',
      message: 'No Open Graph image could be resolved.',
      recommendation:
        'Add a project image or set a custom og:image for better share previews.',
      autofix: false,
    },
    test: (v) => v.resolvedImage === null,
  },
  {
    id: 'social.custom-missing',
    category: 'social',
    weight: 2,
    issue: {
      severity: 'suggestion',
      message: 'No custom social titles or descriptions configured.',
      recommendation:
        'Customize og:/twitter: fields to control how the page appears when shared.',
      autofix: true,
      suggestion: 'Reuse the meta title/description as social defaults, then refine.',
    },
    test: (v) =>
      !v.seo.ogTitle?.trim() &&
      !v.seo.ogDescription?.trim() &&
      !v.seo.twitterTitle?.trim() &&
      !v.seo.twitterDescription?.trim(),
  },

  // ---- Internal linking ----
  {
    id: 'links.incoming-zero',
    category: 'internal-linking',
    weight: 4,
    issue: {
      severity: 'suggestion',
      message: 'No related projects link to this project.',
      recommendation:
        'Share technologies or categories with other projects so discovery surfaces connect them.',
      autofix: false,
    },
    test: (v) => v.eligible && v.incomingLinks === 0,
  },
  {
    id: 'links.incoming-low',
    category: 'internal-linking',
    weight: 2,
    issue: {
      severity: 'suggestion',
      message: 'Very few internal links point to this project.',
      recommendation:
        'Consider relating it to more projects via shared technologies or categories.',
      autofix: false,
    },
    test: (v) => v.eligible && v.incomingLinks > 0 && v.incomingLinks <= 2,
  },
];

export function buildAuditContext(projects: Project[]): SeoAuditContext {
  const resolvedTitles = new Map<string, number>();
  const resolvedDescriptions = new Map<string, number>();
  for (const project of projects) {
    const resolved = resolveProjectSeo(project);
    const titleKey = resolved.title.trim().toLowerCase();
    const descKey = resolved.description.trim().toLowerCase();
    if (titleKey) {
      resolvedTitles.set(titleKey, (resolvedTitles.get(titleKey) ?? 0) + 1);
    }
    if (descKey) {
      resolvedDescriptions.set(descKey, (resolvedDescriptions.get(descKey) ?? 0) + 1);
    }
  }
  return {
    titleCounts: resolvedTitles,
    descriptionCounts: resolvedDescriptions,
    incomingLinks: computeIncomingLinkCounts(projects),
  };
}

export const SEO_CATEGORY_ORDER = Object.keys(
  SEO_CATEGORY_WEIGHTS,
) as SeoIssueCategory[];

export function auditProject(
  project: Project,
  ctx: SeoAuditContext,
): SeoAuditResult {
  const view = buildView(project, ctx);
  const issues: SeoIssue[] = [];
  const triggeredByCategory = new Map<SeoIssueCategory, number>();
  const totalByCategory = new Map<SeoIssueCategory, number>();

  for (const rule of RULES) {
    totalByCategory.set(
      rule.category,
      (totalByCategory.get(rule.category) ?? 0) + rule.weight,
    );
    if (rule.test(view)) {
      triggeredByCategory.set(
        rule.category,
        (triggeredByCategory.get(rule.category) ?? 0) + rule.weight,
      );
      issues.push({
        id: rule.id,
        severity: rule.issue.severity,
        category: rule.category,
        message: rule.issue.message,
        recommendation: rule.issue.recommendation,
        autofix: rule.issue.autofix,
        ...(rule.issue.suggestion ? { suggestion: rule.issue.suggestion } : {}),
      });
    }
  }

  const categories: SeoCategoryScore[] = (
    Object.keys(SEO_CATEGORY_WEIGHTS) as SeoIssueCategory[]
  ).map((category) => {
    const total = totalByCategory.get(category) ?? 0;
    const triggered = triggeredByCategory.get(category) ?? 0;
    const score = total === 0 ? 100 : Math.round(100 * (1 - triggered / total));
    return {
      category,
      label: CATEGORY_LABELS[category],
      score,
      weight: SEO_CATEGORY_WEIGHTS[category],
    };
  });

  const score = Math.round(
    categories.reduce((sum, entry) => sum + entry.score * entry.weight, 0),
  );

  return {
    slug: project.slug,
    title: project.title,
    eligible: view.eligible,
    score,
    categories,
    issues,
  };
}

export async function auditAllProjects(
  repos: PublicRepositories,
): Promise<{ projects: Project[]; audits: Map<string, SeoAuditResult> }> {
  const projects = await repos.projects.listAll({ limit: 1000 });
  const ctx = buildAuditContext(projects);
  const audits = new Map<string, SeoAuditResult>();
  for (const project of projects) {
    audits.set(project.slug, auditProject(project, ctx));
  }
  return { projects, audits };
}

export function relatedLinkSuggestionsFor(
  project: Project,
  projects: Project[],
) {
  const eligible = projects.filter(isEligiblePublicProject);
  return topInternalLinkSuggestions(project, eligible);
}
