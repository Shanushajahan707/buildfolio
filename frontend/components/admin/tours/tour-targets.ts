import type { AdminProject } from "@/types/admin";
import type { ProjectDocumentation } from "@/types/documentation";
import type { ArchitectureProfile, ArchitectureDiagram } from "@/types/architecture";
import type { StoryBlock, StorySectionKey } from "@/types/project";
import type { TourTarget, TourTargetType } from "@/types/tour";

export const TOUR_TARGET_TYPES: { value: TourTargetType; label: string }[] = [
  { value: "project-overview", label: "Project overview" },
  { value: "story-section", label: "Story section" },
  { value: "story-block", label: "Story block" },
  { value: "documentation-page", label: "Documentation page" },
  { value: "documentation-block", label: "Documentation block" },
  { value: "architecture-diagram", label: "Architecture diagram" },
  { value: "architecture-node", label: "Architecture node" },
  { value: "architecture-flow", label: "Architecture flow" },
  { value: "api-endpoint", label: "API endpoint" },
  { value: "monitoring-status", label: "Monitoring status" },
  { value: "external-link", label: "External link" },
  { value: "custom-content", label: "Custom content" },
];

export const STORY_SECTION_OPTIONS: { value: StorySectionKey; label: string }[] = [
  { value: "journey", label: "Journey" },
  { value: "timeline", label: "Timeline" },
  { value: "architecture", label: "Architecture" },
  { value: "blocks", label: "Blocks" },
  { value: "metrics", label: "Metrics" },
  { value: "versions", label: "Versions" },
];

export interface TourTargetResources {
  project: AdminProject;
  documentation: ProjectDocumentation | null;
  architecture: ArchitectureProfile | null;
}

export interface TargetOption {
  value: string;
  label: string;
  description?: string;
}

export function storyBlockOptions(project: AdminProject): TargetOption[] {
  const blocks = project.story?.blocks ?? [];
  return blocks.map((block: StoryBlock) => ({
    value: block.id,
    label: block.title ?? `${block.type} block`,
    description: block.type,
  }));
}

export function docPageOptions(docs: ProjectDocumentation | null): TargetOption[] {
  if (!docs?.enabled) return [];
  return docs.groups.flatMap((group) =>
    group.pages.map((page) => ({
      value: page.slug,
      label: page.title,
      description: group.title,
    })),
  );
}

export function docBlockOptions(
  docs: ProjectDocumentation | null,
  pageSlug: string,
): TargetOption[] {
  if (!docs?.enabled) return [];
  const page = docs.groups
    .flatMap((group) => group.pages)
    .find((p) => p.slug === pageSlug);
  return (page?.content ?? []).map((block) => ({
    value: block.id,
    label:
      "title" in block && block.title
        ? block.title
        : `${block.type} block`,
    description: block.type,
  }));
}

export function diagramOptions(
  arch: ArchitectureProfile | null,
): TargetOption[] {
  if (!arch?.enabled) return [];
  return arch.diagrams.map((diagram) => ({
    value: diagram.slug,
    label: diagram.title,
    description: diagram.type,
  }));
}

export function nodeOptions(
  arch: ArchitectureProfile | null,
  diagramSlug: string,
): { diagram: ArchitectureDiagram | null; options: TargetOption[] } {
  const diagram =
    arch?.diagrams.find((d) => d.slug === diagramSlug) ?? null;
  return {
    diagram,
    options: (diagram?.nodes ?? []).map((node) => ({
      value: node.id,
      label: node.label,
      description: node.technology ?? node.category,
    })),
  };
}

export function flowOptions(
  arch: ArchitectureProfile | null,
  diagramSlug: string,
): TargetOption[] {
  const diagram =
    arch?.diagrams.find((d) => d.slug === diagramSlug) ?? null;
  return (diagram?.flows ?? []).map((flow) => ({
    value: flow.id,
    label: flow.title,
    description: flow.description,
  }));
}

export function endpointOptions(
  docs: ProjectDocumentation | null,
): TargetOption[] {
  const api = docs?.api;
  if (!api?.enabled) return [];
  return api.endpoints.map((endpoint) => ({
    value: endpoint.id,
    label: `${endpoint.method} ${endpoint.path} — ${endpoint.name}`,
    description: endpoint.group,
  }));
}

export function defaultTarget(type: TourTargetType): TourTarget {
  switch (type) {
    case "story-section":
      return { type, section: "journey" };
    case "story-block":
      return { type, blockId: "" };
    case "documentation-page":
      return { type, pageSlug: "" };
    case "documentation-block":
      return { type, pageSlug: "", blockId: "" };
    case "architecture-diagram":
      return { type, diagramSlug: "" };
    case "architecture-node":
      return { type, diagramSlug: "", nodeId: "" };
    case "architecture-flow":
      return { type, diagramSlug: "", flowId: "" };
    case "api-endpoint":
      return { type, endpointId: "" };
    case "external-link":
      return { type, url: "" };
    default:
      return { type };
  }
}
