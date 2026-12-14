"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getStoredToken, setStoredToken } from "./api";
import type { User, UserRole } from "@/types/lms";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, allowedRoles?: UserRole[]) => Promise<User>;
  loginWithFirebase: (
    idToken: string,
    allowedRoles?: UserRole[],
    expectedEmail?: string,
    portal?: "employee" | "admin"
  ) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const PORTAL_ROLES: UserRole[] = ["super_admin", "admin", "employee", "instructor", "student"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await apiFetch<{ user: User }>("/auth/me");
      if (!PORTAL_ROLES.includes(res.user.role)) {
        setStoredToken(null);
        setUser(null);
      } else {
        setUser(res.user);
      }
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (
      email: string,
      password: string,
      allowedRoles: UserRole[] = ["super_admin", "admin"]
    ): Promise<User> => {
      const res = await apiFetch<{ token: string; user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, device_name: "netcoder-web" }),
      });

      if (!allowedRoles.includes(res.user.role)) {
        throw new Error(
          allowedRoles.includes("employee") || allowedRoles.includes("instructor")
            ? "Only Faculty, Employee, Admin, or Super Admin accounts can sign in here."
            : "Only Super Admin and Admin accounts can access the Admin Dashboard. Faculty & Employees please use /employee-login."
        );
      }

      setStoredToken(res.token);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const loginWithFirebase = useCallback(
    async (
      idToken: string,
      allowedRoles: UserRole[] = ["employee", "instructor"],
      expectedEmail?: string,
      portal: "employee" | "admin" = "employee"
    ): Promise<User> => {
      const res = await apiFetch<{ token: string; user: User }>("/auth/firebase-login", {
        method: "POST",
        body: JSON.stringify({
          id_token: idToken,
          expected_email: expectedEmail || undefined,
          portal,
          device_name: "netcoder-firebase",
        }),
      });

      if (!allowedRoles.includes(res.user.role)) {
        throw new Error("Your authorized email does not have access to this portal.");
      }

      setStoredToken(res.token);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Clear local state regardless
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  }, []);

  const hasPermission = useCallback(
    (perm: string) => {
      if (!user) return false;
      if (user.role === "super_admin") return true;
      return Boolean(user.permissions?.includes(perm));
    },
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, loginWithFirebase, logout, refreshUser, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
