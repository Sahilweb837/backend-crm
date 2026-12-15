"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Laptop,
  Monitor,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

const WIN_INSTALLER_URL =
  process.env.NEXT_PUBLIC_NETCHAT_WIN_URL ||
  "https://phplaravel-1264585-6836193.cloudwaysapps.com/downloads/NetChat-Setup-1.0.0-x64.zip";

const WIN_PORTABLE_URL =
  process.env.NEXT_PUBLIC_NETCHAT_WIN_PORTABLE_URL ||
  "https://phplaravel-1264585-6836193.cloudwaysapps.com/downloads/NetChat-Setup-1.0.0-x64.zip";

const MAC_DMG_URL =
  process.env.NEXT_PUBLIC_NETCHAT_MAC_URL ||
  "https://phplaravel-1264585-6836193.cloudwaysapps.com/downloads/NetChat-1.0.0-universal.dmg";

export function useIsDesktopApp(): boolean {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const w = window as Window & { netchatDesktop?: { isDesktop?: boolean } };
      if (w.netchatDesktop?.isDesktop) {
        setIsDesktop(true);
      }
    }
  }, []);

  return isDesktop;
}

export function NetChatInstallModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [os, setOs] = useState<"windows" | "mac">("windows");

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      const ua = navigator.userAgent.toLowerCase();
      if (ua.includes("mac")) {
        setOs("mac");
      } else {
        setOs("windows");
      }
    }
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white text-[#101010] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#E5E7EB] bg-[#FAFAFA] px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101010] p-1.5 shadow-sm">
              <img
                src="/images/logo.png"
                alt="NetChat"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold tracking-tight text-[#101010]">
                  Install NetChat Desktop
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0EC] px-2 py-0.5 text-[10px] font-bold text-[#FF5830]">
                  <Sparkles className="h-3 w-3" /> v1.0.0
                </span>
              </div>
              <p className="text-xs text-[#6B7280]">
                Native Windows &amp; macOS app with system tray, instant alerts &amp; auto-reconnect
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install popup"
            className="rounded-lg p-1.5 text-[#6B7280] transition hover:bg-[#E5E7EB]/60 hover:text-[#101010]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-1">
            <button
              type="button"
              onClick={() => setOs("windows")}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                os === "windows"
                  ? "bg-white text-[#101010] shadow-xs"
                  : "text-[#6B7280] hover:text-[#101010]"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              Windows (10 / 11)
            </button>
            <button
              type="button"
              onClick={() => setOs("mac")}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                os === "mac"
                  ? "bg-white text-[#101010] shadow-xs"
                  : "text-[#6B7280] hover:text-[#101010]"
              }`}
            >
              <Laptop className="h-3.5 w-3.5" />
              macOS (Apple &amp; Intel)
            </button>
          </div>

          {os === "windows" ? (
            <div className="space-y-3">
              <a
                href={WIN_INSTALLER_URL}
                download
                className="flex w-full items-center justify-between rounded-xl bg-[#101010] px-4 py-3.5 text-white transition hover:bg-[#FF5830]"
              >
                <div className="flex items-center gap-3">
                  <Download className="h-5 w-5 shrink-0" />
                  <div className="text-left">
                    <p className="text-sm font-bold">Download NetChat for Windows (.zip)</p>
                    <p className="text-[11px] text-white/75">
                      Ready-to-run desktop app · Extract &amp; open NetChat.exe
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-white/15 px-2 py-1 text-[10px] font-bold uppercase">
                  64-bit
                </span>
              </a>
            </div>
          ) : (
            <div className="space-y-3">
              <a
                href={MAC_DMG_URL}
                download
                className="flex w-full items-center justify-between rounded-xl bg-[#101010] px-4 py-3.5 text-white transition hover:bg-[#FF5830]"
              >
                <div className="flex items-center gap-3">
                  <Download className="h-5 w-5 shrink-0" />
                  <div className="text-left">
                    <p className="text-sm font-bold">Download NetChat for macOS (.dmg)</p>
                    <p className="text-[11px] text-white/75">
                      Universal · Apple Silicon (M1–M4) &amp; Intel
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-white/15 px-2 py-1 text-[10px] font-bold uppercase">
                  DMG
                </span>
              </a>
            </div>
          )}

          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-[#101010]">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Quick Install Steps
            </p>
            <ul className="space-y-1.5 text-xs text-[#4B5563]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>
                  {os === "windows"
                    ? "Extract NetChat-Setup-1.0.0-x64.zip and double-click NetChat.exe (click More info → Run anyway if SmartScreen appears)."
                    : "Open NetChat-1.0.0-universal.dmg and drag NetChat into your Applications folder."}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>Sign in once with your authorized Netcoder employee email.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>Stays active in your system tray for instant team notifications.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
