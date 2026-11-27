"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2, UserPlus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Batch, Course, PaginatedResponse, User } from "@/types/lms";

export default function BatchesPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<Batch[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [instructors, setInstructors] = useState<User[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Batch | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    course_id: "",
    instructor_id: "",
    name: "",
    code: "",
    start_date: "",
    end_date: "",
    schedule_summary: "",
    max_students: "50",
    status: "active" as "upcoming" | "active" | "completed" | "cancelled",
  });

  const [enrollBatch, setEnrollBatch] = useState<Batch | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const loadLookups = useCallback(async () => {
    try {
      const [cRes, iRes, sRes] = await Promise.all([
        apiFetch<PaginatedResponse<Course>>("/admin/courses", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<User>>("/admin/instructors", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<User>>("/admin/students", { params: { per_page: 50 } }),
      ]);
      setCourses(cRes.data || []);
      setInstructors(iRes.data || []);
      setStudents(sRes.data || []);
    } catch {
      // Ignore
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<Batch>>("/admin/batches", {
        params: { page, per_page: 15, search: search.trim() },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load batches.");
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

  const openCreate = () => {
    setEditing(null);
    setForm({
      course_id: courses[0] ? String(courses[0].id) : "",
      instructor_id: instructors[0] ? String(instructors[0].id) : "",
      name: "",
      code: "",
      start_date: new Date().toISOString().slice(0, 10),
      end_date: "",
      schedule_summary: "Mon / Wed / Fri 7:00 PM",
      max_students: "50",
      status: "active",
    });
    setModalOpen(true);
  };

  const openEdit = (batch: Batch) => {
    setEditing(batch);
    setForm({
      course_id: String(batch.course_id),
      instructor_id: String(batch.instructor_id),
      name: batch.name,
      code: batch.code,
      start_date: batch.start_date.slice(0, 10),
      end_date: batch.end_date ? batch.end_date.slice(0, 10) : "",
      schedule_summary: batch.schedule_summary || "",
      max_students: String(batch.max_students),
      status: batch.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        course_id: Number(form.course_id),
        instructor_id: Number(form.instructor_id),
        name: form.name,
        code: form.code.trim() || undefined,
        start_date: form.start_date,
        end_date: form.end_date || null,
        schedule_summary: form.schedule_summary || null,
        max_students: Number(form.max_students) || 50,
        status: form.status,
      };
      if (editing) {
        await apiFetch(`/admin/batches/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) });
        notify("success", "Batch updated");
      } else {
        await apiFetch("/admin/batches", { method: "POST", body: JSON.stringify(payload) });
        notify("success", "Batch created");
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save batch.");
    } finally {
      setSaving(false);
    }
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollBatch || !selectedStudentId) return;
    try {
      await apiFetch(`/admin/batches/${enrollBatch.id}/enroll`, {
        method: "POST",
        body: JSON.stringify({ student_id: Number(selectedStudentId) }),
      });
      notify("success", "Student added to batch");
      setEnrollBatch(null);
      await loadData();
    } catch (err) {
      notify("error", "Enroll failed", err instanceof ApiError ? err.message : "Unable to enroll student.");
    }
  };

  const handleDelete = async (batch: Batch) => {
    if (!window.confirm(`Delete batch "${batch.name}"?`)) return;
    try {
      await apiFetch(`/admin/batches/${batch.id}`, { method: "DELETE" });
      notify("success", "Batch deleted");
      await loadData();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to delete batch.");
    }
  };

  const columns: ColumnDef<Batch>[] = [
    {
      key: "name",
      header: "Cohort / Batch",
      render: (b) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{b.name}</p>
          <p className="font-mono text-xs text-[#6B635E]">
            {b.code} · {b.course?.title || "Course"}
          </p>
        </div>
      ),
    },
    {
      key: "instructor",
      header: "Instructor",
      render: (b) => <span className="text-xs text-[#57504B]">{b.instructor?.name || "—"}</span>,
    },
    {
      key: "dates",
      header: "Schedule",
      render: (b) => (
        <div className="text-xs text-[#57504B]">
          <p>{b.start_date.slice(0, 10)}</p>
          {b.schedule_summary && <p className="text-[#8C827C]">{b.schedule_summary}</p>}
        </div>
      ),
    },
    {
      key: "capacity",
      header: "Students",
      render: (b) => (
        <span className="text-xs font-medium">
          {b.enrollments_count ?? 0} / {b.max_students}
        </span>
      ),
    },
    { key: "status", header: "Status", render: (b) => <StatusBadge status={b.status} /> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (b) => (
        <div className="flex justify-end gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEnrollBatch(b);
              setSelectedStudentId(students[0] ? String(students[0].id) : "");
            }}
          >
            <UserPlus className="h-3.5 w-3.5" /> Enroll
          </Button>
          <Button size="sm" variant="outline" onClick={() => openEdit(b)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void handleDelete(b)}>
            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Batches">
      <PageHeader
        title="Cohorts & Batches"
        subtitle="Schedule course batches, assign instructors, and enroll learners."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> New Batch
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
        searchPlaceholder="Search batches or codes..."
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Batch" : "Create Batch"}>
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Batch Name">
            <input
              className={inputCls}
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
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
            <FormField label="Instructor">
              <select
                className={inputCls}
                required
                value={form.instructor_id}
                onChange={(e) => setForm({ ...form, instructor_id: e.target.value })}
              >
                <option value="">Select instructor</option>
                {instructors.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Start Date">
              <input
                type="date"
                className={inputCls}
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              />
            </FormField>
            <FormField label="End Date">
              <input
                type="date"
                className={inputCls}
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Code (optional)">
              <input
                className={inputCls}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="Auto-generated"
              />
            </FormField>
            <FormField label="Max Students">
              <input
                type="number"
                min={1}
                className={inputCls}
                value={form.max_students}
                onChange={(e) => setForm({ ...form, max_students: e.target.value })}
              />
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as "upcoming" | "active" | "completed" | "cancelled" })
                }
              >
                <option value="upcoming">Upcoming</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </FormField>
          </div>
          <FormField label="Schedule Summary">
            <input
              className={inputCls}
              value={form.schedule_summary}
              onChange={(e) => setForm({ ...form, schedule_summary: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save Batch" : "Create Batch"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(enrollBatch)}
        onClose={() => setEnrollBatch(null)}
        title={enrollBatch ? `Enroll Student — ${enrollBatch.name}` : "Enroll Student"}
      >
        <form onSubmit={handleEnroll} className="space-y-4">
          <FormField label="Select Student">
            <select
              className={inputCls}
              required
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
            >
              <option value="">Choose student...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.email})
                </option>
              ))}
            </select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEnrollBatch(null)}>
              Cancel
            </Button>
            <Button type="submit">Enroll in Batch</Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
