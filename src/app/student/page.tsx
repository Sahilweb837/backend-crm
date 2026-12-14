"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarCheck,
  CreditCard,
  FileCheck2,
  GraduationCap,
  LogOut,
  Receipt,
  RefreshCw,
  Video,
} from "lucide-react";
import { Button, ErrorBanner, LoadingSkeleton, StatusBadge } from "@/components/ui/Primitives";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type {
  Certificate,
  Enrollment,
  LiveClass,
  StudentAdmissionRecord,
  StudentFeeTransactionItem,
} from "@/types/lms";

interface StudentDashboardPayload {
  profile: {
    name: string;
    email?: string;
    phone?: string;
    headline?: string;
    points: number;
    streak_days: number;
  };
  admission?: StudentAdmissionRecord | null;
  fee_transactions?: StudentFeeTransactionItem[];
  stats: {
    in_progress_courses: number;
    completed_courses: number;
    certificates_count: number;
    upcoming_live_classes: number;
  };
  continue_learning: Enrollment[];
}

export default function StudentPortalPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const [data, setData] = useState<StudentDashboardPayload | null>(null);
  const [liveClasses, setLiveClasses] = useState<LiveClass[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/student-login");
    } else if (!authLoading && (user?.role === "employee" || user?.role === "instructor")) {
      router.replace("/employee");
    }
  }, [authLoading, user, router]);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [dashRes, liveRes, certRes] = await Promise.all([
        apiFetch<{ data: StudentDashboardPayload }>("/student/dashboard", { noCache: true }),
        apiFetch<{ data: LiveClass[] }>("/student/live-classes", { noCache: true }).catch(() => ({ data: [] })),
        apiFetch<{ data: Certificate[] }>("/student/certificates", { noCache: true }).catch(() => ({ data: [] })),
      ]);
      setData(dashRes.data);
      setLiveClasses(liveRes.data || []);
      setCertificates(certRes.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load Student Portal.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void loadAll();
    }
  }, [user, loadAll]);

  if (authLoading || !user || user.role === "employee" || user.role === "instructor") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F8]">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#FFE5D7] border-t-[#E62E1B]" />
      </div>
    );
  }

  const adm = data?.admission;
  const netFee = Math.max(0, Number(adm?.fee_total ?? 0) - Number(adm?.fee_discount ?? 0));
  const feePaid = Number(adm?.fee_paid ?? 0);
  const feeDue = Math.max(0, netFee - feePaid);

  return (
    <div className="min-h-screen bg-[#F7F7F8] text-[#101010]">
      <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/images/logo.png" alt="Netcoder Technology" className="h-8 w-auto object-contain" />
            <div className="h-5 w-px bg-[#E5E7EB]" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#101010]">Student &amp; LMS Portal</span>
                {(adm?.roll_number || user.roll_number) && (
                  <span className="rounded bg-[#FFF0EC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#E62E1B]">
                    {adm?.roll_number || user.roll_number}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#6B7280]">{user.name} · {user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] hover:bg-[#FAFAFA]"
            >
              Main Website
            </Link>
            <Button variant="outline" size="sm" onClick={() => void loadAll()} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await logout();
                router.replace("/");
              }}
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

        {loading && !data ? (
          <LoadingSkeleton rows={6} />
        ) : data ? (
          <div className="space-y-6">
            {/* KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <div className="flex items-center justify-between text-xs text-[#6B7280]">
                  <span className="font-semibold">Active Courses</span>
                  <BookOpen className="h-4 w-4 text-[#E62E1B]" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[#101010]">{data.stats.in_progress_courses}</p>
                <p className="text-xs text-[#6B7280]">{data.stats.completed_courses} completed</p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <div className="flex items-center justify-between text-xs text-[#6B7280]">
                  <span className="font-semibold">Upcoming Live Classes</span>
                  <Video className="h-4 w-4 text-[#E62E1B]" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[#101010]">{data.stats.upcoming_live_classes}</p>
                <p className="text-xs text-[#6B7280]">Jitsi / Zoom synced</p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <div className="flex items-center justify-between text-xs text-[#6B7280]">
                  <span className="font-semibold">Institute Fee Paid</span>
                  <CreditCard className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-emerald-700">₹{feePaid.toLocaleString()}</p>
                <p className="text-xs text-[#6B7280]">
                  {feeDue > 0 ? `Pending balance: ₹${feeDue.toLocaleString()}` : "All fees cleared"}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <div className="flex items-center justify-between text-xs text-[#6B7280]">
                  <span className="font-semibold">Certificates</span>
                  <Award className="h-4 w-4 text-[#E62E1B]" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[#101010]">{data.stats.certificates_count}</p>
                <p className="text-xs text-[#6B7280]">{data.profile.streak_days} day learning streak</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Courses */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 lg:col-span-7">
                <h2 className="text-base font-bold text-[#101010]">Enrolled Courses &amp; Progress</h2>
                <div className="mt-4 space-y-3">
                  {data.continue_learning.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#7B7E87]">No active course enrollments yet.</p>
                  ) : (
                    data.continue_learning.map((enr) => (
                      <div key={enr.id} className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-[#101010]">{enr.course?.title || "Course"}</p>
                            <p className="text-xs text-[#6B7280]">
                              {enr.course?.instructor?.name || "Netcoder Faculty"} · {enr.batch?.name || "Active Batch"}
                            </p>
                          </div>
                          <span className="rounded-full bg-[#FFF0EC] px-2.5 py-1 text-xs font-bold text-[#E62E1B]">
                            {enr.progress_percent}%
                          </span>
                        </div>
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                          <div className="h-full rounded-full bg-[#E62E1B]" style={{ width: `${enr.progress_percent}%` }} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Institute Admission & Fee Receipts */}
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
                  <h2 className="flex items-center gap-2 text-base font-bold text-[#101010]">
                    <GraduationCap className="h-4 w-4 text-[#E62E1B]" /> Admission Card
                  </h2>
                  {adm ? (
                    <div className="mt-3 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#6B7280]">Roll Number (UID)</span>
                        <span className="font-mono font-bold text-[#E62E1B]">{adm.roll_number}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B7280]">Batch</span>
                        <span className="font-semibold">{adm.batch?.name || "Assigned"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B7280]">Guardian</span>
                        <span className="font-semibold">{adm.guardian_name || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B7280]">Net Fee Package</span>
                        <span className="font-bold">₹{netFee.toLocaleString()}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-[#7B7E87]">Admission profile syncing with institute office.</p>
                  )}
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
                  <h2 className="flex items-center gap-2 text-base font-bold text-[#101010]">
                    <Receipt className="h-4 w-4 text-emerald-600" /> Fee Receipts
                  </h2>
                  <div className="mt-3 space-y-2 text-xs">
                    {data.fee_transactions && data.fee_transactions.length > 0 ? (
                      data.fee_transactions.map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between rounded-lg border border-[#F0F1F3] px-3 py-2">
                          <div>
                            <p className="font-mono font-bold text-[#E62E1B]">{tx.receipt_number}</p>
                            <p className="text-[11px] text-[#7B7E87]">{tx.payment_date} · {tx.payment_mode.toUpperCase()}</p>
                          </div>
                          <span className="font-bold text-emerald-700">₹{Number(tx.amount).toLocaleString()}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-[#7B7E87]">No fee receipts recorded yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Live Classes & Certificates */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
                <h2 className="text-base font-bold text-[#101010]">Live Classes Schedule</h2>
                <div className="mt-3 space-y-2">
                  {liveClasses.length === 0 ? (
                    <p className="py-4 text-xs text-[#7B7E87]">No live classes scheduled right now.</p>
                  ) : (
                    liveClasses.slice(0, 5).map((lc) => (
                      <div key={lc.id} className="flex items-center justify-between rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs">
                        <div>
                          <p className="font-bold text-[#101010]">{lc.title}</p>
                          <p className="text-[11px] text-[#6B7280]">{new Date(lc.scheduled_at).toLocaleString()}</p>
                        </div>
                        <StatusBadge status={lc.status} />
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
                <h2 className="text-base font-bold text-[#101010]">Digital Certificates</h2>
                <div className="mt-3 space-y-2">
                  {certificates.length === 0 ? (
                    <p className="py-4 text-xs text-[#7B7E87]">Complete your course &amp; assessments to unlock certificates.</p>
                  ) : (
                    certificates.map((c) => (
                      <div key={c.id} className="flex items-center justify-between rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs">
                        <div>
                          <p className="font-bold text-[#101010]">{c.course?.title || "Certificate"}</p>
                          <p className="font-mono text-[11px] text-[#6B7280]">{c.certificate_number}</p>
                        </div>
                        <StatusBadge status={c.status} />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
