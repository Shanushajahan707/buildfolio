"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearModuleState,
  readModuleState,
  writeModuleState,
} from "./state";

/**
 * Client-side persisted state for a single playground module.
 *
 * - Hydrates from versioned localStorage after mount (SSR-safe).
 * - Persists on change; payloads are size-capped and validated on read.
 * - `reset()` clears the stored value and restores `initial()`.
 * - State is namespaced per project/playground/module so resetting one
 *   module never affects another playground.
 */
export function useModuleState<T>(
  projectSlug: string,
  playgroundSlug: string,
  moduleId: string,
  initial: () => T,
  isValid: (value: unknown) => value is T,
): [T, (next: T | ((prev: T) => T)) => void, () => void] {
  const [state, setState] = useState<T>(initial);
  const hydratedRef = useRef(false);

  useEffect(() => {
    // Deferred: localStorage is client-only and setState must not run
    // synchronously inside the effect body.
    const id = window.setTimeout(() => {
      const stored = readModuleState(
        projectSlug,
        playgroundSlug,
        moduleId,
        isValid,
      );
      if (stored !== null) {
        setState(stored);
      }
      hydratedRef.current = true;
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectSlug, playgroundSlug, moduleId]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    writeModuleState(projectSlug, playgroundSlug, moduleId, state);
  }, [state, projectSlug, playgroundSlug, moduleId]);

  const reset = useCallback(() => {
    clearModuleState(projectSlug, playgroundSlug, moduleId);
    setState(initial());
  }, [projectSlug, playgroundSlug, moduleId, initial]);

  return [state, setState, reset];
}
