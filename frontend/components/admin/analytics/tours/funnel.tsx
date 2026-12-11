import type { TourFunnelStage } from "@/lib/admin/tourAnalytics";
import { EmptyState, formatNumber } from "../widgets";

export function TourFunnel({ stages }: { stages: TourFunnelStage[] }) {
  if (stages.length === 0) {
    return <EmptyState message="No funnel data in this range." />;
  }
  const max = Math.max(...stages.map((stage) => stage.sessions), 1);
  const discovered = stages[0]?.sessions ?? 0;
  const completed = stages[stages.length - 1]?.sessions ?? 0;
  const overall =
    discovered > 0 ? Math.round((completed / discovered) * 1000) / 10 : null;

  return (
    <div>
      <ol className="space-y-2">
        {stages.map((stage, index) => {
          const width = Math.max(2, (stage.sessions / max) * 100);
          return (
            <li key={stage.key}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-foreground">{stage.label}</span>
                <span className="shrink-0 font-mono text-xs text-muted">
                  {formatNumber(stage.sessions)}
                  {stage.conversionFromPrevious !== null ? (
                    <span className="ml-2 text-muted/70">
                      {stage.conversionFromPrevious.toFixed(1)}% of prev
                    </span>
                  ) : null}
                </span>
              </div>
              <div
                className="mt-1 h-2 overflow-hidden rounded-full bg-background"
                role="presentation"
              >
                <div
                  className={`h-full rounded-full ${
                    index === stages.length - 1
                      ? "bg-emerald-400/80"
                      : "bg-accent/70"
                  }`}
                  style={{ width: `${width}%` }}
                />
              </div>
              {stage.dropOffFromPrevious !== null &&
              stage.dropOffFromPrevious > 0 ? (
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-rose-300/80">
                  −{stage.dropOffFromPrevious.toFixed(1)}% drop-off
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
      {overall !== null ? (
        <p className="mt-4 text-sm text-muted">
          Overall conversion from discovery to completion:{" "}
          <span className="font-medium text-foreground">{overall}%</span>
        </p>
      ) : null}
    </div>
  );
}
