import type { PublicMonitoringDay } from "@/types/monitoring";

/**
 * Server-rendered 30-day uptime bar chart. Each bar is one UTC day;
 * height encodes measured uptime percentage. Days without measurements
 * render as empty slots — missing data is never shown as 100%.
 */
export function UptimeChart({ days }: { days: PublicMonitoringDay[] }) {
  const measured = days.filter((day) => day.uptimePercent !== null);
  if (measured.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-muted">
        Not enough measurement history yet.
      </p>
    );
  }

  const width = 560;
  const height = 72;
  const slot = width / Math.max(days.length, 1);
  const barWidth = Math.max(2, slot - 2);

  const colorFor = (uptime: number | null): string => {
    if (uptime === null) return "fill-border/40";
    if (uptime >= 99.5) return "fill-emerald-400/80";
    if (uptime >= 95) return "fill-amber-400/80";
    return "fill-rose-400/80";
  };

  return (
    <figure>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-16 w-full"
        role="img"
        aria-label={`Daily uptime for the last ${days.length} measured days`}
        preserveAspectRatio="none"
      >
        {days.map((day, index) => {
          const uptime = day.uptimePercent;
          const barHeight =
            uptime === null ? 2 : Math.max(3, (uptime / 100) * (height - 6));
          return (
            <rect
              key={day.date}
              x={index * slot + 1}
              y={height - barHeight}
              width={barWidth}
              height={barHeight}
              rx={1}
              className={colorFor(uptime)}
            >
              <title>
                {`${day.date}: ${
                  uptime === null ? "no data" : `${uptime.toFixed(2)}% uptime`
                }${
                  day.avgResponseTimeMs !== null
                    ? `, avg ${Math.round(day.avgResponseTimeMs)} ms`
                    : ""
                }`}
              </title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="mt-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-muted">
        <span>{days[0]?.date}</span>
        <span>{days[days.length - 1]?.date}</span>
      </figcaption>
    </figure>
  );
}
