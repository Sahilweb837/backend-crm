"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Announcement, PaginatedResponse } from "@/types/lms";

export default function AnnouncementsPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<Announcement[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    target_role: "all" as "all" | "student" | "instructor" | "admin",
    title: "",
    content: "",
    priority: "normal" as "normal" | "important" | "urgent",
    is_pinned: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<Announcement>>("/admin/announcements", {
        params: { page, per_page: 15 },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load announcements.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/announcements", {
        method: "POST",
        body: JSON.stringify(form),
      });
      notify("success", "Announcement published");
      setModalOpen(false);
      setForm({ target_role: "all", title: "", content: "", priority: "normal", is_pinned: false });
      await loadData();
    } catch (err) {
      notify("error", "Publish failed", err instanceof ApiError ? err.message : "Unable to publish.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a: Announcement) => {
    if (!window.confirm(`Delete announcement "${a.title}"?`)) return;
    try {
      await apiFetch(`/admin/announcements/${a.id}`, { method: "DELETE" });
      notify("success", "Announcement deleted");
      await loadData();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to delete.");
    }
  };

  const columns: ColumnDef<Announcement>[] = [
    {
      key: "title",
      header: "Announcement",
      render: (a) => (
        <div>
          <p className="font-semibold text-[#1C1917]">
            {a.is_pinned ? "📌 " : ""}
            {a.title}
          </p>
          <p className="line-clamp-2 text-xs text-[#6B635E]">{a.content}</p>
        </div>
      ),
    },
    { key: "target_role", header: "Audience", render: (a) => <span className="text-xs uppercase">{a.target_role}</span> },
    { key: "priority", header: "Priority", render: (a) => <StatusBadge status={a.priority} /> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (a) => (
        <Button size="sm" variant="ghost" onClick={() => void handleDelete(a)}>
          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Announcements">
      <PageHeader
        title="Announcements"
        subtitle="Publish pinned notices and cohort announcements."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Announcement
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        error={error}
        onRetry={() => void loadData()}
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Publish Announcement">
        <form onSubmit={handlePublish} className="space-y-4">
          <FormField label="Title">
            <input
              className={inputCls}
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Target Role">
              <select
                className={inputCls}
                value={form.target_role}
                onChange={(e) =>
                  setForm({ ...form, target_role: e.target.value as "all" | "student" | "instructor" | "admin" })
                }
              >
                <option value="all">All Users</option>
                <option value="student">Students</option>
                <option value="instructor">Instructors</option>
                <option value="admin">Admins</option>
              </select>
            </FormField>
            <FormField label="Priority">
              <select
                className={inputCls}
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as "normal" | "important" | "urgent" })}
              >
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </FormField>
          </div>
          <FormField label="Content">
            <textarea
              rows={4}
              className={inputCls}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </FormField>
          <label className="flex items-center gap-2 text-sm text-[#1C1917]">
            <input
              type="checkbox"
              checked={form.is_pinned}
              onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
            />
            Pin announcement to top
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Publishing..." : "Publish"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
