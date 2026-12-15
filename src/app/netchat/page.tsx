"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, MessagesSquare, Moon, Sun, Download } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { NetChatInstallModal, useIsDesktopApp } from "@/components/chat/NetChatInstallModal";
import {
  NetChatWorkspace,
  type NetChatAppearance,
  type NetChatThemeMode,
} from "@/components/chat/NetChatWorkspace";

const APPEARANCE_STORAGE_KEY = "netchat_appearance_v1";

export default function NetChatStandalonePage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [themeMode, setThemeMode] = useState<NetChatThemeMode>("light");
  const [installOpen, setInstallOpen] = useState(false);
  const isDesktopApp = useIsDesktopApp();

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<NetChatAppearance>;
        if (parsed.theme === "dark" || parsed.theme === "light") {
          setThemeMode(parsed.theme);
        }
      }
    } catch {
      // Ignore
    }

    const onAppearance = (e: Event) => {
      const detail = (e as CustomEvent<NetChatAppearance>).detail;
      if (detail?.theme) setThemeMode(detail.theme);
    };
    window.addEventListener("netchat-appearance", onAppearance);
    return () => window.removeEventListener("netchat-appearance", onAppearance);
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/employee-login");
    } else if (!loading && user?.role === "student") {
      router.replace("/student");
    }
  }, [loading, user, router]);

  const toggleThemeQuick = () => {
    const nextTheme: NetChatThemeMode = themeMode === "dark" ? "light" : "dark";
    setThemeMode(nextTheme);
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
        const existing = raw ? (JSON.parse(raw) as Partial<NetChatAppearance>) : {};
        const updated: NetChatAppearance = {
          theme: nextTheme,
          wallpaper: existing.wallpaper || "dots",
          layout: existing.layout || "bubbles",
        };
        window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent("netchat-appearance", { detail: updated }));
      } catch {
        // Ignore
      }
    }
  };

  const isDark = themeMode === "dark";

  if (loading || !user || user.role === "student") {
    return (
      <div
        className={`flex h-screen w-screen items-center justify-center ${
          isDark ? "bg-[#09090B] text-white" : "bg-[#F7F7F8] text-[#101010]"
        }`}
      >
        <div className="flex flex-col items-center gap-3">
          <div className="rounded-xl bg-white px-3.5 py-2 shadow-sm">
            <img src="/images/logo.png" alt="Netcoder Technology" className="h-7 w-auto object-contain" />
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold opacity-75">
            <MessagesSquare className="h-4 w-4 text-[#FF5830] animate-pulse" />
            <span>Connecting to NetChat workspace...</span>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = user.role === "admin" || user.role === "super_admin";
  const roleLabel =
    user.role === "super_admin"
      ? "Super Admin"
      : user.role === "admin"
        ? "Admin"
        : user.role === "instructor"
          ? "Faculty"
          : "Employee";

  return (
    <div
      className={`flex h-screen w-screen flex-col overflow-hidden transition-colors ${
        isDark ? "bg-[#050507] text-white" : "bg-[#F1F2F4] text-[#101010]"
      }`}
    >
      {/* Dedicated Standalone NetChat Top Bar */}
      <header
        className={`z-20 shrink-0 border-b transition-colors ${
          isDark ? "border-white/10 bg-[#0E0F12] text-white" : "border-[#E5E7EB] bg-white text-[#101010]"
        }`}
      >
        <div className="flex h-13 items-center justify-between gap-3 px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className={`rounded-lg px-2 py-1 ${isDark ? "bg-white shadow-xs" : "bg-transparent"}`}>
              <img
                src="/images/logo.png"
                alt="Netcoder Technology"
                className="h-6 w-auto object-contain sm:h-7"
              />
            </div>
            <span className={`hidden h-5 w-px sm:block ${isDark ? "bg-white/15" : "bg-[#E5E7EB]"}`} />
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF5830] text-white shadow-xs">
                <MessagesSquare className="h-3.5 w-3.5" />
              </span>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-extrabold tracking-tight">NetChat</h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                    isDark
                      ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </span>
              </div>
            </div>
          </div>

          {/* Theme & User Controls (Pure NetChat Header — no Admin/Office links) */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {!isDesktopApp && (
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                title="Install NetChat Desktop App"
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
                  isDark
                    ? "border-white/15 bg-white/10 text-white hover:bg-white/20"
                    : "border-[#FFE1D7] bg-[#FFF0EC] text-[#FF5830] hover:bg-[#FF5830] hover:text-white"
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Install App</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleThemeQuick}
              title={isDark ? "Switch to Light White UI" : "Switch to Black & White Dark UI"}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
                isDark
                  ? "border-white/15 bg-white/10 text-amber-300 hover:bg-white/20"
                  : "border-[#E5E7EB] bg-white text-[#101010] hover:border-[#101010]"
              }`}
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">{isDark ? "Light" : "Dark"}</span>
            </button>

            <div className={`hidden h-5 w-px sm:block ${isDark ? "bg-white/15" : "bg-[#E5E7EB]"}`} />

            <div
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 ${
                isDark ? "border-white/15 bg-white/5" : "border-[#E5E7EB] bg-[#FAFAFA]"
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold ${
                  isDark ? "bg-white text-[#101010]" : "bg-[#101010] text-white"
                }`}
              >
                {user.name
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </span>
              <div className="hidden text-left leading-tight sm:block">
                <p className="max-w-[130px] truncate text-[11px] font-bold">{user.name}</p>
                <p className="text-[9px] font-semibold uppercase tracking-wider text-[#FF5830]">{roleLabel}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await logout();
                router.replace(isAdmin ? "/admin" : "/employee-login");
              }}
              title="Sign Out"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                isDark
                  ? "border-white/15 bg-white/5 text-neutral-300 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-400"
                  : "border-[#E5E7EB] bg-white text-[#52545A] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              }`}
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Viewport NetChat Workspace */}
      <main className="min-h-0 flex-1 sm:p-2.5 lg:p-3">
        <NetChatWorkspace heightClass="h-full" standalone />
      </main>
      <NetChatInstallModal open={installOpen} onClose={() => setInstallOpen(false)} />
    </div>
  );
}
