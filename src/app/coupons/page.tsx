"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Power, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Coupon, PaginatedResponse } from "@/types/lms";

export default function CouponsPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<Coupon[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: "",
    description: "",
    discount_type: "percentage" as "percentage" | "fixed",
    discount_value: "20",
    usage_limit: "100",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<Coupon>>("/admin/coupons", {
        params: { page, per_page: 20, search: search.trim() },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load coupons.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: form.code.trim().toUpperCase(),
          description: form.description || null,
          discount_type: form.discount_type,
          discount_value: Number(form.discount_value),
          usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
        }),
      });
      notify("success", "Coupon created");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to create coupon.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (coupon: Coupon) => {
    try {
      await apiFetch(`/admin/coupons/${coupon.id}/toggle`, { method: "POST" });
      notify("success", "Coupon status updated");
      await loadData();
    } catch (err) {
      notify("error", "Toggle failed", err instanceof ApiError ? err.message : "Unable to update.");
    }
  };

  const handleDelete = async (coupon: Coupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      await apiFetch(`/admin/coupons/${coupon.id}`, { method: "DELETE" });
      notify("success", "Coupon deleted");
      await loadData();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to delete.");
    }
  };

  const columns: ColumnDef<Coupon>[] = [
    {
      key: "code",
      header: "Code",
      render: (c) => (
        <div>
          <p className="font-mono font-bold text-[#FF6A2B]">{c.code}</p>
          <p className="text-xs text-[#6B635E]">{c.description || "Promo code"}</p>
        </div>
      ),
    },
    {
      key: "discount",
      header: "Discount",
      render: (c) => (
        <span className="font-semibold">
          {c.discount_type === "percentage" ? `${c.discount_value}%` : `$${c.discount_value}`}
        </span>
      ),
    },
    {
      key: "usage",
      header: "Usage",
      render: (c) => (
        <span className="text-xs">
          {c.used_count} / {c.usage_limit ?? "∞"}
        </span>
      ),
    },
    { key: "status", header: "Status", render: (c) => <StatusBadge status={c.is_active ? "active" : "paused"} /> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (c) => (
        <div className="flex justify-end gap-1.5">
          <Button size="sm" variant="outline" onClick={() => void handleToggle(c)}>
            <Power className="h-3.5 w-3.5" /> {c.is_active ? "Disable" : "Enable"}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void handleDelete(c)}>
            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Coupons">
      <PageHeader
        title="Promo Coupons"
        subtitle="Create discount codes for Netcoder course checkouts."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Coupon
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
        searchPlaceholder="Search coupon code..."
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Coupon">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Coupon Code">
            <input
              className={inputCls}
              required
              placeholder="NETCODER25"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Type">
              <select
                className={inputCls}
                value={form.discount_type}
                onChange={(e) => setForm({ ...form, discount_type: e.target.value as "percentage" | "fixed" })}
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed ($)</option>
              </select>
            </FormField>
            <FormField label="Value">
              <input
                type="number"
                step="0.01"
                min="0.01"
                className={inputCls}
                required
                value={form.discount_value}
                onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
              />
            </FormField>
            <FormField label="Usage Limit">
              <input
                type="number"
                min="1"
                className={inputCls}
                value={form.usage_limit}
                onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Description">
            <input
              className={inputCls}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Create Coupon"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
