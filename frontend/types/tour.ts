import type { DocVisibility } from "@/types/documentation";
import type { ProjectGalleryItem, StorySectionKey } from "@/types/project";
import type {
  ArchitectureDiagramType,
  ArchitectureNodeCategory,
  ArchitectureRelationshipType,
} from "@/types/architecture";
import type { ApiMethod } from "@/types/documentation";

export type TourDifficulty = "beginner" | "intermediate" | "advanced";
export type TourAudience =
  | "general"
  | "developer"
  | "technical"
  | "recruiter"
  | "custom";
export type TourStatus = "draft" | "published" | "archived";
export type TourCompletionMode = "manual" | "auto";

export type TourTargetType =
  | "project-overview"
  | "story-section"
  | "story-block"
  | "documentation-page"
  | "documentation-block"
  | "architecture-diagram"
  | "architecture-node"
  | "architecture-flow"
  | "api-endpoint"
  | "monitoring-status"
  | "external-link"
  | "custom-content";

export type TourTarget =
  | { type: "project-overview" }
  | { type: "story-section"; section: StorySectionKey }
  | { type: "story-block"; blockId: string }
  | { type: "documentation-page"; pageSlug: string }
  | { type: "documentation-block"; pageSlug: string; blockId: string }
  | { type: "architecture-diagram"; diagramSlug: string }
  | { type: "architecture-node"; diagramSlug: string; nodeId: string }
  | { type: "architecture-flow"; diagramSlug: string; flowId: string }
  | { type: "api-endpoint"; endpointId: string }
  | { type: "monitoring-status" }
  | { type: "external-link"; url: string }
  | { type: "custom-content" };

export type TourStepContentType =
  | "text"
  | "image"
  | "video"
  | "code"
  | "callout"
  | "checklist"
  | "link";

export type TourStepContent = { id: string } & (
  | { type: "text"; text: string }
  | { type: "image"; image: ProjectGalleryItem }
  | { type: "video"; url: string; caption?: string }
  | { type: "code"; code: string; language?: string; caption?: string }
  | { type: "callout"; text: string; tone?: "info" | "success" | "warning" | "danger" }
  | { type: "checklist"; items: string[] }
  | { type: "link"; label: string; url: string; description?: string }
);

export interface TourStep {
  id: string;
  title: string;
  description?: string;
  estimatedDurationMinutes?: number;
  order: number;
  content: TourStepContent[];
  target: TourTarget;
  completionMode: TourCompletionMode;
  optional: boolean;
  visibility: DocVisibility;
}

export interface ProjectTour {
  id: string;
  projectId: string;
  projectSlug: string;
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  coverImage?: ProjectGalleryItem;
  estimatedDurationMinutes?: number;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string;
  visibility: DocVisibility;
  status: TourStatus;
  featured: boolean;
  order: number;
  steps: TourStep[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface ProjectTourWrite {
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  coverImage?: ProjectGalleryItem;
  estimatedDurationMinutes?: number;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string;
  visibility: DocVisibility;
  featured: boolean;
  order: number;
  steps: TourStep[];
}

export type ProjectTourPatch = Partial<ProjectTourWrite>;

export interface TourReferenceIssue {
  stepId: string;
  stepTitle: string;
  targetType: TourTargetType;
  message: string;
}

// ---- Public API DTOs (mirror backend public.dto.ts) ----

export interface PublicTourImage {
  url: string;
  alt: string;
  caption: string | null;
  publicId: string | null;
}

export interface PublicTourSummary {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicTourImage | null;
  estimatedDurationMinutes: number | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  stepCount: number;
  featured: boolean;
}

export interface PublicToursListResponse {
  projectSlug: string;
  projectTitle: string;
  tours: PublicTourSummary[];
}

export type PublicTourStepPreview =
  | { kind: "project-overview" }
  | { kind: "story-section"; section: StorySectionKey }
  | {
      kind: "story-block";
      blockId: string;
      blockType: string;
      title: string | null;
    }
  | {
      kind: "documentation-page";
      pageSlug: string;
      pageTitle: string;
      description: string | null;
      excerpt: string | null;
    }
  | {
      kind: "documentation-block";
      pageSlug: string;
      pageTitle: string;
      blockId: string;
      blockTitle: string | null;
      blockType: string;
    }
  | {
      kind: "architecture-diagram";
      diagramSlug: string;
      title: string;
      description: string | null;
      diagramType: ArchitectureDiagramType;
    }
  | {
      kind: "architecture-node";
      diagramSlug: string;
      nodeId: string;
      label: string;
      description: string | null;
      technology: string | null;
      category: ArchitectureNodeCategory;
      relatedEdges: {
        id: string;
        direction: "in" | "out" | "both";
        type: ArchitectureRelationshipType;
      }[];
    }
  | {
      kind: "architecture-flow";
      diagramSlug: string;
      flowId: string;
      title: string;
      description: string | null;
      stepCount: number;
    }
  | {
      kind: "api-endpoint";
      endpointId: string;
      method: ApiMethod;
      path: string;
      name: string;
      description: string | null;
      group: string;
    }
  | {
      kind: "monitoring-status";
      monitored: boolean;
      overallStatus: "operational" | "degraded" | "down" | "unknown" | "maintenance";
      resourceCount: number;
    }
  | { kind: "external-link"; url: string }
  | { kind: "custom-content" };

export interface PublicTourStep {
  id: string;
  title: string;
  description: string | null;
  estimatedDurationMinutes: number | null;
  order: number;
  content: TourStepContent[];
  target: TourTarget;
  completionMode: TourCompletionMode;
  optional: boolean;
  available: boolean;
  unavailableReason: string | null;
  preview: PublicTourStepPreview | null;
}

export interface PublicTourDetail {
  projectSlug: string;
  projectTitle: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicTourImage | null;
  estimatedDurationMinutes: number | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  visibility: "public" | "unlisted";
  stepCount: number;
  steps: PublicTourStep[];
}
