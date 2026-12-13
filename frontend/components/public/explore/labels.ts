import type {
  ExploreSort,
  ProjectApproach,
  ProjectComplexity,
} from "@/types/project";
import { projectCategoryLabel, projectStatusLabel } from "@/lib/project-display";

export const exploreSortOptions: { value: ExploreSort; label: string }[] = [
  { value: "latest", label: "Latest" },
  { value: "oldest", label: "Oldest" },
  { value: "updated", label: "Recently updated" },
  { value: "title-asc", label: "A–Z" },
  { value: "title-desc", label: "Z–A" },
  { value: "featured", label: "Featured first" },
  { value: "relevance", label: "Relevance" },
];

export const approachOptions: { value: ProjectApproach; label: string }[] = [
  { value: "coded", label: "Coded" },
  { value: "ai-assisted", label: "AI-assisted" },
  { value: "vibe-coded", label: "Vibe-coded" },
  { value: "hybrid", label: "Hybrid" },
];

export const complexityOptions: { value: ProjectComplexity; label: string }[] = [
  { value: "simple", label: "Simple" },
  { value: "moderate", label: "Moderate" },
  { value: "advanced", label: "Advanced" },
];

export function approachLabel(value: ProjectApproach): string {
  return approachOptions.find((option) => option.value === value)?.label ?? value;
}

export function complexityLabel(value: ProjectComplexity): string {
  return (
    complexityOptions.find((option) => option.value === value)?.label ?? value
  );
}

export function sortLabel(value: ExploreSort): string {
  return exploreSortOptions.find((option) => option.value === value)?.label ?? value;
}

export { projectCategoryLabel, projectStatusLabel };
