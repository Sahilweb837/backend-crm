"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, GraduationCap, Lock, Mail } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Button, ErrorBanner, FormField, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";

export default function StudentLoginPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const { notify } = useToast();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (user.role === "student") {
        router.replace("/student");
      } else if (user.role === "employee" || user.role === "instructor") {
        router.replace("/employee");
      } else {
        router.replace("/dashboard");
      }
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const loggedIn = await login(identifier.trim(), password, ["student"]);
      notify("success", "Welcome to Netcoder Student Portal", `Signed in as ${loggedIn.name}.`);
      router.replace("/student");
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F7F8] p-4 sm:p-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm md:grid-cols-12">
        <div className="flex flex-col justify-between bg-[#E62E1B] p-7 text-white md:col-span-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md bg-black/25 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              <GraduationCap className="h-3.5 w-3.5" /> Student &amp; Parent Portal
            </div>
            <h1 className="mt-5 text-xl font-bold leading-snug text-white">
              Netcoder Student Services &amp; LMS
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-white/90">
              Sign in with your UID / Roll Number (e.g. NC-STU-0001) or Email to check enrolled batches, live classes, attendance, fee receipts &amp; digital certificates.
            </p>
          </div>

          <div className="mt-8 rounded-xl border border-white/20 bg-black/20 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-white/80">
              Demo Student Account
            </p>
            <button
              type="button"
              onClick={() => {
                setIdentifier("student@focotech.io");
                setPassword("Password@123");
              }}
              className="mt-2 flex w-full items-center justify-between rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-left text-xs transition hover:bg-black/45"
            >
              <div>
                <span className="block font-semibold text-white">Brooklyn Simmons</span>
                <span className="font-mono text-[10px] text-white/80">student@focotech.io</span>
              </div>
              <span className="font-mono text-[11px] font-bold text-white">Fill</span>
            </button>
          </div>
        </div>

        <div className="p-7 sm:p-9 md:col-span-7">
          <div className="mb-5 flex items-center justify-between">
            <img src="/images/logo.png" alt="Netcoder Technology" className="h-8 w-auto object-contain" />
            <span className="rounded border border-[#E5E7EB] bg-[#FAFAFA] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#52545A]">
              Student Login
            </span>
          </div>

          <h2 className="text-lg font-bold text-[#101010]">Student / Parent Sign In</h2>
          <p className="mt-1 text-xs text-[#6B7280]">
            Enter your Roll Number (UID) or registered Email address.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && <ErrorBanner message={error} />}

            <FormField label="Student UID / Roll No or Email">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className={`${inputCls} pl-9`}
                  placeholder="NC-STU-0001 or student@focotech.io"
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

            <Button type="submit" disabled={submitting} className="w-full bg-[#E62E1B] py-2.5 hover:bg-[#c82313]">
              {submitting ? "Signing in..." : "Sign In to Student Portal"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4 text-xs text-[#6B7280]">
            <Link href="/" className="font-semibold text-[#101010] hover:text-[#E62E1B]">
              ← Back to Main Website
            </Link>
            <Link href="/employee-login" className="font-semibold text-[#E62E1B] hover:underline">
              Employee Login →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
