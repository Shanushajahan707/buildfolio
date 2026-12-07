import type { MonitoringHealthStatus } from "@/types/monitoring";

export const HEALTH_STATUS_META: Record<
  MonitoringHealthStatus,
  { label: string; description: string; badgeClass: string; dotClass: string }
> = {
  operational: {
    label: "Operational",
    description: "Responding normally",
    badgeClass: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
    dotClass: "bg-emerald-400",
  },
  degraded: {
    label: "Degraded",
    description: "Responding with issues",
    badgeClass: "border-amber-400/40 bg-amber-400/10 text-amber-300",
    dotClass: "bg-amber-400",
  },
  down: {
    label: "Down",
    description: "Not responding",
    badgeClass: "border-rose-400/40 bg-rose-400/10 text-rose-300",
    dotClass: "bg-rose-400",
  },
  unknown: {
    label: "Unknown",
    description: "Not enough data yet",
    badgeClass: "border-border bg-background text-muted",
    dotClass: "bg-muted",
  },
  maintenance: {
    label: "Maintenance",
    description: "Scheduled maintenance",
    badgeClass: "border-sky-400/40 bg-sky-400/10 text-sky-300",
    dotClass: "bg-sky-400",
  },
};

export function HealthBadge({
  status,
  className = "",
}: {
  status: MonitoringHealthStatus;
  className?: string;
}) {
  const meta = HEALTH_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass} ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}

export function formatRelativeTime(iso: string | null, now = Date.now()): string {
  if (!iso) return "Never";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "Unknown";
  const diff = Math.max(0, now - then);
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toISOString().slice(0, 10);
}

export function formatResponseTime(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatUptime(
  uptimePercent: number | null,
  measuredDays: number,
  totalDays: number,
): string {
  if (uptimePercent === null) return "—";
  const percent = uptimePercent.toFixed(2);
  return measuredDays < totalDays
    ? `${percent}% (${measuredDays}/${totalDays}d measured)`
    : `${percent}%`;
}

export const RESOURCE_TYPE_LABELS: Record<string, string> = {
  "live-demo": "Live demo",
  "api-health": "API health",
  website: "Website",
  documentation: "Documentation",
  repository: "Repository",
  "external-dependency": "External dependency",
};
