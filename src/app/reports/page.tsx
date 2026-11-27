"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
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

export default function ReportsPage() {
  const { notify } = useToast();
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ data: ReportsData }>("/admin/reports");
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

  return (
    <AdminShell title="Reports">
      <PageHeader
        title="Analytics & Reports"
        subtitle="Real-time revenue, enrollment, exam performance, and CSV exports."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => void exportCsv("enrollments")}>
              <Download className="h-3.5 w-3.5" /> Export Enrollments CSV
            </Button>
            <Button size="sm" onClick={() => void exportCsv("payments")}>
              <Download className="h-3.5 w-3.5" /> Export Payments CSV
            </Button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadReports()} />}

      {loading && !data ? (
        <LoadingSkeleton rows={6} />
      ) : data ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="mb-3 text-base font-bold text-[#1C1917]">Revenue by Course</h2>
            {data.revenue_by_course.length === 0 ? (
              <p className="text-sm text-[#8C827C]">No paid course sales yet.</p>
            ) : (
              <div className="space-y-2.5">
                {data.revenue_by_course.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl bg-[#FCF9F6] px-3.5 py-2.5">
                    <div>
                      <p className="text-sm font-semibold text-[#1C1917]">{r.title}</p>
                      <p className="text-xs text-[#6B635E]">{r.sales_count} sales</p>
                    </div>
                    <span className="font-bold text-[#FF6A2B]">${Number(r.revenue).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 text-base font-bold text-[#1C1917]">Instructor Workload</h2>
            {data.instructor_workload.length === 0 ? (
              <p className="text-sm text-[#8C827C]">No instructors found.</p>
            ) : (
              <div className="space-y-2.5">
                {data.instructor_workload.map((i) => (
                  <div key={i.id} className="flex items-center justify-between rounded-xl bg-[#FCF9F6] px-3.5 py-2.5">
                    <div>
                      <p className="text-sm font-semibold text-[#1C1917]">{i.name}</p>
                      <p className="text-xs text-[#6B635E]">{i.email}</p>
                    </div>
                    <span className="text-xs font-semibold text-[#57504B]">
                      {i.instructed_courses_count} courses · {i.instructed_batches_count} batches
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 text-base font-bold text-[#1C1917]">Enrollments by Status</h2>
            <div className="grid grid-cols-2 gap-3">
              {data.enrollment_by_status.map((item) => (
                <div key={item.status} className="rounded-xl bg-[#FCF9F6] p-3">
                  <p className="text-xs uppercase text-[#8C827C]">{item.status}</p>
                  <p className="mt-1 text-xl font-extrabold text-[#1C1917]">{item.count}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 text-base font-bold text-[#1C1917]">Exam Performance</h2>
            {data.exam_performance.length === 0 ? (
              <p className="text-sm text-[#8C827C]">No graded exam attempts yet.</p>
            ) : (
              <div className="space-y-2.5">
                {data.exam_performance.map((ex) => (
                  <div key={ex.id} className="flex items-center justify-between rounded-xl bg-[#FCF9F6] px-3.5 py-2.5">
                    <div>
                      <p className="text-sm font-semibold text-[#1C1917]">{ex.title}</p>
                      <p className="text-xs text-[#6B635E]">
                        {ex.attempts_count} attempts · {ex.passed_count} passed
                      </p>
                    </div>
                    <span className="font-bold text-[#1C1917]">{Number(ex.avg_percentage).toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : null}
    </AdminShell>
  );
}
