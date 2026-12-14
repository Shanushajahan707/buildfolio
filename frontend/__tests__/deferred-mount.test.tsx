import { act, render, screen } from "@testing-library/react";
import {
  DeferredMount,
  shouldSkipHeavyEffects,
} from "@/components/animations/DeferredMount";

describe("DeferredMount", () => {
  const originalIdle = window.requestIdleCallback;

  afterEach(() => {
    window.requestIdleCallback = originalIdle;
    jest.restoreAllMocks();
  });

  it("renders nothing until the idle callback fires", () => {
    let idleCallback: (() => void) | null = null;
    window.requestIdleCallback = ((cb: () => void) => {
      idleCallback = cb;
      return 1;
    }) as typeof window.requestIdleCallback;

    render(
      <DeferredMount>
        <div>heavy content</div>
      </DeferredMount>,
    );

    expect(screen.queryByText("heavy content")).not.toBeInTheDocument();

    act(() => {
      idleCallback?.();
    });
    expect(screen.getByText("heavy content")).toBeInTheDocument();
  });

  it("waits for window load before scheduling idle work", () => {
    const idle = jest.fn();
    window.requestIdleCallback = idle as unknown as typeof window.requestIdleCallback;
    Object.defineProperty(document, "readyState", {
      configurable: true,
      value: "loading",
    });

    render(
      <DeferredMount>
        <div>heavy content</div>
      </DeferredMount>,
    );

    expect(idle).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(new Event("load"));
    });
    expect(idle).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, "readyState", {
      configurable: true,
      value: "complete",
    });
  });

  it("renders nothing when skip is true", () => {
    window.requestIdleCallback = ((cb: () => void) => {
      cb();
      return 1;
    }) as typeof window.requestIdleCallback;

    render(
      <DeferredMount skip>
        <div>heavy content</div>
      </DeferredMount>,
    );

    expect(screen.queryByText("heavy content")).not.toBeInTheDocument();
  });
});

describe("shouldSkipHeavyEffects", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns false under default conditions", () => {
    expect(shouldSkipHeavyEffects()).toBe(false);
  });

  it("returns true for reduced-motion users", () => {
    jest.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query.includes("reduce"),
          media: query,
          onchange: null,
          addListener: () => undefined,
          removeListener: () => undefined,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          dispatchEvent: () => false,
        }) as MediaQueryList,
    );
    expect(shouldSkipHeavyEffects()).toBe(true);
  });
});
