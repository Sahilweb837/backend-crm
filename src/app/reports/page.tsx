"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BarChart3, Download, RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DonutBreakdownChart, HorizontalBarChart } from "@/components/charts/AnalyticsCharts";
import { Button, Card, ErrorBanner, LoadingSkeleton, PageHeader } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiDownloadCsv, apiFetch, ApiError } from "@/lib/api";

interface ReportsData {
  revenue_by_course: Array<{ id: number; title: string; sales_count: number; revenue: string | number }>;
  enrollment_by_status: Array<{ status: string; count: number }>;
  attendance_stats: Array<{ status: string; count: number }>;
  exam_performance: Array<{
    id: number;
    title: string;
    attempts_count: number;
    avg_percentage: string | number;
    passed_count: number;
  }>;
  instructor_workload: Array<{
    id: number;
    name: string;
    email: string;
    instructed_courses_count: number;
    instructed_batches_count: number;
  }>;
}

const STATUS_COLORS = ["#FF5830", "#101010", "#10B981", "#6366F1", "#F59E0B", "#6B7280"];

export default function ReportsPage() {
  const { notify } = useToast();
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ data: ReportsData }>("/admin/reports", { noCache: true });
      setData(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const exportCsv = async (type: "enrollments" | "payments") => {
    try {
      await apiDownloadCsv(`/admin/reports/export?type=${type}`, `netcoder-${type}.csv`);
      notify("success", "Export downloaded", `netcoder-${type}.csv ready.`);
    } catch (err) {
      notify("error", "Export failed", err instanceof ApiError ? err.message : "Unable to export CSV.");
    }
  };

  const totalEnrollments =
    data?.enrollment_by_status.reduce((sum, item) => sum + Number(item.count || 0), 0) ?? 0;

  return (
    <AdminShell title="Analytics & Reports">
      <PageHeader
        title="Analytics & Reports"
        subtitle="Dedicated visual graphs for course revenue, enrollments, attendance, exam scores & CSV exports."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void loadReports()} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={() => void exportCsv("enrollments")}>
              <Download className="h-3.5 w-3.5" /> Enrollments CSV
            </Button>
            <Button size="sm" onClick={() => void exportCsv("payments")}>
              <Download className="h-3.5 w-3.5" /> Payments CSV
            </Button>
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadReports()} />}

      {loading && !data ? (
        <LoadingSkeleton rows={6} />
      ) : data ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#101010]">Revenue by Course</h2>
                <p className="text-xs text-[#6B7280]">Proportional sales &amp; revenue chart</p>
              </div>
              <BarChart3 className="h-4 w-4 text-[#FF5830]" />
            </div>
            {data.revenue_by_course.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#7B7E87]">No paid course sales yet.</p>
            ) : (
              <HorizontalBarChart
                valuePrefix="₹"
                items={data.revenue_by_course.map((r, idx) => ({
                  label: r.title,
                  subLabel: `${r.sales_count} sales`,
                  value: Number(r.revenue || 0),
                  color: idx === 0 ? "#FF5830" : "#101010",
                }))}
              />
            )}
          </Card>

          <Card>
            <div className="mb-4">
              <h2 className="text-base font-bold text-[#101010]">Enrollments Breakdown</h2>
              <p className="text-xs text-[#6B7280]">Distribution across enrollment statuses</p>
            </div>
            {data.enrollment_by_status.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#7B7E87]">No enrollments recorded yet.</p>
            ) : (
              <DonutBreakdownChart
                centerValue={totalEnrollments}
                centerLabel="Total"
                slices={data.enrollment_by_status.map((item, idx) => ({
                  label: item.status,
                  value: Number(item.count || 0),
                  color: STATUS_COLORS[idx % STATUS_COLORS.length],
                }))}
              />
            )}
          </Card>

          <Card>
            <div className="mb-4">
              <h2 className="text-base font-bold text-[#101010]">Exam Performance Graph</h2>
              <p className="text-xs text-[#6B7280]">Average percentage score &amp; pass count</p>
            </div>
            {data.exam_performance.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#7B7E87]">No graded exam attempts yet.</p>
            ) : (
              <HorizontalBarChart
                valueSuffix="%"
                items={data.exam_performance.map((ex, idx) => ({
                  label: ex.title,
                  subLabel: `${ex.attempts_count} attempts · ${ex.passed_count} passed`,
                  value: Math.round(Number(ex.avg_percentage || 0) * 10) / 10,
                  color: idx % 2 === 0 ? "#FF5830" : "#101010",
                }))}
              />
            )}
          </Card>

          <Card>
            <div className="mb-4">
              <h2 className="text-base font-bold text-[#101010]">Attendance &amp; Instructor Workload</h2>
              <p className="text-xs text-[#6B7280]">Class attendance stats &amp; faculty distribution</p>
            </div>
            {data.attendance_stats.length > 0 && (
              <div className="mb-5">
                <HorizontalBarChart
                  items={data.attendance_stats.map((a, idx) => ({
                    label: a.status.replace(/_/g, " ").toUpperCase(),
                    value: Number(a.count || 0),
                    color: STATUS_COLORS[idx % STATUS_COLORS.length],
                  }))}
                />
              </div>
            )}
            <div className="space-y-2 border-t border-[#F0F1F3] pt-4">
              {data.instructor_workload.length === 0 ? (
                <p className="text-xs text-[#7B7E87]">No instructors found.</p>
              ) : (
                data.instructor_workload.map((i) => (
                  <div
                    key={i.id}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#101010]">{i.name}</p>
                      <p className="text-[#6B7280]">{i.email}</p>
                    </div>
                    <span className="rounded-md bg-white px-2.5 py-1 font-bold text-[#101010] border border-[#E5E7EB]">
                      {i.instructed_courses_count} courses · {i.instructed_batches_count} batches
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      ) : null}
    </AdminShell>
  );
}
