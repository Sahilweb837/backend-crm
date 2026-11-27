"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Award, Ban, Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Certificate, Course, PaginatedResponse, User } from "@/types/lms";

export default function CertificatesPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<Certificate[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ user_id: "", course_id: "", grade: "A", score_percent: "95" });

  const loadLookups = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        apiFetch<PaginatedResponse<User>>("/admin/students", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<Course>>("/admin/courses", { params: { per_page: 50 } }),
      ]);
      setStudents(sRes.data || []);
      setCourses(cRes.data || []);
    } catch {
      // Ignore
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<Certificate>>("/admin/certificates", {
        params: { page, per_page: 15, search: search.trim() },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load certificates.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/certificates/issue", {
        method: "POST",
        body: JSON.stringify({
          user_id: Number(form.user_id),
          course_id: Number(form.course_id),
          grade: form.grade || null,
          score_percent: form.score_percent ? Number(form.score_percent) : null,
        }),
      });
      notify("success", "Certificate issued");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Issue failed", err instanceof ApiError ? err.message : "Unable to issue certificate.");
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (cert: Certificate) => {
    if (!window.confirm(`Revoke certificate ${cert.certificate_number}?`)) return;
    try {
      await apiFetch(`/admin/certificates/${cert.id}/revoke`, {
        method: "POST",
        body: JSON.stringify({ reason: "Revoked by administrator" }),
      });
      notify("success", "Certificate revoked");
      await loadData();
    } catch (err) {
      notify("error", "Revoke failed", err instanceof ApiError ? err.message : "Unable to revoke.");
    }
  };

  const columns: ColumnDef<Certificate>[] = [
    {
      key: "cert",
      header: "Certificate",
      render: (c) => (
        <div className="flex items-center gap-2.5">
          <Award className="h-4 w-4 text-[#FF6A2B]" />
          <div>
            <p className="font-mono text-xs font-bold text-[#1C1917]">{c.certificate_number}</p>
            <p className="font-mono text-[11px] text-[#8C827C]">Code: {c.verification_code}</p>
          </div>
        </div>
      ),
    },
    {
      key: "student",
      header: "Recipient",
      render: (c) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{c.student?.name}</p>
          <p className="text-xs text-[#6B635E]">{c.course?.title}</p>
        </div>
      ),
    },
    {
      key: "grade",
      header: "Grade",
      render: (c) => (
        <span className="text-xs font-semibold">
          {c.grade || "Pass"} {c.score_percent ? `(${c.score_percent}%)` : ""}
        </span>
      ),
    },
    { key: "status", header: "Status", render: (c) => <StatusBadge status={c.status} /> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (c) =>
        c.status === "issued" ? (
          <Button size="sm" variant="outline" onClick={() => void handleRevoke(c)}>
            <Ban className="h-3.5 w-3.5 text-rose-600" /> Revoke
          </Button>
        ) : (
          <span className="text-xs text-[#8C827C]">Revoked</span>
        ),
    },
  ];

  return (
    <AdminShell title="Certificates">
      <PageHeader
        title="Certificates"
        subtitle="Issue verifiable Netcoder course completion certificates."
        actions={
          <Button
            onClick={() => {
              setForm({
                user_id: students[0] ? String(students[0].id) : "",
                course_id: courses[0] ? String(courses[0].id) : "",
                grade: "A",
                score_percent: "95",
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Issue Certificate
          </Button>
        }
      />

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
        searchPlaceholder="Search certificate or student..."
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Issue Certificate">
        <form onSubmit={handleIssue} className="space-y-4">
          <FormField label="Student">
            <select
              className={inputCls}
              required
              value={form.user_id}
              onChange={(e) => setForm({ ...form, user_id: e.target.value })}
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.email})
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Course">
            <select
              className={inputCls}
              required
              value={form.course_id}
              onChange={(e) => setForm({ ...form, course_id: e.target.value })}
            >
              <option value="">Select course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Grade">
              <input className={inputCls} value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} />
            </FormField>
            <FormField label="Score %">
              <input
                type="number"
                min={0}
                max={100}
                className={inputCls}
                value={form.score_percent}
                onChange={(e) => setForm({ ...form, score_percent: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Issuing..." : "Issue Certificate"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
