"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { ErrorBanner } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";

export default function AdminPortalLoginPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const { notify } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (user.role === "admin" || user.role === "super_admin") {
        router.replace("/dashboard");
      } else if (user.role === "employee" || user.role === "instructor") {
        router.replace("/employee");
      } else if (user.role === "student") {
        router.replace("/student");
      }
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const loggedIn = await login(email.trim(), password, ["super_admin", "admin"]);
      notify("success", "Admin Authenticated", `Welcome back, ${loggedIn.name}.`);
      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof ApiError || err instanceof Error) {
        setError(err.message);
      } else {
        setError("Incorrect email or password.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-surface)] text-[var(--text-primary)] sm:bg-[var(--bg-canvas)] sm:p-5">
      <div className="grid w-full max-w-[1440px] overflow-hidden bg-[var(--bg-surface)] sm:rounded-[28px] sm:border sm:border-[var(--border-warm)] sm:p-3 sm:shadow-sm lg:min-h-[760px] lg:grid-cols-12">
        {/* Left Upright White Showcase Panel (matches Employee Login design) */}
        <div
          className="order-2 flex flex-col justify-between overflow-hidden bg-white px-5 pb-4 pt-6 sm:rounded-[22px] sm:px-8 sm:pt-8 lg:order-1 lg:col-span-6 lg:border lg:border-[var(--border-warm)]/60"
          style={{
            background: "linear-gradient(180deg, #ffffff 0%, #ffffff 62%, #fff3ef 100%)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <img
              src="/images/logo.png"
              alt="Netcoder Technology"
              className="h-9 w-auto object-contain sm:h-11"
            />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFE1D7] bg-[var(--bg-accent-soft)] px-3 py-1 text-[11px] font-bold tracking-wide text-[var(--brand-orange)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Control Center
            </span>
          </div>

          <div className="mt-5 sm:mt-6">
            <h2 className="max-w-md text-xl font-bold leading-snug tracking-tight text-[var(--text-primary)] sm:text-2xl lg:text-[28px]">
              Command center for <span className="text-[var(--brand-orange)]">LMS, CRM, Office</span> &amp; Biometric operations.
            </h2>
          </div>

          <div className="mt-4 flex flex-1 items-center justify-center">
            <img
              src="/images/employee-dashboard-preview.jpg"
              alt="Netcoder Admin Workspace Preview"
              className="w-full max-w-[540px] rounded-xl object-contain mix-blend-multiply"
            />
          </div>
        </div>

        {/* Right Clean Admin Login Column */}
        <div className="order-1 flex flex-col justify-center bg-[var(--bg-surface)] px-5 py-8 sm:px-12 sm:py-12 lg:order-2 lg:col-span-6 lg:px-16 xl:px-20">
          {/* Mobile-only crisp white logo header */}
          <div className="mb-8 flex items-center justify-between gap-3 border-b border-[var(--border-warm)] pb-5 lg:hidden">
            <img
              src="/images/logo.png"
              alt="Netcoder Technology"
              className="h-9 w-auto object-contain"
            />
            <span className="inline-flex items-center gap-1 rounded-full border border-[#FFE1D7] bg-[var(--bg-accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--brand-orange)]">
              <ShieldCheck className="h-3 w-3" /> Admin
            </span>
          </div>

          <div className="mx-auto w-full max-w-[460px]">
            <div className="mb-3 hidden lg:inline-flex">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-warm)] bg-[var(--bg-canvas)] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand-orange)]" />
                Authorized Access
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Admin Login
            </h1>
            <p className="mt-2.5 text-sm text-[var(--text-secondary)] sm:text-base">
              Enter your administrator email and password to continue
            </p>

            {error && (
              <div className="mt-6">
                <ErrorBanner message={error} />
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5 sm:mt-8 sm:space-y-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-[var(--text-primary)]">
                  Admin Email or Username
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    required
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@netcoder.in"
                    className="w-full rounded-full border border-[var(--border-warm)] bg-[var(--bg-surface)] py-3.5 pl-12 pr-5 text-base text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--brand-orange)] focus:ring-2 focus:ring-[var(--brand-orange)]/15 sm:py-4 sm:pl-12 sm:pr-6"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[var(--text-primary)]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-full border border-[var(--border-warm)] bg-[var(--bg-surface)] py-3.5 pl-12 pr-12 text-base text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--brand-orange)] focus:ring-2 focus:ring-[var(--brand-orange)]/15 sm:py-4 sm:pl-12 sm:pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[var(--text-primary)] py-3.5 text-base font-semibold text-white transition hover:bg-[var(--brand-orange)] disabled:opacity-60 sm:py-4"
              >
                <span>{submitting ? "Verifying Admin..." : "Sign In to Admin Dashboard"}</span>
                <ArrowRight className="h-5 w-5" />
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[var(--border-warm)]" />
                <div className="flex-grow border-t border-[var(--border-warm)]" />
              </div>
            </form>

            <p className="mt-8 text-center text-xs text-[var(--text-muted)] sm:mt-10">
              Access restricted to authorized Netcoder Administrators. Protected by Laravel Sanctum.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
