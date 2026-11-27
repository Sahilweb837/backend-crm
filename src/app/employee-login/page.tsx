"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, Lock, Mail } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Button, ErrorBanner, FormField, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";

export default function EmployeeLoginPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const { notify } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.replace(user.role === "employee" ? "/employee" : "/dashboard");
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const loggedIn = await login(email, password, ["employee", "super_admin", "admin"]);
      notify("success", "Signed in to Employee Workspace", `Welcome, ${loggedIn.name}.`);
      router.replace("/employee");
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F7F8] p-4 sm:p-8">
      <div className="grid w-full max-w-3xl overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm md:grid-cols-12">
        {/* Left Info Rail */}
        <div className="flex flex-col justify-between border-b border-[#E5E7EB] bg-[#101010] p-7 text-white md:col-span-5 md:border-b-0 md:border-r">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#FF5830]">
              <Briefcase className="h-3.5 w-3.5" /> Employee Portal
            </div>
            <h1 className="mt-5 text-xl font-bold leading-snug text-white">
              Netcoder Staff Workspace
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-neutral-300">
              Track assigned client work status, check-in daily attendance, apply for monthly leave, view monthly salary slips, and receive admin updates.
            </p>
          </div>

          <div className="mt-8 rounded-lg border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Demo Employee Account</p>
            <button
              type="button"
              onClick={() => {
                setEmail("employee@netcoder.in");
                setPassword("123");
              }}
              className="mt-2 flex w-full items-center justify-between rounded-md border border-white/10 bg-black/40 px-3 py-2 text-left text-xs transition hover:border-[#FF5830]"
            >
              <span className="font-semibold text-white">Rohan Verma</span>
              <span className="font-mono text-[11px] text-[#FF5830]">employee@netcoder.in / 123</span>
            </button>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-7 sm:p-9 md:col-span-7">
          <div className="mb-5 flex items-center justify-between">
            <img src="/images/logo.png" alt="Netcoder Technology" className="h-8 w-auto object-contain" />
            <span className="rounded border border-[#E5E7EB] bg-[#FAFAFA] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#52545A]">
              Staff Login
            </span>
          </div>

          <h2 className="text-lg font-bold text-[#101010]">Employee Sign In</h2>
          <p className="mt-1 text-xs text-[#6B7280]">
            Use the email &amp; password created by your Super Admin or Admin.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && <ErrorBanner message={error} />}

            <FormField label="Employee Email">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${inputCls} pl-9`}
                  placeholder="employee@netcoder.in"
                />
              </div>
            </FormField>

            <FormField label="Password">
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} pl-9`}
                  placeholder="••••••••"
                />
              </div>
            </FormField>

            <Button type="submit" disabled={submitting} className="w-full py-2.5">
              {submitting ? "Signing in..." : "Enter Employee Portal"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-[#E5E7EB] pt-4 text-xs text-[#6B7280]">
            <span>Super Admin / Admin?</span>
            <Link href="/login" className="font-semibold text-[#101010] hover:text-[#FF5830]">
              Admin Console Login →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
