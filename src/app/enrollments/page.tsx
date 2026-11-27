"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Batch, Course, Enrollment, PaginatedResponse, User } from "@/types/lms";

export default function EnrollmentsPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ user_id: "", course_id: "", batch_id: "" });

  const loadLookups = useCallback(async () => {
    try {
      const [sRes, cRes, bRes] = await Promise.all([
        apiFetch<PaginatedResponse<User>>("/admin/students", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<Course>>("/admin/courses", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<Batch>>("/admin/batches", { params: { per_page: 50 } }),
      ]);
      setStudents(sRes.data || []);
      setCourses(cRes.data || []);
      setBatches(bRes.data || []);
    } catch {
      // Ignore
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<Enrollment>>("/admin/enrollments", {
        params: { page, per_page: 15, search: search.trim(), status: statusFilter },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load enrollments.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/enrollments", {
        method: "POST",
        body: JSON.stringify({
          user_id: Number(form.user_id),
          course_id: Number(form.course_id),
          batch_id: form.batch_id ? Number(form.batch_id) : null,
        }),
      });
      notify("success", "Student enrolled");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Enroll failed", err instanceof ApiError ? err.message : "Unable to enroll student.");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (row: Enrollment, status: string) => {
    try {
      await apiFetch(`/admin/enrollments/${row.id}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      notify("success", "Enrollment updated");
      await loadData();
    } catch (err) {
      notify("error", "Update failed", err instanceof ApiError ? err.message : "Unable to update.");
    }
  };

  const handleDelete = async (row: Enrollment) => {
    if (!window.confirm(`Remove enrollment for ${row.student?.name || "student"}?`)) return;
    try {
      await apiFetch(`/admin/enrollments/${row.id}`, { method: "DELETE" });
      notify("success", "Enrollment removed");
      await loadData();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to remove.");
    }
  };

  const columns: ColumnDef<Enrollment>[] = [
    {
      key: "student",
      header: "Student",
      render: (e) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{e.student?.name || `User #${e.user_id}`}</p>
          <p className="text-xs text-[#6B635E]">{e.student?.email}</p>
        </div>
      ),
    },
    {
      key: "course",
      header: "Course / Batch",
      render: (e) => (
        <div>
          <p className="font-medium text-[#1C1917]">{e.course?.title || `Course #${e.course_id}`}</p>
          <p className="text-xs text-[#8C827C]">{e.batch?.name || "Self-Paced"}</p>
        </div>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (e) => <span className="font-semibold">{e.progress_percent}%</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (e) => <StatusBadge status={e.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (e) => (
        <div className="flex items-center justify-end gap-1.5">
          <select
            value={e.status}
            onChange={(ev) => void updateStatus(e, ev.target.value)}
            className="rounded-lg border border-[#E7DDD5] bg-white px-2 py-1 text-xs"
          >
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="paused">Paused</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Button size="sm" variant="ghost" onClick={() => void handleDelete(e)}>
            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Enrollments">
      <PageHeader
        title="Course Enrollments"
        subtitle="Track learner progress, assign cohorts, and manage enrollment status."
        actions={
          <Button
            onClick={() => {
              setForm({
                user_id: students[0] ? String(students[0].id) : "",
                course_id: courses[0] ? String(courses[0].id) : "",
                batch_id: "",
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Enroll Student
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
        searchPlaceholder="Search student or course..."
        filters={
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="rounded-xl border border-[#E7DDD5] bg-[#FCF9F6] px-3 py-2 text-sm text-[#1C1917]"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="paused">Paused</option>
            <option value="cancelled">Cancelled</option>
          </select>
        }
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Enroll Student in Course">
        <form onSubmit={handleEnroll} className="space-y-4">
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
          <FormField label="Batch (optional)">
            <select
              className={inputCls}
              value={form.batch_id}
              onChange={(e) => setForm({ ...form, batch_id: e.target.value })}
            >
              <option value="">Self-Paced (No batch)</option>
              {batches
                .filter((b) => !form.course_id || String(b.course_id) === form.course_id)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
            </select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Enrolling..." : "Enroll Student"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
