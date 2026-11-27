"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Button, ErrorBanner, FormField, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";

export default function LoginPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const { notify } = useToast();

  const [email, setEmail] = useState("admin");
  const [password, setPassword] = useState("123");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (user) {
      router.replace(user.role === "employee" ? "/employee" : "/dashboard");
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    try {
      const loggedIn = await login(email, password, ["super_admin", "admin"]);
      notify("success", "Welcome back to Netcoder LMS", "Authenticated via Laravel Sanctum.");
      router.replace(loggedIn.role === "employee" ? "/employee" : "/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.errors) setFieldErrors(err.errors);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Authentication failed.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#101010] via-[#1C1C1F] to-[#FF5830] p-4 sm:p-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-white shadow-2xl md:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="flex flex-col justify-between bg-[#F7F7F8] p-8 md:col-span-5">
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/images/logo.png"
                alt="Netcoder Technology"
                className="h-10 w-auto object-contain"
              />
            </div>

            <h1 className="mt-8 text-2xl font-extrabold leading-snug text-[#1C1917]">
              Netcoder LMS Control Center
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#6B635E]">
              Manage cohorts, live Jitsi/Zoom/Meet sessions, exams, revenue, certificates, and RBAC permissions —
              100% synced with your Netcoder Laravel REST API & MySQL database.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-[#EFE7E0] bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF6A2B]">
              <ShieldCheck className="h-4 w-4" /> Seeded Demo Accounts
            </div>
            <div className="mt-2.5 space-y-2 text-xs text-[#57504B]">
              <button
                type="button"
                onClick={() => {
                  setEmail("admin");
                  setPassword("123");
                }}
                className="flex w-full items-center justify-between rounded-xl bg-[#FCF9F6] px-3 py-2 text-left hover:bg-[#FFF1EA]"
              >
                <span className="font-semibold text-[#1C1917]">Admin</span>
                <span className="font-mono text-[11px] text-[#6B635E]">admin / 123</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail("superadmin@netcoder.in");
                  setPassword("123");
                }}
                className="flex w-full items-center justify-between rounded-xl bg-[#FCF9F6] px-3 py-2 text-left hover:bg-[#FFF1EA]"
              >
                <span className="font-semibold text-[#1C1917]">Super Admin</span>
                <span className="font-mono text-[11px] text-[#6B635E]">superadmin@netcoder.in</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10 md:col-span-7">
          <h2 className="text-xl font-bold text-[#1C1917]">Sign in to Admin Console</h2>
          <p className="mt-1 text-sm text-[#6B635E]">Authenticate with Laravel Sanctum to continue.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <ErrorBanner message={error} />}

            <FormField label="Email or Username" error={fieldErrors.email?.[0]}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A918B]" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${inputCls} pl-10`}
                  placeholder="admin or admin@netcoder.in"
                />
              </div>
            </FormField>

            <FormField label="Password" error={fieldErrors.password?.[0]}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A918B]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} pl-10`}
                  placeholder="••••••••"
                />
              </div>
            </FormField>

            <div className="pt-2">
              <Button type="submit" disabled={submitting} className="w-full py-3">
                {submitting ? "Signing in..." : "Sign In to Dashboard"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-[#EFE7E0] pt-4 text-xs text-[#6B635E]">
            <span>Office Team / Employee?</span>
            <a
              href="/employee-login"
              className="font-semibold text-[#FF5830] hover:underline"
            >
              Sign in at Employee Login →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
