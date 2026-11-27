"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { AttendanceRecord, Course, PaginatedResponse, User } from "@/types/lms";

export default function AttendancePage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<AttendanceRecord[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    course_id: "",
    student_id: "",
    attendance_date: new Date().toISOString().slice(0, 10),
    status: "present" as "present" | "absent" | "late" | "excused",
    duration_minutes: "60",
    notes: "",
  });

  const loadLookups = useCallback(async () => {
    try {
      const [cRes, sRes] = await Promise.all([
        apiFetch<PaginatedResponse<Course>>("/admin/courses", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<User>>("/admin/students", { params: { per_page: 50 } }),
      ]);
      setCourses(cRes.data || []);
      setStudents(sRes.data || []);
    } catch {
      // Ignore
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<AttendanceRecord>>("/admin/attendance", {
        params: { page, per_page: 20, status: statusFilter },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load attendance.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleMark = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/attendance/bulk", {
        method: "POST",
        body: JSON.stringify({
          course_id: Number(form.course_id),
          attendance_date: form.attendance_date,
          records: [
            {
              student_id: Number(form.student_id),
              status: form.status,
              duration_minutes: Number(form.duration_minutes) || 0,
              notes: form.notes || null,
            },
          ],
        }),
      });
      notify("success", "Attendance recorded");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to record attendance.");
    } finally {
      setSaving(false);
    }
  };

  const quickUpdate = async (row: AttendanceRecord, status: string) => {
    try {
      await apiFetch(`/admin/attendance/${row.id}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      notify("success", "Attendance updated");
      await loadData();
    } catch (err) {
      notify("error", "Update failed", err instanceof ApiError ? err.message : "Unable to update.");
    }
  };

  const columns: ColumnDef<AttendanceRecord>[] = [
    {
      key: "student",
      header: "Student",
      render: (a) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{a.student?.name || `Student #${a.student_id}`}</p>
          <p className="text-xs text-[#6B635E]">{a.student?.email}</p>
        </div>
      ),
    },
    {
      key: "course",
      header: "Course / Session",
      render: (a) => (
        <div>
          <p className="text-sm font-medium">{a.course?.title}</p>
          <p className="text-xs text-[#8C827C]">{a.live_class?.title || a.batch?.name || "General"}</p>
        </div>
      ),
    },
    { key: "date", header: "Date", render: (a) => <span className="text-xs">{a.attendance_date.slice(0, 10)}</span> },
    { key: "status", header: "Status", render: (a) => <StatusBadge status={a.status} /> },
    {
      key: "actions",
      header: "Update",
      className: "text-right",
      render: (a) => (
        <select
          value={a.status}
          onChange={(e) => void quickUpdate(a, e.target.value)}
          className="rounded-lg border border-[#E7DDD5] bg-white px-2.5 py-1 text-xs"
        >
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="late">Late</option>
          <option value="excused">Excused</option>
        </select>
      ),
    },
  ];

  return (
    <AdminShell title="Attendance">
      <PageHeader
        title="Student Attendance"
        subtitle="Track live session attendance and mark daily class presence."
        actions={
          <Button
            onClick={() => {
              setForm({
                course_id: courses[0] ? String(courses[0].id) : "",
                student_id: students[0] ? String(students[0].id) : "",
                attendance_date: new Date().toISOString().slice(0, 10),
                status: "present",
                duration_minutes: "60",
                notes: "",
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Mark Attendance
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        error={error}
        onRetry={() => void loadData()}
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
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="late">Late</option>
            <option value="excused">Excused</option>
          </select>
        }
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Mark Attendance">
        <form onSubmit={handleMark} className="space-y-4">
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
          <FormField label="Student">
            <select
              className={inputCls}
              required
              value={form.student_id}
              onChange={(e) => setForm({ ...form, student_id: e.target.value })}
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.email})
                </option>
              ))}
            </select>
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Date">
              <input
                type="date"
                className={inputCls}
                required
                value={form.attendance_date}
                onChange={(e) => setForm({ ...form, attendance_date: e.target.value })}
              />
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as "present" | "absent" | "late" | "excused" })
                }
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="excused">Excused</option>
              </select>
            </FormField>
            <FormField label="Minutes">
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Attendance"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
