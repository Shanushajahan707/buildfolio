"use client";

import { useCallback, useEffect, useState } from "react";

type ConnectionState = "connecting" | "connected" | "unavailable" | "retrying";

const labels: Record<ConnectionState, string> = {
  connecting: "Checking API",
  connected: "API connected",
  unavailable: "API unavailable",
  retrying: "Retrying API",
};

const dotClasses: Record<ConnectionState, string> = {
  connecting: "bg-amber-300",
  connected: "bg-accent",
  unavailable: "bg-rose-300",
  retrying: "bg-amber-300",
};

async function fetchHealth(): Promise<boolean> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 4000);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  try {
    const response = await fetch(`${apiUrl}/api/health`, {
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

  const check = useCallback(async (showRetrying = false) => {
    if (showRetrying) {
      setState("retrying");
    }

    const healthy = await fetchHealth();
    setState(healthy ? "connected" : "unavailable");
  }, []);

  useEffect(() => {
    let active = true;

    const run = async () => {
      const healthy = await fetchHealth();
      if (active) {
        setState(healthy ? "connected" : "unavailable");
      }
    };

    void run();

    const handleOnline = () => void run();
    const handleOffline = () => setState("unavailable");

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      active = false;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <div className="flex items-center gap-3" role="status" aria-live="polite">
      <span className={`h-2 w-2 rounded-full ${dotClasses[state]}`} />
      <span>{labels[state]}</span>
      {state === "unavailable" ? (
        <button
          type="button"
          className="rounded-full border border-border px-3 py-1 text-xs text-foreground transition-colors hover:border-accent hover:text-accent"
          onClick={() => void check(true)}
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}
