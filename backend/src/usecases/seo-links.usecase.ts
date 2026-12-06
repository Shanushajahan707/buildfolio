import type { Project } from '../entities/project.entity.js';
import type { InternalLinkSuggestion } from '../entities/seo.entity.js';

export interface LinkScore {
  score: number;
  reasons: string[];
}

const MAX_SUGGESTIONS = 5;

/**
 * Deterministic related-project scoring for internal-link recommendations.
 * Mirrors the Phase 13 discovery weights so suggestions match what visitors
 * already see as "related projects" on the public site.
 */
export function scoreInternalLink(source: Project, candidate: Project): LinkScore {
  const sourceTech = new Set(
    source.technologies.map((tech) => tech.name.toLowerCase()),
  );
  const shared = [
    ...new Set(
      candidate.technologies
        .map((tech) => tech.name)
        .filter((name) => sourceTech.has(name.toLowerCase())),
    ),
  ];

  const reasons: string[] = [];
  let score = 0;

  if (shared.length > 0) {
    score += shared.length * 4;
    reasons.push(
      `Shares ${shared.length} ${shared.length === 1 ? 'technology' : 'technologies'}: ${shared.slice(0, 3).join(', ')}${shared.length > 3 ? '…' : ''}`,
    );
  }
  if (candidate.category === source.category) {
    score += 2;
    reasons.push('Same project category');
  }
  if (source.approach && candidate.approach && source.approach === candidate.approach) {
    score += 1;
    reasons.push('Same development approach');
  }
  if (
    source.complexity &&
    candidate.complexity &&
    source.complexity === candidate.complexity
  ) {
    score += 1;
    reasons.push('Same complexity level');
  }

  return { score, reasons };
}

export function isEligiblePublicProject(project: Project): boolean {
  return project.publication === 'published' && project.visibility === 'public';
}

export function topInternalLinkSuggestions(
  source: Project,
  candidates: Project[],
  limit = MAX_SUGGESTIONS,
): InternalLinkSuggestion[] {
  return candidates
    .filter((candidate) => candidate.id !== source.id)
    .map((candidate) => {
      const { score, reasons } = scoreInternalLink(source, candidate);
      return {
        targetSlug: candidate.slug,
        targetTitle: candidate.title,
        score,
        reasons,
      };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.targetTitle.localeCompare(b.targetTitle))
    .slice(0, limit);
}

/**
 * Counts how many eligible public projects would surface `slug` as a related
 * project — a proxy for incoming internal links from discovery surfaces.
 */
export function computeIncomingLinkCounts(projects: Project[]): Map<string, number> {
  const eligible = projects.filter(isEligiblePublicProject);
  const counts = new Map<string, number>(eligible.map((p) => [p.slug, 0]));
  for (const source of eligible) {
    for (const candidate of eligible) {
      if (source.id === candidate.id) continue;
      if (scoreInternalLink(source, candidate).score > 0) {
        counts.set(candidate.slug, (counts.get(candidate.slug) ?? 0) + 1);
      }
    }
  }
  return counts;
}
