"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Button, ErrorBanner, FormField, inputCls } from "@/components/ui/Primitives";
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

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
    setFieldErrors({});

    try {
      const loggedIn = await login(email.trim(), password, ["super_admin", "admin"]);
      notify("success", "Admin Authenticated", `Welcome back, ${loggedIn.name}.`);
      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.errors) setFieldErrors(err.errors);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Incorrect password.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#101010] p-4 sm:p-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl md:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="flex flex-col justify-between bg-[#F7F7F8] p-8 md:col-span-5">
          <div>
            <img
              src="/images/logo.png"
              alt="Netcoder Technology"
              className="h-10 w-auto object-contain"
            />
            <div className="mt-6 inline-flex items-center gap-1.5 rounded-md bg-[#FFF0EC] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FF5830]">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin Dashboard Login
            </div>
            <h1 className="mt-3 text-2xl font-extrabold leading-snug text-[#101010]">
              Netcoder Admin Console
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#52545A]">
              Restricted administrator access for managing Student Admissions, Courses, CRM Calling, Campaigns, Office Expenses, and Institute Operations.
            </p>
          </div>

          <div className="mt-8 rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF5830]">
              Restricted Admin Access
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#52545A]">
              Only authorized Admin and Super Admin accounts can sign in here. Faculty and Employees must use the Employee Workspace login.
            </p>
          </div>
        </div>

        {/* Right Admin Login Form (No Employee Login included) */}
        <div className="p-8 sm:p-10 md:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#101010]">Admin Sign In</h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                Enter your Admin email or username and password.
              </p>
            </div>
            <img src="/images/admin-login.svg" alt="Admin" className="h-10 w-10 object-contain" />
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <ErrorBanner message={error} />}

            <FormField label="Admin Email or Username" error={fieldErrors.email?.[0]}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${inputCls} pl-10`}
                  placeholder="admin@netcoder.in"
                />
              </div>
            </FormField>

            <FormField label="Password" error={fieldErrors.password?.[0]}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} pl-10 pr-10`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#101010]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>

            <div className="pt-2">
              <Button type="submit" disabled={submitting} className="w-full py-3">
                {submitting ? "Verifying Admin..." : "Sign In to Admin Dashboard"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <div className="mt-6 border-t border-[#E5E7EB] pt-4 text-center text-[11px] text-[#7B7E87]">
            Protected by Laravel Sanctum Token Auth &amp; Admin Role Verification
          </div>
        </div>
      </div>
    </div>
  );
}
