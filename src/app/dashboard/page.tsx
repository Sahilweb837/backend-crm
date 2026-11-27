"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Award,
  BookOpen,
  Briefcase,
  CreditCard,
  ExternalLink,
  GraduationCap,
  LifeBuoy,
  RefreshCw,
  Send,
  Users,
  Video,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import {
  Button,
  Card,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import { apiFetch, ApiError } from "@/lib/api";
import type { DashboardOverviewData } from "@/types/lms";

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ data: DashboardOverviewData }>("/admin/dashboard", {
        noCache: forceRefresh,
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load Netcoder Admin overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const kpiCards = data
    ? [
        {
          label: "Total Students",
          value: data.kpis.total_students.toLocaleString(),
          sub: `${data.kpis.active_enrollments} active enrollments`,
          icon: GraduationCap,
        },
        {
          label: "Courses Published",
          value: `${data.kpis.published_courses}/${data.kpis.total_courses}`,
          sub: `${data.kpis.total_instructors} active instructors`,
          icon: BookOpen,
        },
        {
          label: "Total Revenue",
          value: `$${data.kpis.total_revenue.toLocaleString()}`,
          sub: `$${data.kpis.monthly_revenue.toLocaleString()} this month`,
          icon: CreditCard,
        },
        {
          label: "Live & Support",
          value: `${data.kpis.upcoming_live_classes} classes`,
          sub: `${data.kpis.open_tickets} open tickets · ${data.kpis.certificates_issued} certs`,
          icon: Video,
        },
      ]
    : [];

  return (
    <AdminShell title="Netcoder LMS Overview">
      <PageHeader
        title="Netcoder Admin Dashboard"
        subtitle="Live operational overview synced with Laravel API & MySQL."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/campaigns"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] transition hover:bg-[#FAFAFA]"
            >
              <Send className="h-3.5 w-3.5 text-[#FF5830]" />
              Netcoder Campaigns
            </Link>
            <a
              href="/office"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#101010] bg-[#101010] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#262626]"
            >
              <Briefcase className="h-3.5 w-3.5 text-[#FF5830]" />
              Office &amp; Expense
              <ExternalLink className="h-3 w-3 opacity-75" />
            </a>
            <Button variant="outline" size="sm" onClick={() => void loadOverview(true)} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadOverview()} />}

      {loading && !data ? (
        <LoadingSkeleton rows={6} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpiCards.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.label} className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8C827C]">{item.label}</p>
                    <p className="mt-2 text-2xl font-extrabold text-[#1C1917]">{item.value}</p>
                    <p className="mt-1 text-xs text-[#6B635E]">{item.sub}</p>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF1EA] text-[#FF6A2B]">
                    <Icon className="h-5 w-5" />
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#1C1917]">Active Course Progress</h2>
                  <p className="text-xs text-[#6B635E]">Top enrolled Netcoder courses and completion rates</p>
                </div>
                <Link href="/courses" className="text-xs font-semibold text-[#FF6A2B] hover:underline">
                  Manage courses
                </Link>
              </div>
              {data.active_course_cards.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#8C827C]">No active courses found.</p>
              ) : (
                <div className="space-y-3">
                  {data.active_course_cards.map((course) => (
                    <div
                      key={course.id}
                      className="rounded-2xl border border-[#F3ECE6] bg-[#FCF9F6] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#1C1917]">{course.title}</p>
                          <p className="text-xs text-[#6B635E]">
                            {course.category} · {course.instructor_name || "Netcoder Faculty"} ·{" "}
                            {course.enrollments_count} students
                          </p>
                        </div>
                        <span className="rounded-full bg-[#FFF1EA] px-2.5 py-1 text-xs font-bold text-[#FF6A2B]">
                          {course.progress_percent}% avg
                        </span>
                      </div>
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFE7E0]">
                        <div
                          className="h-full rounded-full bg-[#FF6A2B]"
                          style={{ width: `${Math.min(100, Math.max(0, course.progress_percent))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#1C1917]">Weekly Activity</h2>
                  <p className="text-xs text-[#6B635E]">Enrollments, live classes & watch time</p>
                </div>
                <Activity className="h-4 w-4 text-[#FF6A2B]" />
              </div>
              <div className="grid grid-cols-7 gap-2">
                {data.weekly_activity.map((day) => (
                  <div
                    key={day.date}
                    className={`flex flex-col items-center rounded-2xl border p-2.5 text-center ${
                      day.is_today
                        ? "border-[#FF6A2B] bg-[#FFF1EA]"
                        : "border-[#EFE7E0] bg-[#FCF9F6]"
                    }`}
                  >
                    <span className="text-[11px] font-semibold text-[#8C827C]">{day.day_short}</span>
                    <span className="mt-1 text-sm font-extrabold text-[#1C1917]">{day.day_number}</span>
                    <span className="mt-2 text-[10px] font-medium text-[#6B635E]">
                      {day.enrollments} enr
                    </span>
                    <span className="text-[10px] font-medium text-[#FF6A2B]">
                      {day.live_classes} live
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-[#F3ECE6] pt-4 text-center">
                <div className="rounded-xl bg-[#FCF9F6] p-2.5">
                  <Users className="mx-auto h-4 w-4 text-[#FF6A2B]" />
                  <p className="mt-1 text-sm font-bold text-[#1C1917]">{data.kpis.completed_enrollments}</p>
                  <p className="text-[11px] text-[#6B635E]">Completed</p>
                </div>
                <div className="rounded-xl bg-[#FCF9F6] p-2.5">
                  <Award className="mx-auto h-4 w-4 text-[#FF6A2B]" />
                  <p className="mt-1 text-sm font-bold text-[#1C1917]">{data.admin_summary.pending_submissions}</p>
                  <p className="text-[11px] text-[#6B635E]">Pending Grade</p>
                </div>
                <div className="rounded-xl bg-[#FCF9F6] p-2.5">
                  <LifeBuoy className="mx-auto h-4 w-4 text-[#FF6A2B]" />
                  <p className="mt-1 text-sm font-bold text-[#1C1917]">{data.admin_summary.open_tickets_count}</p>
                  <p className="text-[11px] text-[#6B635E]">Open Tickets</p>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1C1917]">Upcoming Live Classes</h2>
                <Link href="/live-classes" className="text-xs font-semibold text-[#FF6A2B] hover:underline">
                  View all
                </Link>
              </div>
              {data.upcoming_live_classes.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#8C827C]">No upcoming live classes scheduled.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.upcoming_live_classes.map((session) => (
                    <div
                      key={session.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#F3ECE6] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1C1917]">{session.title}</p>
                        <p className="truncate text-xs text-[#6B635E]">
                          {session.course?.title || "Course"} · {new Date(session.scheduled_at).toLocaleString()}
                        </p>
                      </div>
                      <StatusBadge status={session.status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1C1917]">Recent Payments</h2>
                <Link href="/payments" className="text-xs font-semibold text-[#FF6A2B] hover:underline">
                  View all
                </Link>
              </div>
              {data.recent_payments.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#8C827C]">No recent payments recorded.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.recent_payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#F3ECE6] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1C1917]">
                          {payment.user?.name || payment.invoice_number}
                        </p>
                        <p className="truncate text-xs text-[#6B635E]">
                          {payment.course?.title || payment.subscription?.plan?.name || "LMS Purchase"} ·{" "}
                          {payment.invoice_number}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-bold text-[#1C1917]">
                          {payment.currency} {payment.total_amount}
                        </span>
                        <StatusBadge status={payment.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
