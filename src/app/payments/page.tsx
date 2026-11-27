"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, RotateCcw } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Course, PaginatedResponse, Payment, User } from "@/types/lms";

export default function PaymentsPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<Payment[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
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
    user_id: "",
    course_id: "",
    coupon_code: "",
    payment_method: "card",
    status: "paid",
  });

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
      const res = await apiFetch<PaginatedResponse<Payment>>("/admin/payments", {
        params: { page, per_page: 15, search: search.trim(), status: statusFilter },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load payments.");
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

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/payments", {
        method: "POST",
        body: JSON.stringify({
          user_id: Number(form.user_id),
          course_id: Number(form.course_id),
          coupon_code: form.coupon_code.trim() || null,
          payment_method: form.payment_method,
          status: form.status,
        }),
      });
      notify("success", "Payment recorded");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Record failed", err instanceof ApiError ? err.message : "Unable to record payment.");
    } finally {
      setSaving(false);
    }
  };

  const handleRefund = async (payment: Payment) => {
    if (!window.confirm(`Mark invoice ${payment.invoice_number} as refunded?`)) return;
    try {
      await apiFetch(`/admin/payments/${payment.id}/refund`, { method: "POST" });
      notify("success", "Payment refunded");
      await loadData();
    } catch (err) {
      notify("error", "Refund failed", err instanceof ApiError ? err.message : "Unable to refund.");
    }
  };

  const columns: ColumnDef<Payment>[] = [
    {
      key: "invoice",
      header: "Invoice",
      render: (p) => (
        <div>
          <p className="font-mono text-xs font-bold text-[#1C1917]">{p.invoice_number}</p>
          <p className="text-xs text-[#6B635E]">{p.payment_method.toUpperCase()}</p>
        </div>
      ),
    },
    {
      key: "user",
      header: "Student / Item",
      render: (p) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{p.user?.name}</p>
          <p className="text-xs text-[#6B635E]">
            {p.course?.title || p.subscription?.plan?.name || "LMS Payment"}
          </p>
        </div>
      ),
    },
    {
      key: "total",
      header: "Amount",
      render: (p) => (
        <span className="font-bold">
          {p.currency} {p.total_amount}
        </span>
      ),
    },
    { key: "status", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (p) =>
        p.status === "paid" ? (
          <Button size="sm" variant="outline" onClick={() => void handleRefund(p)}>
            <RotateCcw className="h-3.5 w-3.5" /> Refund
          </Button>
        ) : (
          <span className="text-xs text-[#8C827C]">—</span>
        ),
    },
  ];

  return (
    <AdminShell title="Payments">
      <PageHeader
        title="Payments & Invoices"
        subtitle="Record course checkouts, track revenue, and process refunds."
        actions={
          <Button
            onClick={() => {
              setForm({
                user_id: students[0] ? String(students[0].id) : "",
                course_id: courses[0] ? String(courses[0].id) : "",
                coupon_code: "",
                payment_method: "card",
                status: "paid",
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Record Payment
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
        searchPlaceholder="Search invoice or student..."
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
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="refunded">Refunded</option>
            <option value="failed">Failed</option>
          </select>
        }
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Course Payment">
        <form onSubmit={handleRecord} className="space-y-4">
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
                  {c.title} (${c.price})
                </option>
              ))}
            </select>
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Method">
              <select
                className={inputCls}
                value={form.payment_method}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              >
                <option value="card">Card</option>
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="manual">Manual</option>
              </select>
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
              </select>
            </FormField>
            <FormField label="Coupon Code">
              <input
                className={inputCls}
                value={form.coupon_code}
                onChange={(e) => setForm({ ...form, coupon_code: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Recording..." : "Record Payment"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
