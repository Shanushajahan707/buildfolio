import type { ProjectCategory, ProjectStatus, ProjectTechnology, ProjectLink } from "./project";

export type ComparisonCategory =
  | "overview"
  | "technologies"
  | "architecture"
  | "development"
  | "features"
  | "resources"
  | "project-story";

export type ComparisonValueStatus =
  | "available"
  | "not-documented"
  | "not-applicable"
  | "unavailable";

export type ComparisonCellValue = string | number | boolean | string[] | null;

export interface ComparisonCell {
  value: ComparisonCellValue;
  status: ComparisonValueStatus;
}

export interface ComparisonField {
  key: string;
  label: string;
  category: ComparisonCategory;
  values: Record<string, ComparisonCell>;
}

export interface ComparisonProjectHeader {
  slug: string;
  title: string;
  tagline: string;
  category: ProjectCategory;
  status: ProjectStatus;
  accentColor: string;
  isFeatured: boolean;
  publishedAt: string | null;
  updatedAt: string | null;
  technologies: ProjectTechnology[];
  links: ProjectLink[];
  href: string;
}

export interface ProjectComparison {
  projects: ComparisonProjectHeader[];
  fields: ComparisonField[];
  sharedTechnologies: string[];
  uniqueTechnologies: Record<string, string[]>;
  missingSlugs: string[];
  generatedAt: string;
}

export const COMPARISON_CATEGORY_LABELS: Record<ComparisonCategory, string> = {
  overview: "Overview",
  technologies: "Technology stack",
  architecture: "Architecture",
  development: "Development approach",
  features: "Features & capabilities",
  resources: "Resources",
  "project-story": "Project story",
};

export const COMPARISON_CATEGORY_ORDER: ComparisonCategory[] = [
  "overview",
  "technologies",
  "architecture",
  "development",
  "features",
  "resources",
  "project-story",
];
