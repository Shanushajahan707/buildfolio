import {
  ECOSYSTEM_RELATIONSHIP_TYPES,
  ECOSYSTEM_RELATIONSHIP_LABELS,
  type EcosystemRelationshipType,
} from "@/types/ecosystem";

export const RELATIONSHIP_COLORS: Record<EcosystemRelationshipType, string> = {
  "shared-technology": "#2dd4bf",
  "same-category": "#818cf8",
  "same-approach": "#f59e0b",
  "similar-complexity": "#94a3b8",
  "shared-architecture": "#e879f9",
};

export function relationshipColor(type: EcosystemRelationshipType): string {
  return RELATIONSHIP_COLORS[type] ?? "#64748b";
}

export function EcosystemLegend() {
  return (
    <ul
      className="flex flex-wrap items-center gap-x-4 gap-y-2"
      aria-label="Relationship legend"
    >
      {ECOSYSTEM_RELATIONSHIP_TYPES.map((type) => (
        <li key={type} className="flex items-center gap-1.5 text-xs text-muted">
          <span
            aria-hidden="true"
            className="inline-block h-0.5 w-6 rounded-full"
            style={{ backgroundColor: RELATIONSHIP_COLORS[type] }}
          />
          {ECOSYSTEM_RELATIONSHIP_LABELS[type]}
        </li>
      ))}
    </ul>
  );
}
