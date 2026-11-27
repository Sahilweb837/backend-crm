"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MessageSquare, Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { PaginatedResponse, SupportTicket } from "@/types/lms";

export default function SupportTicketsPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<SupportTicket[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newForm, setNewForm] = useState({ subject: "", category: "general", priority: "medium", message: "" });
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<SupportTicket>>("/support-tickets", {
        params: { page, per_page: 15, status: statusFilter },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load support tickets.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openTicket = async (t: SupportTicket) => {
    try {
      const res = await apiFetch<{ data: SupportTicket }>(`/support-tickets/${t.id}`);
      setActiveTicket(res.data);
      setReplyText("");
    } catch (err) {
      notify("error", "Load failed", err instanceof ApiError ? err.message : "Unable to load ticket.");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/support-tickets", { method: "POST", body: JSON.stringify(newForm) });
      notify("success", "Ticket created");
      setCreateOpen(false);
      setNewForm({ subject: "", category: "general", priority: "medium", message: "" });
      await loadData();
    } catch (err) {
      notify("error", "Failed", err instanceof ApiError ? err.message : "Unable to create ticket.");
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    try {
      await apiFetch(`/support-tickets/${activeTicket.id}/reply`, {
        method: "POST",
        body: JSON.stringify({ message: replyText.trim() }),
      });
      notify("success", "Reply sent");
      await openTicket(activeTicket);
      await loadData();
    } catch (err) {
      notify("error", "Reply failed", err instanceof ApiError ? err.message : "Unable to reply.");
    }
  };

  const updateStatus = async (ticketId: number, status: string) => {
    try {
      await apiFetch(`/admin/support-tickets/${ticketId}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      notify("success", "Ticket status updated");
      await loadData();
      if (activeTicket && activeTicket.id === ticketId) {
        await openTicket(activeTicket);
      }
    } catch (err) {
      notify("error", "Update failed", err instanceof ApiError ? err.message : "Unable to update status.");
    }
  };

  const columns: ColumnDef<SupportTicket>[] = [
    {
      key: "ticket",
      header: "Ticket",
      render: (t) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{t.subject}</p>
          <p className="font-mono text-xs text-[#6B635E]">
            {t.ticket_number} · {t.user?.name}
          </p>
        </div>
      ),
    },
    { key: "priority", header: "Priority", render: (t) => <StatusBadge status={t.priority} /> },
    { key: "status", header: "Status", render: (t) => <StatusBadge status={t.status} /> },
    { key: "replies", header: "Replies", render: (t) => <span>{t.replies_count ?? 0}</span> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (t) => (
        <div className="flex justify-end gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => void openTicket(t)}>
            <MessageSquare className="h-3.5 w-3.5" /> Open
          </Button>
          <select
            value={t.status}
            onChange={(e) => void updateStatus(t.id, e.target.value)}
            className="rounded-lg border border-[#E7DDD5] bg-white px-2 py-1 text-xs"
          >
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Support Tickets">
      <PageHeader
        title="Support Tickets"
        subtitle="Respond to learner inquiries and manage ticket resolution."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New Ticket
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
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        }
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Support Ticket">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Subject">
            <input
              className={inputCls}
              required
              value={newForm.subject}
              onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })}
            />
          </FormField>
          <FormField label="Message">
            <textarea
              rows={3}
              className={inputCls}
              required
              value={newForm.message}
              onChange={(e) => setNewForm({ ...newForm, message: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Submit Ticket</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(activeTicket)}
        onClose={() => setActiveTicket(null)}
        title={activeTicket ? `${activeTicket.ticket_number} — ${activeTicket.subject}` : "Ticket"}
        size="lg"
      >
        {activeTicket && (
          <div className="space-y-4">
            <div className="max-h-72 space-y-2.5 overflow-y-auto">
              {(activeTicket.replies || []).map((r) => (
                <div key={r.id} className="rounded-xl border border-[#EFE7E0] bg-[#FCF9F6] p-3">
                  <div className="flex justify-between text-xs text-[#6B635E]">
                    <strong>{r.user?.name || "User"}</strong>
                    <span>{new Date(r.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#1C1917]">{r.message}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleReply} className="space-y-2 border-t border-[#F3ECE6] pt-3">
              <textarea
                rows={3}
                className={inputCls}
                placeholder="Write your reply..."
                required
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
              <div className="flex justify-end">
                <Button type="submit">Send Reply</Button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
