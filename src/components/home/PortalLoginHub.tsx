"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Download } from "lucide-react";
import { NetChatInstallModal } from "@/components/chat/NetChatInstallModal";
import { useAuth } from "@/lib/auth";
import { apiFetch, ApiError } from "@/lib/api";
import {
  completeFirebaseMagicLink,
  fetchFirebasePublicConfig,
  sendFirebaseMagicLink,
  signInWithFirebaseGoogle,
  type FirebasePublicConfig,
} from "@/lib/firebase";
import { ErrorBanner } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";

export function PortalLoginHub({ standalone = true }: { standalone?: boolean }) {
  const { user, loginWithFirebase } = useAuth();
  const router = useRouter();
  const { notify } = useToast();

  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [magicBusy, setMagicBusy] = useState(false);
  const [magicSentTo, setMagicSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [firebaseCfg, setFirebaseCfg] = useState<FirebasePublicConfig | null>(null);
  const [installOpen, setInstallOpen] = useState(false);

  useEffect(() => {
    void fetchFirebasePublicConfig().then(async (cfg) => {
      setFirebaseCfg(cfg);
      try {
        const res = await completeFirebaseMagicLink(cfg);
        if (res) {
          const loggedIn = await loginWithFirebase(
            res.idToken,
            ["employee", "instructor"],
            res.email,
            "employee"
          );
          notify("success", "Signed in via Firebase Email Link", `Welcome, ${loggedIn.name}.`);
          router.replace("/employee");
        }
      } catch (err) {
        setError(err instanceof ApiError || err instanceof Error ? err.message : "Could not verify Firebase link.");
      }
    });
  }, [loginWithFirebase, notify, router]);

  useEffect(() => {
    if (standalone && user) {
      if (user.role === "employee" || user.role === "instructor") {
        router.replace("/employee");
      } else if (user.role === "student") {
        router.replace("/student");
      }
      // Employee homepage never routes into Admin Panel (/dashboard).
    }
  }, [standalone, user, router]);

  const verifyEmailAuthorized = async (targetEmail: string) => {
    await apiFetch<{ authorized: boolean }>("/auth/check-employee-email", {
      method: "POST",
      body: JSON.stringify({ email: targetEmail.trim().toLowerCase() }),
    });
  };

  const handleFirebaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;

    setBusy(true);
    setError(null);
    setMagicSentTo(null);

    try {
      await verifyEmailAuthorized(cleanEmail);
      const cfg = firebaseCfg || (await fetchFirebasePublicConfig());
      const idToken = await signInWithFirebaseGoogle(cfg, cleanEmail);
      const loggedIn = await loginWithFirebase(
        idToken,
        ["employee", "instructor"],
        cleanEmail,
        "employee"
      );
      notify("success", "Verified via Firebase", `Welcome back, ${loggedIn.name}.`);
      router.replace("/employee");
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Access denied. Only active emails configured by Admin can sign in."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSendMagicLink = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Enter your authorized work email first.");
      return;
    }

    setMagicBusy(true);
    setError(null);
    setMagicSentTo(null);

    try {
      await verifyEmailAuthorized(cleanEmail);
      const cfg = firebaseCfg || (await fetchFirebasePublicConfig());
      await sendFirebaseMagicLink(cfg, cleanEmail);
      setMagicSentTo(cleanEmail);
      notify("success", "Firebase Sign-In Link Sent", `Check inbox for ${cleanEmail}.`);
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Could not send Firebase sign-in link."
      );
    } finally {
      setMagicBusy(false);
    }
  };

  return (
    <main
      className={`flex ${standalone ? "min-h-screen" : ""} items-center justify-center bg-[var(--bg-surface)] text-[var(--text-primary)] sm:bg-[var(--bg-canvas)] sm:p-5`}
    >
      <div className="grid w-full max-w-[1440px] overflow-hidden bg-[var(--bg-surface)] sm:rounded-[28px] sm:border sm:border-[var(--border-warm)] sm:p-3 sm:shadow-sm lg:min-h-[760px] lg:grid-cols-12">
        {/* Left Upright White Showcase Panel (desktop left, mobile stacks cleanly below form) */}
        <div
          className="order-2 flex flex-col justify-between overflow-hidden bg-white px-5 pb-4 pt-6 sm:rounded-[22px] sm:px-8 sm:pt-8 lg:order-1 lg:col-span-6 lg:border lg:border-[var(--border-warm)]/60"
          style={{
            background: "linear-gradient(180deg, #ffffff 0%, #ffffff 62%, #fff3ef 100%)",
          }}
        >
          {/* Upright Netcoder Logo cleanly on pure white background */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <img
              src="/images/logo.png"
              alt="Netcoder Technology"
              className="h-9 w-auto object-contain sm:h-11"
            />
            <span className="rounded-full border border-[#FFE1D7] bg-[var(--bg-accent-soft)] px-3 py-1 text-[11px] font-bold tracking-wide text-[var(--brand-orange)]">
            </span>
          </div>

          <div className="mt-5 sm:mt-6">
            <h2 className="max-w-md text-xl font-bold leading-snug tracking-tight text-[var(--text-primary)] sm:text-2xl lg:text-[28px]">
              One workspace for <span className="text-[var(--brand-orange)]">NetChat</span>, daily tasks &amp; attendance.
            </h2>
          </div>

          {/* Straight, unrotated dashboard preview seamlessly blended into white/warm background */}
          <div className="mt-4 flex flex-1 items-center justify-center">
            <img
              src="/images/employee-dashboard-preview.jpg"
              alt="Netcoder Employee Workspace Dashboard Preview"
              className="w-full max-w-[540px] rounded-xl object-contain mix-blend-multiply"
            />
          </div>
        </div>

        {/* Right Clean Firebase Email Login Column (desktop right, mobile top above fold) */}
        <div className="order-1 flex flex-col justify-center bg-[var(--bg-surface)] px-5 py-8 sm:px-12 sm:py-12 lg:order-2 lg:col-span-6 lg:px-16 xl:px-20">
          {/* Mobile-only crisp white logo header */}
          <div className="mb-8 flex items-center justify-between gap-3 border-b border-[var(--border-warm)] pb-5 lg:hidden">
            <img
              src="/images/logo.png"
              alt="Netcoder Technology"
              className="h-9 w-auto object-contain"
            />
            <span className="rounded-full border border-[var(--border-warm)] bg-[var(--bg-canvas)] px-3 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
            </span>
          </div>

          <div className="mx-auto w-full max-w-[460px]">
            <div className="mb-3 hidden lg:inline-flex">
              <span className="rounded-full border border-[var(--border-warm)] bg-[var(--bg-canvas)] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Employee Login
            </h1>
            <p className="mt-2.5 text-sm text-[var(--text-secondary)] sm:text-base">
              Enter your   work email to authenticate
            </p>

            {error && (
              <div className="mt-6">
                <ErrorBanner message={error} />
              </div>
            )}

            {magicSentTo && (
              <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <span>
                  Firebase sign-in link sent to <strong>{magicSentTo}</strong>. Open the link in your inbox to enter the Employee Dashboard.
                </span>
              </div>
            )}

            <form onSubmit={handleFirebaseLogin} className="mt-7 space-y-5 sm:mt-8 sm:space-y-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-[var(--text-primary)]">
                  Authorized Email Address
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@netcoder.in"
                  className="w-full rounded-full border border-[var(--border-warm)] bg-[var(--bg-surface)] px-5 py-3.5 text-base text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--brand-orange)] focus:ring-2 focus:ring-[var(--brand-orange)]/15 sm:px-6 sm:py-4"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[var(--text-primary)] py-3.5 text-base font-semibold text-white transition hover:bg-[var(--brand-orange)] disabled:opacity-60 sm:py-4"
              >
                <span>{busy ? "Verifying via Firebase..." : "Continue with Firebase"}</span>
                <ArrowRight className="h-5 w-5" />
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[var(--border-warm)]" />
                <div className="flex-grow border-t border-[var(--border-warm)]" />
              </div>


            </form>

            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-warm)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--brand-orange)] hover:text-[var(--brand-orange)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install NetChat Desktop App (Windows &amp; macOS)</span>
              </button>
            </div>

            <p className="mt-6 text-center text-xs text-[var(--text-muted)] sm:mt-8">
              Access restricted to active emails configured in Netcoder  .
            </p>
          </div>
        </div>
      </div >
      <NetChatInstallModal open={installOpen} onClose={() => setInstallOpen(false)} />
    </main >
  );
}
