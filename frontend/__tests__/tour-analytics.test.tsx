import { render, screen } from "@testing-library/react";
import { TourFunnel } from "../components/admin/analytics/tours/funnel";
import type { TourFunnelStage } from "../lib/admin/tourAnalytics";
import {
  getTourAnalyticsCompare,
  getTourAnalyticsDetail,
  getTourAnalyticsOverview,
  getTourAnalyticsPerformance,
  getTourResourceEngagement,
} from "../lib/admin/tourAnalytics";
import { adminRequest } from "../lib/admin/client";

jest.mock("../lib/admin/client", () => ({
  adminRequest: jest.fn(),
}));

const mockedAdminRequest = adminRequest as jest.MockedFunction<
  typeof adminRequest
>;

function stage(
  key: TourFunnelStage["key"],
  label: string,
  sessions: number,
  conversionFromPrevious: number | null = null,
  dropOffFromPrevious: number | null = null,
): TourFunnelStage {
  return { key, label, sessions, conversionFromPrevious, dropOffFromPrevious };
}

const FUNNEL_STAGES: TourFunnelStage[] = [
  stage("discovered", "Tour discovered", 100),
  stage("started", "Tour started", 40, 40),
  stage("first_step", "First step viewed", 38, 95, 5),
  stage("progress_25", "25% progress", 30, 78.9, 21.1),
  stage("progress_50", "50% progress", 20, 66.7, 33.3),
  stage("progress_75", "75% progress", 15, 75, 25),
  stage("completed", "Tour completed", 10, 66.7, 33.3),
];

describe("TourFunnel", () => {
  it("renders every stage with session counts and conversions", () => {
    render(<TourFunnel stages={FUNNEL_STAGES} />);

    expect(screen.getByText("Tour discovered")).toBeInTheDocument();
    expect(screen.getByText("Tour completed")).toBeInTheDocument();
    expect(screen.getByText("100")).toBeInTheDocument();
    expect(screen.getByText("40")).toBeInTheDocument();
    expect(screen.getByText("95.0% of prev")).toBeInTheDocument();
    // Overall conversion: 10 completed / 100 discovered.
    expect(
      screen.getByText(/Overall conversion from discovery to completion/),
    ).toBeInTheDocument();
    expect(screen.getByText("10%")).toBeInTheDocument();
  });

  it("shows drop-off percentages for stages that lose sessions", () => {
    render(<TourFunnel stages={FUNNEL_STAGES} />);
    expect(screen.getAllByText(/drop-off/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("−33.3% drop-off").length).toBeGreaterThan(0);
  });

  it("renders an empty state when there are no stages", () => {
    render(<TourFunnel stages={[]} />);
    expect(
      screen.getByText("No funnel data in this range."),
    ).toBeInTheDocument();
  });
});

describe("tour analytics API client", () => {
  beforeEach(() => {
    mockedAdminRequest.mockReset();
    mockedAdminRequest.mockResolvedValue({} as never);
  });

  it("builds overview and timeline queries with range params", async () => {
    await getTourAnalyticsOverview({ range: "30d" });
    expect(mockedAdminRequest).toHaveBeenLastCalledWith(
      "/analytics/tours/overview?range=30d",
    );

    await getTourAnalyticsPerformance({
      range: "7d",
      q: "onboard",
      sort: "completionRate",
      dir: "asc",
      page: 2,
      limit: 10,
    });
    expect(mockedAdminRequest).toHaveBeenLastCalledWith(
      "/analytics/tours/performance?range=7d&q=onboard&sort=completionRate&dir=asc&page=2&limit=10",
    );
  });

  it("encodes project and tour slugs in the detail endpoint", async () => {
    await getTourAnalyticsDetail("my-project", "quick-start", {
      range: "90d",
    });
    expect(mockedAdminRequest).toHaveBeenLastCalledWith(
      "/analytics/projects/my-project/tours/quick-start?range=90d",
    );
  });

  it("joins compare tour refs with commas", async () => {
    await getTourAnalyticsCompare(
      ["alpha/one", "beta/two"],
      { range: "30d" },
    );
    expect(mockedAdminRequest).toHaveBeenLastCalledWith(
      "/analytics/tours/compare?tours=alpha%2Fone%2Cbeta%2Ftwo&range=30d",
    );
  });

  it("requests resource engagement with project filter", async () => {
    await getTourResourceEngagement({
      range: "custom",
      from: "2025-01-01",
      to: "2025-01-31",
      project: "demo",
    });
    expect(mockedAdminRequest).toHaveBeenLastCalledWith(
      "/analytics/tours/resources?range=custom&from=2025-01-01&to=2025-01-31&project=demo",
    );
  });
});
