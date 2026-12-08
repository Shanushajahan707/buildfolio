import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  clearTourProgress,
  createInitialProgress,
  readTourProgress,
  writeTourProgress,
} from "@/lib/tours/progress";
import { TourPlayer } from "@/components/tours/TourPlayer";
import { TourCard, FeaturedTourCard } from "@/components/tours/TourCards";
import type { PublicTourDetail, PublicTourStep } from "@/types/tour";
import type { PublicTourSummary } from "@/types/tour";

const PROJECT = "demo-project";
const TOUR = "quickstart";

function makeStep(overrides: Partial<PublicTourStep> = {}): PublicTourStep {
  return {
    id: "step-1",
    title: "Step one",
    description: null,
    estimatedDurationMinutes: 2,
    order: 0,
    content: [{ id: "b1", type: "text", text: "Hello world" }],
    target: { type: "custom-content" },
    completionMode: "manual",
    optional: false,
    available: true,
    unavailableReason: null,
    preview: null,
    ...overrides,
  };
}

function makeTour(steps: PublicTourStep[]): PublicTourDetail {
  return {
    projectSlug: PROJECT,
    projectTitle: "Demo Project",
    slug: TOUR,
    title: "Quickstart",
    subtitle: null,
    description: null,
    coverImage: null,
    estimatedDurationMinutes: 10,
    difficulty: "beginner",
    audience: "general",
    audienceLabel: null,
    visibility: "public",
    stepCount: steps.length,
    steps,
  };
}

const summary: PublicTourSummary = {
  slug: TOUR,
  title: "Quickstart",
  subtitle: "A short tour",
  description: "Learn the basics",
  coverImage: null,
  estimatedDurationMinutes: 10,
  difficulty: "beginner",
  audience: "developer",
  audienceLabel: null,
  stepCount: 3,
  featured: false,
};

describe("tour progress storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips progress per project and tour", () => {
    const progress = {
      ...createInitialProgress(),
      currentStepId: "step-2",
      completedStepIds: ["step-1"],
    };
    writeTourProgress(PROJECT, TOUR, progress);
    const steps = [{ id: "step-1" }, { id: "step-2" }];
    const read = readTourProgress(PROJECT, TOUR, steps);
    expect(read?.currentStepId).toBe("step-2");
    expect(read?.completedStepIds).toEqual(["step-1"]);
    // Different tour slug is isolated.
    expect(readTourProgress(PROJECT, "other", steps)).toBeNull();
    expect(readTourProgress("other", TOUR, steps)).toBeNull();
  });

  it("recovers from invalid JSON safely", () => {
    window.localStorage.setItem(
      `pu-tour-progress:${PROJECT}:${TOUR}`,
      "{not json",
    );
    expect(readTourProgress(PROJECT, TOUR, [{ id: "a" }])).toBeNull();
  });

  it("discards removed step ids and invalid current step", () => {
    writeTourProgress(PROJECT, TOUR, {
      ...createInitialProgress(),
      currentStepId: "deleted-step",
      completedStepIds: ["gone", "kept"],
      skippedStepIds: ["gone-too"],
    });
    const read = readTourProgress(PROJECT, TOUR, [{ id: "kept" }]);
    expect(read?.currentStepId).toBeNull();
    expect(read?.completedStepIds).toEqual(["kept"]);
    expect(read?.skippedStepIds).toEqual([]);
  });

  it("clear removes only the selected tour progress", () => {
    writeTourProgress(PROJECT, TOUR, createInitialProgress());
    writeTourProgress(PROJECT, "other", createInitialProgress());
    clearTourProgress(PROJECT, TOUR);
    expect(readTourProgress(PROJECT, TOUR, [])).toBeNull();
    expect(readTourProgress(PROJECT, "other", [])).not.toBeNull();
  });
});

describe("TourCards", () => {
  it("renders summary metadata and links to the tour", () => {
    render(<TourCard projectSlug={PROJECT} tour={summary} />);
    const link = screen.getByRole("link", { name: /Quickstart/ });
    expect(link).toHaveAttribute(
      "href",
      `/projects/${PROJECT}/tours/${TOUR}`,
    );
    expect(screen.getByText(/Beginner/)).toBeInTheDocument();
    expect(screen.getByText(/3 steps/)).toBeInTheDocument();
    expect(screen.getByText("Start tour")).toBeInTheDocument();
  });

  it("renders featured tour card", () => {
    render(<FeaturedTourCard projectSlug={PROJECT} tour={summary} />);
    expect(screen.getByText("Featured guided tour")).toBeInTheDocument();
  });
});

describe("TourPlayer", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders the first step and navigates next/previous", async () => {
    const tour = makeTour([
      makeStep({ id: "s1", title: "First", order: 0 }),
      makeStep({
        id: "s2",
        title: "Second",
        order: 1,
        content: [{ id: "b2", type: "text", text: "Second body" }],
      }),
    ]);
    render(<TourPlayer projectSlug={PROJECT} tour={tour} />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "First" })).toBeInTheDocument(),
    );
    expect(screen.getByText("Hello world")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Second" })).toBeInTheDocument(),
    );
    expect(screen.getByText("Second body")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Previous/ }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "First" })).toBeInTheDocument(),
    );
  });

  it("jumps to a step via navigation", async () => {
    const tour = makeTour([
      makeStep({ id: "s1", title: "One", order: 0 }),
      makeStep({ id: "s2", title: "Two", order: 1 }),
      makeStep({ id: "s3", title: "Three", order: 2 }),
    ]);
    render(<TourPlayer projectSlug={PROJECT} tour={tour} />);
    await waitFor(() => screen.getByRole("heading", { name: "One" }));
    fireEvent.click(screen.getByRole("button", { name: /Three/ }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Three" })).toBeInTheDocument(),
    );
  });

  it("marks steps complete and shows progress", async () => {
    const tour = makeTour([
      makeStep({ id: "s1", title: "Only step", order: 0 }),
    ]);
    render(<TourPlayer projectSlug={PROJECT} tour={tour} />);
    await waitFor(() => screen.getByRole("heading", { name: "Only step" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Mark complete" }),
    );
    await waitFor(() =>
      expect(screen.getByText(/Tour complete/)).toBeInTheDocument(),
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });

  it("skips optional steps", async () => {
    const tour = makeTour([
      makeStep({ id: "s1", title: "Required", order: 0 }),
      makeStep({
        id: "s2",
        title: "Optional bit",
        order: 1,
        optional: true,
      }),
      makeStep({ id: "s3", title: "Final", order: 2 }),
    ]);
    render(<TourPlayer projectSlug={PROJECT} tour={tour} />);
    await waitFor(() => screen.getByRole("heading", { name: "Required" }));
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Optional bit" }),
      ).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Skip step" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Final" })).toBeInTheDocument(),
    );
  });

  it("resumes progress after remount", async () => {
    const tour = makeTour([
      makeStep({ id: "s1", title: "One", order: 0 }),
      makeStep({ id: "s2", title: "Two", order: 1 }),
    ]);
    const first = render(
      <TourPlayer projectSlug={PROJECT} tour={tour} />,
    );
    await waitFor(() => screen.getByRole("heading", { name: "One" }));
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Two" })).toBeInTheDocument(),
    );
    first.unmount();

    render(<TourPlayer projectSlug={PROJECT} tour={tour} />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Two" })).toBeInTheDocument(),
    );
  });

  it("shows unavailable steps gracefully", async () => {
    const tour = makeTour([
      makeStep({
        id: "s1",
        title: "Broken ref",
        order: 0,
        available: false,
        unavailableReason: "Referenced page was deleted.",
        content: [],
      }),
    ]);
    render(<TourPlayer projectSlug={PROJECT} tour={tour} />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Broken ref" })).toBeInTheDocument(),
    );
    expect(screen.getByText(/currently unavailable/)).toBeInTheDocument();
  });

  it("resets progress after confirmation", async () => {
    const tour = makeTour([
      makeStep({ id: "s1", title: "One", order: 0 }),
      makeStep({ id: "s2", title: "Two", order: 1 }),
    ]);
    render(<TourPlayer projectSlug={PROJECT} tour={tour} />);
    await waitFor(() => screen.getByRole("heading", { name: "One" }));
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Two" })).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Reset progress" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm reset" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "One" })).toBeInTheDocument(),
    );
  });
});
