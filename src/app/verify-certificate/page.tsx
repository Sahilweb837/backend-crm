"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  Calendar,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { apiFetch, ApiError } from "@/lib/api";

interface CertData {
  id: number;
  certificate_number: string;
  verification_code: string;
  title: string;
  issue_date: string;
  expiry_date?: string;
  status: string;
  grade?: string;
  student?: {
    id: number;
    name: string;
    email: string;
  };
  course?: {
    id: number;
    title: string;
    slug: string;
  };
}

export default function VerifyCertificatePage() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CertData | null>(null);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim();
    if (!clean) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setSearched(true);

    try {
      const res = await apiFetch<{ valid: boolean; data?: CertData }>(
        `/certificates/verify/${encodeURIComponent(clean)}`
      );
      if (res.valid && res.data) {
        setResult(res.data);
      } else {
        setError("This certificate record is marked as revoked or not yet issued.");
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "No matching certificate found for the entered code or number."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#101010] selection:bg-[#FFF0EC] selection:text-[#FF5830]">
      <PublicHeader />

      <section className="border-b border-[#E5E7EB] bg-gradient-to-b from-[#FAFAFA] via-white to-white py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FF5830]/30 bg-[#FFF0EC] px-3.5 py-1 text-xs font-bold text-[#FF5830]">
            <ShieldCheck className="h-4 w-4" /> Official Credential Verification System
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#101010] sm:text-4xl">
            Verify Netcoder Technology Certificate
          </h1>

          <p className="mt-3 text-xs leading-relaxed text-[#52545A] sm:text-sm">
            Enter the unique Certificate Number (e.g. <code className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-xs">NC-2026-XXXX</code>) or Verification Code to authenticate credentials issued to Netcoder alumni.
          </p>

          {/* Search Form */}
          <form onSubmit={handleVerify} className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B7E87]" />
              <input
                required
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter Certificate Number or Verification Code..."
                className="w-full rounded-xl border border-[#D1D5DB] bg-white py-3 pl-10 pr-4 text-xs font-medium text-[#101010] shadow-2xs outline-none transition focus:border-[#FF5830] focus:ring-1 focus:ring-[#FF5830]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF5830] px-6 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#e04820] disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify Certificate"}
            </button>
          </form>

          {/* Search Results Display */}
          <div className="mt-10 text-left">
            {searched && result && (
              <div className="rounded-2xl border-2 border-emerald-500 bg-white p-6 shadow-md sm:p-8 animate-in fade-in-50">
                <div className="flex items-center justify-between border-b border-[#F0F1F3] pb-4">
                  <div className="flex items-center gap-2 text-emerald-700">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="text-sm font-extrabold uppercase tracking-wide">
                      Authentic Credential Verified
                    </span>
                  </div>
                  <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    Status: {result.status.toUpperCase()}
                  </span>
                </div>

                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">Student Name</p>
                    <p className="mt-0.5 text-base font-bold text-[#101010]">{result.student?.name || "Verified Student"}</p>
                    <p className="text-xs text-[#52545A]">{result.student?.email}</p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">Program Completed</p>
                    <p className="mt-0.5 text-base font-bold text-[#101010]">{result.course?.title || result.title}</p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">Certificate Number</p>
                    <p className="mt-0.5 font-mono text-xs font-bold text-[#101010]">{result.certificate_number}</p>
                    <p className="text-[11px] font-mono text-[#7B7E87]">Code: {result.verification_code}</p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">Issue Date</p>
                    <p className="mt-0.5 text-xs font-bold text-[#101010]">
                      {result.issue_date ? new Date(result.issue_date).toLocaleDateString() : "Official Release"}
                    </p>
                    {result.grade && <p className="text-[11px] text-[#52545A]">Grade: {result.grade}</p>}
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] p-3 text-xs text-[#52545A]">
                  Issued under the authority of Netcoder Technology Academic Council in compliance with ISO 9001:2015 standards.
                </div>
              </div>
            )}

            {searched && error && (
              <div className="rounded-2xl border-2 border-red-300 bg-red-50/70 p-6 text-center animate-in fade-in-50">
                <XCircle className="mx-auto h-10 w-10 text-red-500" />
                <h3 className="mt-3 text-base font-bold text-red-900">Certificate Not Found</h3>
                <p className="mt-1 text-xs text-red-700">{error}</p>
                <p className="mt-3 text-[11px] text-[#7B7E87]">
                  Please verify that you have typed the certificate number exactly as shown on the physical or PDF document. For assistance, contact{" "}
                  <a href="mailto:admissions@netcoder.in" className="font-semibold underline">
                    admissions@netcoder.in
                  </a>.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
