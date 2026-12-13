import type { RecommendationReason } from "@/types/discovery";

export function ReasonChips({
  reasons,
  max = 2,
}: {
  reasons: RecommendationReason[];
  max?: number;
}) {
  if (reasons.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Why this was recommended">
      {reasons.slice(0, max).map((reason) => (
        <li
          key={reason.code}
          className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[11px] text-foreground/90"
        >
          {reason.label}
        </li>
      ))}
      {reasons.length > max ? (
        <li className="px-1 py-1 text-[11px] text-muted">
          +{reasons.length - max} more
        </li>
      ) : null}
    </ul>
  );
}
