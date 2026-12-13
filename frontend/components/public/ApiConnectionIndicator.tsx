"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type ConnectionState = "connecting" | "connected" | "retrying" | "unavailable";

const API_UNAVAILABLE_DELAY_MS = 2 * 60 * 1000;
const HEALTH_RETRY_INTERVAL_MS = 10 * 1000;
const HEALTH_POLL_INTERVAL_MS = 30 * 1000;

const labels: Record<ConnectionState, string> = {
  connecting: "Checking API",
  connected: "API connected",
  retrying: "Reconnecting API",
  unavailable: "API unavailable",
};

const dotClasses: Record<ConnectionState, string> = {
  connecting: "bg-amber-300",
  connected: "bg-accent",
  retrying: "bg-amber-300",
  unavailable: "bg-rose-300",
};

async function fetchHealth(): Promise<boolean> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch("/api-proxy/health", {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeout);
  }
}

export function ApiConnectionIndicator() {
  const [state, setState] = useState<ConnectionState>("connecting");
  const disconnectedSinceRef = useRef<number | null>(null);
  const unavailableTimerRef = useRef<number | null>(null);
  const checkingRef = useRef(false);
  const mountedRef = useRef(false);

  const markDisconnected = useCallback(() => {
    const now = Date.now();
    if (disconnectedSinceRef.current === null) {
      disconnectedSinceRef.current = now;
    }

    const elapsed = now - disconnectedSinceRef.current;
    if (elapsed >= API_UNAVAILABLE_DELAY_MS) {
      if (unavailableTimerRef.current !== null) {
        window.clearTimeout(unavailableTimerRef.current);
        unavailableTimerRef.current = null;
      }
      setState("unavailable");
      return;
    }

    setState("retrying");

    if (unavailableTimerRef.current === null) {
      unavailableTimerRef.current = window.setTimeout(() => {
        unavailableTimerRef.current = null;
        if (
          mountedRef.current &&
          disconnectedSinceRef.current !== null &&
          Date.now() - disconnectedSinceRef.current >= API_UNAVAILABLE_DELAY_MS
        ) {
          setState("unavailable");
        }
      }, API_UNAVAILABLE_DELAY_MS - elapsed);
    }
  }, []);

  const check = useCallback(async () => {
    if (checkingRef.current) {
      return;
    }

    checkingRef.current = true;

    try {
      const healthy = await fetchHealth();
      if (!mountedRef.current) {
        return;
      }

      if (healthy) {
        disconnectedSinceRef.current = null;
        if (unavailableTimerRef.current !== null) {
          window.clearTimeout(unavailableTimerRef.current);
          unavailableTimerRef.current = null;
        }
        setState("connected");
        return;
      }

      markDisconnected();
    } finally {
      checkingRef.current = false;
    }
  }, [markDisconnected]);

  useEffect(() => {
    mountedRef.current = true;

    void check();

    const handleOnline = () => void check();
    const handleOffline = () => markDisconnected();

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      mountedRef.current = false;
      if (unavailableTimerRef.current !== null) {
        window.clearTimeout(unavailableTimerRef.current);
        unavailableTimerRef.current = null;
      }
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [check, markDisconnected]);

  // Poll continuously: fast retries while disconnected, a slower heartbeat
  // while connected so a backend outage is detected even without an
  // `offline` event (server down ≠ browser offline).
  useEffect(() => {
    const interval = window.setInterval(
      () => void check(),
      state === "connected" ? HEALTH_POLL_INTERVAL_MS : HEALTH_RETRY_INTERVAL_MS,
    );
    return () => window.clearInterval(interval);
  }, [check, state]);

  return (
    <div className="flex items-center gap-3" role="status" aria-live="polite">
      <span className={`h-2 w-2 rounded-full ${dotClasses[state]}`} />
      <span>{labels[state]}</span>
      {state === "unavailable" ? (
        <>
          <span className="text-rose-300">Still unable to reach the API.</span>
          <button
            type="button"
            className="rounded-full border border-border px-3 py-1 text-xs text-foreground transition-colors hover:border-accent hover:text-accent"
            onClick={() => {
              setState("retrying");
              void check();
            }}
          >
            Retry
          </button>
        </>
      ) : null}
    </div>
  );
}
