"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Send } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { AppNotification, PaginatedResponse } from "@/types/lms";

export default function NotificationsPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<AppNotification[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({
    target_role: "all" as "all" | "student" | "instructor" | "admin",
    title: "",
    message: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<AppNotification>>("/admin/notifications", {
        params: { page, per_page: 20 },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/notifications/broadcast", {
        method: "POST",
        body: JSON.stringify(form),
      });
      notify("success", "Notification dispatched", res.message);
      setModalOpen(false);
      setForm({ target_role: "all", title: "", message: "" });
      await loadData();
    } catch (err) {
      notify("error", "Broadcast failed", err instanceof ApiError ? err.message : "Unable to broadcast.");
    } finally {
      setSending(false);
    }
  };

  const columns: ColumnDef<AppNotification>[] = [
    {
      key: "title",
      header: "Notification",
      render: (n) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{n.title}</p>
          <p className="text-xs text-[#6B635E]">{n.message}</p>
        </div>
      ),
    },
    {
      key: "recipient",
      header: "Recipient",
      render: (n) => (
        <span className="text-xs">
          {n.user?.name || "User"} ({n.user?.role || "—"})
        </span>
      ),
    },
    {
      key: "read",
      header: "Status",
      render: (n) => <StatusBadge status={n.read_at ? "resolved" : "pending"} />,
    },
    {
      key: "created_at",
      header: "Sent",
      render: (n) => <span className="text-xs text-[#6B635E]">{new Date(n.created_at).toLocaleString()}</span>,
    },
  ];

  return (
    <AdminShell title="Notifications">
      <PageHeader
        title="Platform Notifications"
        subtitle="Broadcast real-time notifications across Netcoder roles."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Send className="h-4 w-4" /> Broadcast Notification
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Broadcast Notification">
        <form onSubmit={handleBroadcast} className="space-y-4">
          <FormField label="Target Audience">
            <select
              className={inputCls}
              value={form.target_role}
              onChange={(e) =>
                setForm({ ...form, target_role: e.target.value as "all" | "student" | "instructor" | "admin" })
              }
            >
              <option value="all">All Active Users</option>
              <option value="student">Students Only</option>
              <option value="instructor">Instructors Only</option>
              <option value="admin">Admins Only</option>
            </select>
          </FormField>
          <FormField label="Title">
            <input
              className={inputCls}
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </FormField>
          <FormField label="Message">
            <textarea
              rows={3}
              className={inputCls}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={sending}>
              {sending ? "Sending..." : "Send Broadcast"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
