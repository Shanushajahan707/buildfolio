export type ProjectStatus =
  | "idea"
  | "planning"
  | "development"
  | "completed"
  | "live"
  | "maintaining"
  | "archived"
  | "discontinued";

export type ProjectCategory =
  | "personal"
  | "client"
  | "business"
  | "experimental"
  | "learning"
  | "open-source";

export type TechnologyCategory =
  | "frontend"
  | "backend"
  | "database"
  | "infrastructure"
  | "tool"
  | "design";

export interface ProjectTechnology {
  name: string;
  category: TechnologyCategory;
}

export type ProjectLinkKind = "live" | "source" | "docs" | "demo" | "other";

export interface ProjectLink {
  label: string;
  url: string;
  kind: ProjectLinkKind;
}

export type ProjectSectionType = "rich-text" | "gallery" | "links" | "quote" | "custom";

export interface ProjectGalleryItem {
  url: string;
  alt: string;
  caption?: string;
}

export interface ProjectSection {
  id: string;
  type: ProjectSectionType;
  title?: string;
  body?: string;
  links?: ProjectLink[];
  images?: ProjectGalleryItem[];
}

export interface PublicProjectAnswer {
  questionKey: string;
  label: string;
  value: string;
}

export interface PublicProjectSummary {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  shortDescription: string;
  category: ProjectCategory;
  status: ProjectStatus;
  technologies: ProjectTechnology[];
  accentColor: string;
  isFeatured: boolean;
  displayOrder: number;
  publishedAt: string;
}

export interface PublicProject extends PublicProjectSummary {
  fullDescription: string;
  links: ProjectLink[];
  sections: ProjectSection[];
  answers: PublicProjectAnswer[];
}
