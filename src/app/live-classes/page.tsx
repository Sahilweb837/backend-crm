"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bell, CalendarClock, ExternalLink, Plus, Trash2, VideoOff } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Batch, Course, LiveClass, PaginatedResponse, User } from "@/types/lms";

export default function LiveClassesPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<LiveClass[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [instructors, setInstructors] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    course_id: "",
    batch_id: "",
    instructor_id: "",
    title: "",
    provider: "jitsi" as "jitsi" | "zoom" | "google_meet" | "custom",
    meeting_url: "",
    scheduled_at: "",
    duration_minutes: "60",
    description: "",
  });

  const [rescheduleTarget, setRescheduleTarget] = useState<LiveClass | null>(null);
  const [rescheduleAt, setRescheduleAt] = useState("");

  const loadLookups = useCallback(async () => {
    try {
      const [cRes, bRes, iRes] = await Promise.all([
        apiFetch<PaginatedResponse<Course>>("/admin/courses", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<Batch>>("/admin/batches", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<User>>("/admin/instructors", { params: { per_page: 50 } }),
      ]);
      setCourses(cRes.data || []);
      setBatches(bRes.data || []);
      setInstructors(iRes.data || []);
    } catch {
      // Ignore
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<LiveClass>>("/admin/live-classes", {
        params: { page, per_page: 15, search: search.trim(), status: statusFilter },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load live classes.");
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

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/live-classes", {
        method: "POST",
        body: JSON.stringify({
          course_id: Number(form.course_id),
          batch_id: form.batch_id ? Number(form.batch_id) : null,
          instructor_id: Number(form.instructor_id),
          title: form.title,
          provider: form.provider,
          meeting_url: form.meeting_url.trim() || null,
          scheduled_at: form.scheduled_at,
          duration_minutes: Number(form.duration_minutes) || 60,
          description: form.description || null,
        }),
      });
      notify("success", "Live class scheduled");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Schedule failed", err instanceof ApiError ? err.message : "Unable to schedule.");
    } finally {
      setSaving(false);
    }
  };

  const handleReminder = async (lc: LiveClass) => {
    try {
      const res = await apiFetch<{ message: string }>(`/admin/live-classes/${lc.id}/reminder`, { method: "POST" });
      notify("success", "Reminders sent", res.message);
    } catch (err) {
      notify("error", "Failed", err instanceof ApiError ? err.message : "Unable to send reminders.");
    }
  };

  const handleCancel = async (lc: LiveClass) => {
    if (!window.confirm(`Cancel live class "${lc.title}"?`)) return;
    try {
      await apiFetch(`/admin/live-classes/${lc.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: "Cancelled by administrator" }),
      });
      notify("success", "Live class cancelled");
      await loadData();
    } catch (err) {
      notify("error", "Failed", err instanceof ApiError ? err.message : "Unable to cancel.");
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    try {
      await apiFetch(`/admin/live-classes/${rescheduleTarget.id}/reschedule`, {
        method: "POST",
        body: JSON.stringify({ scheduled_at: rescheduleAt }),
      });
      notify("success", "Live class rescheduled");
      setRescheduleTarget(null);
      await loadData();
    } catch (err) {
      notify("error", "Reschedule failed", err instanceof ApiError ? err.message : "Unable to reschedule.");
    }
  };

  const handleDelete = async (lc: LiveClass) => {
    if (!window.confirm(`Delete live class "${lc.title}"?`)) return;
    try {
      await apiFetch(`/admin/live-classes/${lc.id}`, { method: "DELETE" });
      notify("success", "Live class deleted");
      await loadData();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to delete.");
    }
  };

  const columns: ColumnDef<LiveClass>[] = [
    {
      key: "title",
      header: "Session",
      render: (lc) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{lc.title}</p>
          <p className="text-xs text-[#6B635E]">
            {lc.course?.title} · {lc.instructor?.name} · {lc.provider.toUpperCase()}
          </p>
        </div>
      ),
    },
    {
      key: "scheduled_at",
      header: "Date & Time",
      render: (lc) => (
        <div className="text-xs text-[#57504B]">
          <p>{new Date(lc.scheduled_at).toLocaleString()}</p>
          <p className="text-[#8C827C]">{lc.duration_minutes} min</p>
        </div>
      ),
    },
    {
      key: "meeting",
      header: "Meeting Link",
      render: (lc) => (
        <a
          href={lc.meeting_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6A2B] hover:underline"
        >
          Join URL <ExternalLink className="h-3 w-3" />
        </a>
      ),
    },
    { key: "status", header: "Status", render: (lc) => <StatusBadge status={lc.status} /> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (lc) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="outline" title="Send reminder" onClick={() => void handleReminder(lc)}>
            <Bell className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            title="Reschedule"
            onClick={() => {
              setRescheduleTarget(lc);
              setRescheduleAt(lc.scheduled_at.slice(0, 16));
            }}
          >
            <CalendarClock className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="outline" title="Cancel session" onClick={() => void handleCancel(lc)}>
            <VideoOff className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void handleDelete(lc)}>
            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Live Classes">
      <PageHeader
        title="Live Classes"
        subtitle="Schedule Jitsi, Zoom, or Google Meet sessions and send reminders."
        actions={
          <Button
            onClick={() => {
              setForm({
                course_id: courses[0] ? String(courses[0].id) : "",
                batch_id: "",
                instructor_id: instructors[0] ? String(instructors[0].id) : "",
                title: "",
                provider: "jitsi",
                meeting_url: "",
                scheduled_at: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
                duration_minutes: "60",
                description: "",
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Schedule Class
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
        searchPlaceholder="Search live classes..."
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
            <option value="scheduled">Scheduled</option>
            <option value="live">Live</option>
            <option value="rescheduled">Rescheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        }
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Live Class" size="lg">
        <form onSubmit={handleSchedule} className="space-y-4">
          <FormField label="Session Title">
            <input
              className={inputCls}
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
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
                <option value="">All students</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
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
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Provider">
              <select
                className={inputCls}
                value={form.provider}
                onChange={(e) =>
                  setForm({ ...form, provider: e.target.value as "jitsi" | "zoom" | "google_meet" | "custom" })
                }
              >
                <option value="jitsi">Jitsi (Auto URL)</option>
                <option value="zoom">Zoom</option>
                <option value="google_meet">Google Meet</option>
                <option value="custom">Custom</option>
              </select>
            </FormField>
            <FormField label="Scheduled At">
              <input
                type="datetime-local"
                className={inputCls}
                required
                value={form.scheduled_at}
                onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
              />
            </FormField>
            <FormField label="Duration (min)">
              <input
                type="number"
                min={10}
                className={inputCls}
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Meeting URL (leave empty to auto-generate for Jitsi)">
            <input
              type="url"
              className={inputCls}
              value={form.meeting_url}
              onChange={(e) => setForm({ ...form, meeting_url: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Scheduling..." : "Schedule Class"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Live Class"
      >
        <form onSubmit={handleReschedule} className="space-y-4">
          <FormField label="New Date & Time">
            <input
              type="datetime-local"
              className={inputCls}
              required
              value={rescheduleAt}
              onChange={(e) => setRescheduleAt(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Schedule</Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
