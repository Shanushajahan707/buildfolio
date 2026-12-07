import { render, screen } from "@testing-library/react";
import StatusIndexPage from "@/app/(public)/status/page";
import { ProjectStatus } from "@/app/(public)/projects/[slug]/status/page";
import {
  formatRelativeTime,
  formatResponseTime,
  formatUptime,
  HealthBadge,
  HEALTH_STATUS_META,
} from "@/components/status/health";
import { UptimeChart } from "@/components/status/UptimeChart";
import type {
  PublicMonitoringDay,
  PublicProjectStatus,
  PublicStatusOverview,
} from "@/types/monitoring";

jest.mock("../lib/status-api", () => ({
  getProjectStatus: jest.fn(),
  getStatusOverview: jest.fn(),
}));

jest.mock("next/server", () => ({
  connection: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getProjectStatus, getStatusOverview } = jest.requireMock(
  "../lib/status-api",
) as {
  getProjectStatus: jest.Mock;
  getStatusOverview: jest.Mock;
};

const availability = {
  uptimePercent: 99.5,
  measuredDays: 30,
  totalDays: 30,
};

function makeStatus(overrides?: Partial<PublicProjectStatus>): PublicProjectStatus {
  return {
    projectSlug: "demo",
    projectTitle: "Demo Project",
    overallStatus: "operational",
    monitored: true,
    generatedAt: new Date().toISOString(),
    resources: [
      {
        id: "res-1",
        name: "Live demo",
        type: "live-demo",
        group: null,
        status: "operational",
        lastCheckedAt: new Date().toISOString(),
        lastResponseTimeMs: 120,
        availability: { day: availability, week: availability, month: availability },
        history: [
          {
            date: "2025-01-01",
            uptimePercent: 100,
            avgResponseTimeMs: 100,
            maxResponseTimeMs: 200,
            checks: 288,
          },
        ],
      },
    ],
    incidents: [
      {
        id: "inc-1",
        title: "API latency",
        publicDescription: "Elevated response times.",
        status: "resolved",
        severity: "minor",
        startedAt: new Date().toISOString(),
        resolvedAt: new Date().toISOString(),
      },
    ],
    ...overrides,
  };
}

describe("health formatting helpers", () => {
  it("formats uptime with measurement window", () => {
    expect(formatUptime(99.95, 30, 30)).toBe("99.95%");
    expect(formatUptime(99.9, 3, 7)).toContain("3/7d measured");
    expect(formatUptime(null, 0, 7)).toBe("—");
  });

  it("formats response times", () => {
    expect(formatResponseTime(120)).toBe("120 ms");
    expect(formatResponseTime(1500)).toBe("1.50 s");
    expect(formatResponseTime(null)).toBe("—");
  });

  it("formats relative time", () => {
    const now = Date.now();
    expect(formatRelativeTime(new Date(now - 30_000).toISOString(), now)).toBe(
      "just now",
    );
    expect(formatRelativeTime(new Date(now - 5 * 60_000).toISOString(), now)).toBe(
      "5m ago",
    );
    expect(formatRelativeTime(null)).toBe("Never");
    expect(formatRelativeTime("not-a-date")).toBe("Unknown");
  });
});

describe("HealthBadge", () => {
  it("renders a text label for every status (not color-only)", () => {
    for (const status of [
      "operational",
      "degraded",
      "down",
      "unknown",
      "maintenance",
    ] as const) {
      const { unmount } = render(<HealthBadge status={status} />);
      expect(screen.getByText(HEALTH_STATUS_META[status].label)).toBeTruthy();
      unmount();
    }
  });
});

describe("UptimeChart", () => {
  const days: PublicMonitoringDay[] = [
    {
      date: "2025-01-01",
      uptimePercent: 100,
      avgResponseTimeMs: 90,
      maxResponseTimeMs: 150,
      checks: 288,
    },
    {
      date: "2025-01-02",
      uptimePercent: null,
      avgResponseTimeMs: null,
      maxResponseTimeMs: null,
      checks: 0,
    },
  ];

  it("renders measured days and omits unmeasured ones from stats", () => {
    const { container } = render(<UptimeChart days={days} />);
    const rects = container.querySelectorAll("rect");
    expect(rects.length).toBe(2);
    expect(container.querySelector("title")?.textContent).toContain(
      "100.00% uptime",
    );
  });

  it("shows an empty state when nothing was measured", () => {
    render(
      <UptimeChart
        days={[{ ...days[1], date: "2025-01-03" }]}
      />,
    );
    expect(screen.getByText(/Not enough measurement history/)).toBeTruthy();
  });
});

describe("public project status page", () => {
  const params = Promise.resolve({ slug: "demo" });

  it("renders resource health, uptime and incidents", async () => {
    getProjectStatus.mockResolvedValue(makeStatus());
    render(await ProjectStatus({ params }));
    expect(screen.getAllByText("Demo Project").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Live demo").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Operational").length).toBeGreaterThan(0);
    expect(screen.getByText("API latency")).toBeTruthy();
    // Privacy: raw URLs must never appear on the public page.
    expect(screen.queryByText(/https?:\/\//)).toBeNull();
  });

  it("shows an empty state for unmonitored projects", async () => {
    getProjectStatus.mockResolvedValue(
      makeStatus({ monitored: false, resources: [], incidents: [] }),
    );
    render(await ProjectStatus({ params }));
    expect(screen.getByText("No public status yet")).toBeTruthy();
  });

  it("throws notFound for unknown projects", async () => {
    getProjectStatus.mockResolvedValue(null);
    await expect(ProjectStatus({ params })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("public status index page", () => {
  it("lists monitored projects", async () => {
    const overview: PublicStatusOverview = {
      generatedAt: new Date().toISOString(),
      projects: [
        {
          slug: "demo",
          title: "Demo Project",
          overallStatus: "degraded",
          lastCheckedAt: new Date().toISOString(),
        },
      ],
    };
    getStatusOverview.mockResolvedValue(overview);
    render(await StatusIndexPage());
    expect(screen.getByText("System status")).toBeTruthy();
    expect(screen.getByText("Demo Project")).toBeTruthy();
    expect(screen.getByText("Degraded")).toBeTruthy();
  });

  it("shows empty state when nothing is monitored", async () => {
    getStatusOverview.mockResolvedValue({
      generatedAt: new Date().toISOString(),
      projects: [],
    });
    render(await StatusIndexPage());
    expect(screen.getByText("No monitored services yet")).toBeTruthy();
  });
});
