import type {
  DiscussionCategory,
  FeedbackCategory,
  FeedbackStatus,
  ReportReason,
} from "@/types/community";

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  general: "General",
  "feature-suggestion": "Suggestion",
  "bug-report": "Bug report",
  "ui-ux": "UI/UX",
  performance: "Performance",
  "technical-question": "Question",
  other: "Other",
};

export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = {
  pending: "Pending",
  "under-review": "Under review",
  planned: "Planned",
  "in-progress": "In progress",
  resolved: "Resolved",
  declined: "Declined",
  closed: "Closed",
};

export const DISCUSSION_CATEGORY_LABELS: Record<DiscussionCategory, string> = {
  general: "General",
  "technical-question": "Technical question",
  implementation: "Implementation",
  suggestion: "Suggestion",
  showcase: "Showcase",
  other: "Other",
};

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: "Spam",
  abuse: "Abuse or harassment",
  "off-topic": "Off-topic",
  misinformation: "Misinformation",
  other: "Other",
};

export function formatCommunityDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function Badge({
  children,
  tone = "muted",
}: {
  children: React.ReactNode;
  tone?: "muted" | "accent" | "warn" | "primary";
}) {
  const tones = {
    muted: "border-border text-muted",
    accent: "border-accent/40 text-accent",
    warn: "border-amber-400/40 text-amber-300",
    primary: "border-primary/40 text-primary",
  } as const;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em] ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function statusTone(status: FeedbackStatus): "muted" | "accent" | "warn" | "primary" {
  if (status === "resolved") return "accent";
  if (status === "declined" || status === "closed") return "warn";
  if (status === "in-progress" || status === "planned") return "primary";
  return "muted";
}

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
      {children}
    </label>
  );
}

export const inputClass =
  "mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-accent focus:outline-none";
