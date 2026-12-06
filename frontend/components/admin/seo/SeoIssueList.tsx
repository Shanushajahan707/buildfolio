"use client";

import type { SeoIssue, SeoIssueSeverity } from "@/types/admin";

const SEVERITY_STYLES: Record<SeoIssueSeverity, string> = {
  critical: "border-red-400/40 bg-red-400/10 text-red-200",
  warning: "border-amber-300/40 bg-amber-300/10 text-amber-200",
  suggestion: "border-border bg-surface text-muted",
};

const SEVERITY_LABELS: Record<SeoIssueSeverity, string> = {
  critical: "Critical",
  warning: "Warning",
  suggestion: "Suggestion",
};

export function SeoIssueList({ issues }: { issues: SeoIssue[] }) {
  if (issues.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
        No SEO issues found for this project.
      </p>
    );
  }

  const order: SeoIssueSeverity[] = ["critical", "warning", "suggestion"];
  const sorted = [...issues].sort(
    (a, b) => order.indexOf(a.severity) - order.indexOf(b.severity),
  );

  return (
    <ul className="flex flex-col gap-3">
      {sorted.map((issue) => (
        <li
          key={issue.id}
          className={`rounded-xl border px-4 py-3 ${SEVERITY_STYLES[issue.severity]}`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-current/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]">
              {SEVERITY_LABELS[issue.severity]}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] opacity-70">
              {issue.category}
            </span>
            {issue.autofix ? (
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                auto-fixable
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-sm">{issue.message}</p>
          <p className="mt-1 text-xs opacity-80">{issue.recommendation}</p>
          {issue.suggestion ? (
            <p className="mt-1 text-xs text-accent/90">Suggestion: {issue.suggestion}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
