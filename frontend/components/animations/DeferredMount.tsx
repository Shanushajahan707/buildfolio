"use client";

import { useEffect, useState, type ReactNode } from "react";

type NavigatorWithConnection = Navigator & {
  connection?: { saveData?: boolean; effectiveType?: string };
};

/**
 * True when decorative heavy effects (WebGL scenes, smooth-scroll engines)
 * should be skipped entirely: reduced-motion users, data-saver mode, and
 * slow networks get the static CSS fallback instead of the JS payload.
 */
export function shouldSkipHeavyEffects(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return true;
  }
  const connection = (navigator as NavigatorWithConnection).connection;
  if (connection?.saveData) {
    return true;
  }
  const effectiveType = connection?.effectiveType;
  return effectiveType === "slow-2g" || effectiveType === "2g";
}

/**
 * Defers mounting expensive client-only subtrees until the browser is idle
 * after `load`, keeping them out of the critical rendering path. Falls back
 * to a plain timeout where `requestIdleCallback` is unavailable.
 */
export function DeferredMount({
  children,
  skip = false,
}: {
  children: ReactNode;
  skip?: boolean;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (skip) {
      return;
    }
    let cancelled = false;
    let idleId: number | undefined;
    let timeoutId: number | undefined;

    const mount = () => {
      if (!cancelled) {
        setReady(true);
      }
    };
    const begin = () => {
      const w = window as Window & {
        requestIdleCallback?: (
          cb: () => void,
          opts?: { timeout: number },
        ) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof w.requestIdleCallback === "function") {
        idleId = w.requestIdleCallback(mount, { timeout: 5000 });
      } else {
        timeoutId = window.setTimeout(mount, 2000);
      }
    };
    if (document.readyState === "complete") {
      begin();
    } else {
      window.addEventListener("load", begin, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", begin);
      if (idleId !== undefined) {
        const w = window as Window & {
          cancelIdleCallback?: (id: number) => void;
        };
        w.cancelIdleCallback?.(idleId);
      }
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [skip]);

  if (skip) {
    return null;
  }
  return ready ? <>{children}</> : null;
}
