import type { ProjectCategory, ProjectStatus } from "@/types/project";

export const projectStatusLabels: Record<ProjectStatus, string> = {
  idea: "Idea",
  planning: "Planning",
  development: "In development",
  completed: "Completed",
  live: "Live",
  maintaining: "Maintaining",
  archived: "Archived",
  discontinued: "Discontinued",
};

export function projectStatusLabel(status: ProjectStatus): string {
  return projectStatusLabels[status];
}

export function projectCategoryLabel(category: ProjectCategory): string {
  return category.replace(/-/g, " ");
}
