export const SEO_LIMITS = {
  metaTitle: 70,
  metaDescription: 200,
  focusKeywordsMax: 10,
  secondaryKeywordsMax: 20,
  keywordMaxLength: 60,
} as const;

export const SEO_RECOMMENDED = {
  titleMin: 20,
  titleMax: 60,
  descriptionMin: 70,
  descriptionMax: 160,
} as const;

/**
 * Optional per-project SEO overrides stored on the project document.
 * Every field is optional — the metadata engine falls back to project
 * content when a value is not provided.
 */
export interface ProjectSeo {
  metaTitle?: string | undefined;
  metaDescription?: string | undefined;
  canonicalUrl?: string | undefined;
  robotsIndex?: boolean | undefined;
  robotsFollow?: boolean | undefined;
  ogTitle?: string | undefined;
  ogDescription?: string | undefined;
  ogImage?: string | undefined;
  twitterTitle?: string | undefined;
  twitterDescription?: string | undefined;
  twitterImage?: string | undefined;
  focusKeywords?: string[] | undefined;
  secondaryKeywords?: string[] | undefined;
  imageAltText?: string | undefined;
  structuredDataEnabled?: boolean | undefined;
}

export type SeoIssueSeverity = 'critical' | 'warning' | 'suggestion';

export type SeoIssueCategory =
  | 'metadata'
  | 'content'
  | 'technical'
  | 'structured-data'
  | 'social'
  | 'internal-linking';

export interface SeoIssue {
  id: string;
  severity: SeoIssueSeverity;
  category: SeoIssueCategory;
  message: string;
  recommendation: string;
  autofix: boolean;
  suggestion?: string | undefined;
}

export interface SeoCategoryScore {
  category: SeoIssueCategory;
  label: string;
  score: number;
  weight: number;
}

export interface SeoAuditResult {
  slug: string;
  title: string;
  eligible: boolean;
  score: number;
  categories: SeoCategoryScore[];
  issues: SeoIssue[];
}

export interface SeoProjectRow {
  slug: string;
  title: string;
  publication: string;
  visibility: string;
  eligible: boolean;
  score: number;
  critical: number;
  warning: number;
  suggestion: number;
  hasCustomMeta: boolean;
  canonicalStatus: 'default' | 'custom' | 'invalid';
  structuredDataEnabled: boolean;
  metaTitle: string;
  metaDescription: string | null;
}

export interface SeoOverview {
  totalProjects: number;
  eligibleProjects: number;
  projectsWithCompleteMetadata: number;
  projectsWithMissingMetadata: number;
  criticalIssues: number;
  warningIssues: number;
  suggestionIssues: number;
  averageScore: number;
  categoryAverages: SeoCategoryScore[];
}

export interface ResolvedProjectSeo {
  title: string;
  description: string;
  canonicalUrl: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  openGraph: {
    title: string;
    description: string;
    image: string | null;
    url: string;
    type: 'article';
    siteName: string;
  };
  twitter: {
    card: 'summary' | 'summary_large_image';
    title: string;
    description: string;
    image: string | null;
  };
  keywords: string[];
  imageAltText: string | null;
  structuredDataEnabled: boolean;
}

export interface InternalLinkSuggestion {
  targetSlug: string;
  targetTitle: string;
  score: number;
  reasons: string[];
}

export interface InternalLinkReport {
  projectSlug: string;
  outgoing: InternalLinkSuggestion[];
  incomingCount: number;
  incomingFrom: string[];
}

export interface SeoProjectDetail {
  project: {
    slug: string;
    title: string;
    publication: string;
    visibility: string;
    eligible: boolean;
  };
  seo: ProjectSeo | null;
  resolved: ResolvedProjectSeo;
  audit: SeoAuditResult;
  internalLinks: InternalLinkReport;
}

export interface SeoInsights {
  available: boolean;
  range: { from: string; to: string };
  topProjects: Array<{
    slug: string;
    title: string | null;
    views: number;
    uniqueSessions: number;
    externalClicks: number;
  }>;
  topTechnologyPages: Array<{ name: string; visits: number }>;
  note: string;
}
