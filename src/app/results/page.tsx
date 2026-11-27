"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { ExamAttempt, PaginatedResponse } from "@/types/lms";

export default function ResultsPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<ExamAttempt[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [gradingTarget, setGradingTarget] = useState<ExamAttempt | null>(null);
  const [marks, setMarks] = useState("");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<ExamAttempt>>("/admin/results", {
        params: { page, per_page: 15, search: search.trim() },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load exam results.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingTarget) return;
    setSaving(true);
    try {
      await apiFetch(`/admin/results/${gradingTarget.id}/grade`, {
        method: "POST",
        body: JSON.stringify({
          obtained_marks: Number(marks),
          remarks: remarks || null,
          publish: true,
        }),
      });
      notify("success", "Result graded & published");
      setGradingTarget(null);
      await loadData();
    } catch (err) {
      notify("error", "Grade failed", err instanceof ApiError ? err.message : "Unable to grade attempt.");
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnDef<ExamAttempt>[] = [
    {
      key: "student",
      header: "Student",
      render: (r) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{r.student?.name}</p>
          <p className="text-xs text-[#6B635E]">{r.student?.email}</p>
        </div>
      ),
    },
    {
      key: "exam",
      header: "Exam",
      render: (r) => (
        <div>
          <p className="font-medium text-[#1C1917]">{r.exam?.title}</p>
          <p className="text-xs text-[#8C827C]">{r.exam?.course?.title}</p>
        </div>
      ),
    },
    {
      key: "score",
      header: "Score",
      render: (r) => (
        <span className="font-semibold">
          {r.obtained_marks} / {r.total_marks} ({r.percentage}%)
        </span>
      ),
    },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (r) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setGradingTarget(r);
            setMarks(String(r.obtained_marks));
            setRemarks(r.remarks || "");
          }}
        >
          Grade
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Results">
      <PageHeader title="Exam Results" subtitle="Review student exam attempts, scores, and publish grades." />

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        error={error}
        onRetry={() => void loadData()}
        search={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search student results..."
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal
        open={Boolean(gradingTarget)}
        onClose={() => setGradingTarget(null)}
        title={gradingTarget ? `Grade — ${gradingTarget.student?.name}` : "Grade Attempt"}
      >
        <form onSubmit={handleGrade} className="space-y-4">
          <FormField label={`Obtained Marks (max ${gradingTarget?.total_marks ?? 100})`}>
            <input
              type="number"
              step="0.5"
              min="0"
              max={gradingTarget?.total_marks ?? 100}
              className={inputCls}
              required
              value={marks}
              onChange={(e) => setMarks(e.target.value)}
            />
          </FormField>
          <FormField label="Remarks">
            <textarea rows={3} className={inputCls} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setGradingTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Publish Grade"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
