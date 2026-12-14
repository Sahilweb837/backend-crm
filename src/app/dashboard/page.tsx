"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckSquare,
  CreditCard,
  ExternalLink,
  GraduationCap,
  LifeBuoy,
  MessagesSquare,
  PhoneCall,
  RefreshCw,
  Send,
  ShieldCheck,
  TrendingUp,
  Users,
  Video,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import {
  DonutBreakdownChart,
  HorizontalBarChart,
  InteractiveTrendChart,
} from "@/components/charts/AnalyticsCharts";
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

type TrendMetric = "revenue" | "enrollments" | "watch_minutes" | "live_classes";

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trendMetric, setTrendMetric] = useState<TrendMetric>("revenue");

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
          href: "/students",
          label: "Total Students",
          value: data.kpis.total_students.toLocaleString(),
          sub: `${data.kpis.active_enrollments} active enrollments`,
          icon: GraduationCap,
        },
        {
          href: "/courses",
          label: "Courses Published",
          value: `${data.kpis.published_courses}/${data.kpis.total_courses}`,
          sub: `${data.kpis.total_instructors} active faculty`,
          icon: BookOpen,
        },
        {
          href: "/payments",
          label: "Total Revenue",
          value: `₹${data.kpis.total_revenue.toLocaleString()}`,
          sub: `₹${data.kpis.monthly_revenue.toLocaleString()} this month`,
          icon: CreditCard,
        },
        {
          href: "/live-classes",
          label: "Live & Support",
          value: `${data.kpis.upcoming_live_classes} classes`,
          sub: `${data.kpis.open_tickets} open tickets · ${data.kpis.certificates_issued} certs`,
          icon: Video,
        },
      ]
    : [];

  const quickWorkspaces: Array<{
    href: string;
    label: string;
    sub: string;
    icon: React.ComponentType<{ className?: string }>;
    external?: boolean;
  }> = [
    { href: "/tasks", label: "Tasks", sub: "Team board", icon: CheckSquare },
    { href: "/crm", label: "CRM", sub: "Leads & calls", icon: PhoneCall },
    { href: "/campaigns", label: "Campaigns", sub: "Email & WA", icon: Send },
    { href: "/office", label: "Office & Expense", sub: "New tab", icon: Briefcase, external: true },
    { href: "/reports", label: "Reports", sub: "Deep analytics", icon: BarChart3, external: true },
    { href: "/roles-permissions", label: "Roles & RBAC", sub: "Access control", icon: ShieldCheck },
  ];

  const trendPoints = useMemo(() => {
    if (!data) return [];
    return data.weekly_activity.map((day) => ({
      label: day.day_short,
      subLabel: String(day.day_number),
      value:
        trendMetric === "revenue"
          ? Number(day.revenue || 0)
          : trendMetric === "enrollments"
            ? Number(day.enrollments || 0)
            : trendMetric === "watch_minutes"
              ? Number(day.watch_minutes || 0)
              : Number(day.live_classes || 0),
      highlight: day.is_today,
    }));
  }, [data, trendMetric]);

  const metricConfig: Record<TrendMetric, { label: string; prefix: string; suffix: string }> = {
    revenue: { label: "Revenue", prefix: "₹", suffix: "" },
    enrollments: { label: "Enrollments", prefix: "", suffix: " enr" },
    watch_minutes: { label: "Watch Mins", prefix: "", suffix: " min" },
    live_classes: { label: "Live Classes", prefix: "", suffix: " cls" },
  };

  return (
    <AdminShell title="Admin Overview">
      <PageHeader
        title="Admin Overview"
        subtitle="Live institute KPIs, interactive overview graphs, course progress, and recent transactions."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/reports"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] transition hover:border-[#FF5830]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#FF5830]" />
              <span>Full Reports</span>
              <ExternalLink className="h-3 w-3 opacity-60" />
            </a>
            <a
              href="/netchat"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] transition hover:border-[#FF5830]"
            >
              <MessagesSquare className="h-3.5 w-3.5 text-[#FF5830]" />
              <span>NetChat</span>
              <ExternalLink className="h-3 w-3 opacity-60" />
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
          {/* Primary KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpiCards.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.label} href={item.href} className="group block">
                  <Card className="flex h-full items-start justify-between gap-3 transition group-hover:border-[#FF5830]/60">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#7B7E87]">{item.label}</p>
                      <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#101010]">{item.value}</p>
                      <p className="mt-1 text-xs text-[#6B7280]">{item.sub}</p>
                    </div>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0EC] text-[#FF5830] transition group-hover:bg-[#FF5830] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          {/* Clean Quick Workspaces Strip */}
          <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {quickWorkspaces.map((ws) => {
              const Icon = ws.icon;
              const inner = (
                <>
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FAFAFA] text-[#FF5830] transition group-hover:bg-[#FFF0EC]">
                      <Icon className="h-4 w-4" />
                    </span>
                    {ws.external ? (
                      <ExternalLink className="h-3.5 w-3.5 text-[#9CA3AF] group-hover:text-[#FF5830]" />
                    ) : (
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#9CA3AF] group-hover:text-[#101010]" />
                    )}
                  </div>
                  <div className="mt-2.5">
                    <p className="text-xs font-bold text-[#101010]">{ws.label}</p>
                    <p className="text-[11px] text-[#7B7E87]">{ws.sub}</p>
                  </div>
                </>
              );

              const tileCls =
                "group rounded-xl border border-[#E5E7EB] bg-white p-3.5 transition hover:border-[#101010]/30 hover:shadow-xs";

              return ws.external ? (
                <a
                  key={ws.href}
                  href={ws.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={tileCls}
                >
                  {inner}
                </a>
              ) : (
                <Link key={ws.href} href={ws.href} className={tileCls}>
                  {inner}
                </Link>
              );
            })}
          </div>

          {/* Overview Graphs Row */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-[#101010]">
                    <TrendingUp className="h-4 w-4 text-[#FF5830]" />
                    7-Day Activity &amp; Revenue Graph
                  </h2>
                  <p className="text-xs text-[#6B7280]">Hover any bar to inspect daily institute performance</p>
                </div>

                <div className="flex flex-wrap gap-1 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-1">
                  {(["revenue", "enrollments", "watch_minutes", "live_classes"] as TrendMetric[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTrendMetric(m)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                        trendMetric === m
                          ? "bg-[#101010] text-white"
                          : "text-[#52545A] hover:text-[#101010]"
                      }`}
                    >
                      {metricConfig[m].label}
                    </button>
                  ))}
                </div>
              </div>

              <InteractiveTrendChart
                points={trendPoints}
                valuePrefix={metricConfig[trendMetric].prefix}
                valueSuffix={metricConfig[trendMetric].suffix}
              />
            </Card>

            <Card className="lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#101010]">Institute Breakdown</h2>
                  <p className="text-xs text-[#6B7280]">Enrollments &amp; course completion share</p>
                </div>
                <Link href="/reports" className="text-xs font-semibold text-[#FF5830] hover:underline">
                  Reports →
                </Link>
              </div>

              <DonutBreakdownChart
                centerValue={data.kpis.active_enrollments + data.kpis.completed_enrollments}
                centerLabel="Enrollments"
                slices={[
                  { label: "Active Learners", value: data.kpis.active_enrollments, color: "#FF5830" },
                  { label: "Completed", value: data.kpis.completed_enrollments, color: "#101010" },
                  { label: "Certificates", value: data.kpis.certificates_issued, color: "#10B981" },
                ]}
              />

              <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-[#E5E7EB] pt-4 text-center">
                <div className="rounded-xl bg-[#FAFAFA] p-2.5">
                  <Users className="mx-auto h-4 w-4 text-[#FF5830]" />
                  <p className="mt-1 text-sm font-bold text-[#101010]">{data.kpis.total_instructors}</p>
                  <p className="text-[11px] text-[#6B7280]">Faculty</p>
                </div>
                <div className="rounded-xl bg-[#FAFAFA] p-2.5">
                  <Award className="mx-auto h-4 w-4 text-[#FF5830]" />
                  <p className="mt-1 text-sm font-bold text-[#101010]">{data.admin_summary.pending_submissions}</p>
                  <p className="text-[11px] text-[#6B7280]">Pending Grade</p>
                </div>
                <div className="rounded-xl bg-[#FAFAFA] p-2.5">
                  <LifeBuoy className="mx-auto h-4 w-4 text-[#FF5830]" />
                  <p className="mt-1 text-sm font-bold text-[#101010]">{data.admin_summary.open_tickets_count}</p>
                  <p className="text-[11px] text-[#6B7280]">Open Tickets</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Course Progress Graph & Operations */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#101010]">Course Completion Graph</h2>
                  <p className="text-xs text-[#6B7280]">Average progress across top courses</p>
                </div>
                <Link href="/courses" className="text-xs font-semibold text-[#FF5830] hover:underline">
                  Manage
                </Link>
              </div>
              {data.active_course_cards.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#7B7E87]">No active courses found.</p>
              ) : (
                <HorizontalBarChart
                  valueSuffix="%"
                  items={data.active_course_cards.map((course, idx) => ({
                    label: course.title,
                    subLabel: `${course.category} · ${course.enrollments_count} students`,
                    value: Math.min(100, Math.max(0, course.progress_percent)),
                    color: idx === 0 ? "#FF5830" : idx === 1 ? "#101010" : "#52545A",
                  }))}
                />
              )}
            </Card>

            <Card className="lg:col-span-7">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#101010]">Upcoming Live Classes</h2>
                    <Link href="/live-classes" className="text-xs font-semibold text-[#FF5830] hover:underline">
                      View all
                    </Link>
                  </div>
                  {data.upcoming_live_classes.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#7B7E87]">No upcoming live classes scheduled.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.upcoming_live_classes.map((session) => (
                        <div
                          key={session.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#101010]">{session.title}</p>
                            <p className="truncate text-[11px] text-[#6B7280]">
                              {session.course?.title || "Course"} · {new Date(session.scheduled_at).toLocaleDateString()}
                            </p>
                          </div>
                          <StatusBadge status={session.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#101010]">Recent Payments</h2>
                    <Link href="/payments" className="text-xs font-semibold text-[#FF5830] hover:underline">
                      View all
                    </Link>
                  </div>
                  {data.recent_payments.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#7B7E87]">No recent payments recorded.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.recent_payments.map((payment) => (
                        <div
                          key={payment.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#101010]">
                              {payment.user?.name || payment.invoice_number}
                            </p>
                            <p className="truncate text-[11px] text-[#6B7280]">
                              {payment.course?.title || payment.subscription?.plan?.name || "LMS"}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-xs font-extrabold tabular-nums text-[#101010]">
                              {payment.currency} {payment.total_amount}
                            </span>
                            <StatusBadge status={payment.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
