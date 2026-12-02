"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { AdminProfile } from "@/types/admin";
import { ApiError, getMe, login as apiLogin, logout as apiLogout, refreshSession } from "@/lib/admin/client";

type SessionStatus = "loading" | "authenticated" | "unauthenticated";

interface AdminSession {
  status: SessionStatus;
  admin: AdminProfile | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AdminSessionContext = createContext<AdminSession | null>(null);

export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>("loading");
  const [admin, setAdmin] = useState<AdminProfile | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function restore() {
      try {
        const profile = await getMe();
        if (!cancelled) {
          setAdmin(profile);
          setStatus("authenticated");
        }
        return;
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) {
          if (!cancelled) setStatus("unauthenticated");
          return;
        }
      }
      try {
        const profile = await refreshSession();
        if (!cancelled) {
          setAdmin(profile);
          setStatus("authenticated");
        }
      } catch {
        if (!cancelled) setStatus("unauthenticated");
      }
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const profile = await apiLogin(email, password);
    setAdmin(profile);
    setStatus("authenticated");
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      setAdmin(null);
      setStatus("unauthenticated");
    }
  }, []);

  const value = useMemo<AdminSession>(
    () => ({ status, admin, login, logout }),
    [status, admin, login, logout],
  );

  return <AdminSessionContext.Provider value={value}>{children}</AdminSessionContext.Provider>;
}

export function useAdminSession(): AdminSession {
  const context = useContext(AdminSessionContext);
  if (!context) {
    throw new Error("useAdminSession must be used within AdminSessionProvider");
  }
  return context;
}
