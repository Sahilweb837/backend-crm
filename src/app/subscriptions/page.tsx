"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, XCircle } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, Card, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { PaginatedResponse, Subscription, SubscriptionPlan } from "@/types/lms";

export default function SubscriptionsPage() {
  const { notify } = useToast();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [rows, setRows] = useState<Subscription[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [planForm, setPlanForm] = useState({
    name: "",
    description: "",
    price: "29",
    billing_cycle: "monthly" as "monthly" | "quarterly" | "yearly" | "lifetime",
    trial_days: "7",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, sRes] = await Promise.all([
        apiFetch<{ data: SubscriptionPlan[] }>("/admin/subscription-plans"),
        apiFetch<PaginatedResponse<Subscription>>("/admin/subscriptions", { params: { page, per_page: 15 } }),
      ]);
      setPlans(pRes.data || []);
      setRows(sRes.data);
      setLastPage(sRes.last_page);
      setTotal(sRes.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load subscriptions.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/subscription-plans", {
        method: "POST",
        body: JSON.stringify({
          name: planForm.name,
          description: planForm.description || null,
          price: Number(planForm.price) || 0,
          billing_cycle: planForm.billing_cycle,
          trial_days: Number(planForm.trial_days) || 0,
        }),
      });
      notify("success", "Subscription plan created");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to create plan.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (sub: Subscription) => {
    if (!window.confirm(`Cancel subscription for ${sub.user?.name}?`)) return;
    try {
      await apiFetch(`/admin/subscriptions/${sub.id}/cancel`, { method: "POST" });
      notify("success", "Subscription cancelled");
      await loadData();
    } catch (err) {
      notify("error", "Cancel failed", err instanceof ApiError ? err.message : "Unable to cancel.");
    }
  };

  const columns: ColumnDef<Subscription>[] = [
    {
      key: "user",
      header: "Subscriber",
      render: (s) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{s.user?.name}</p>
          <p className="text-xs text-[#6B635E]">{s.user?.email}</p>
        </div>
      ),
    },
    {
      key: "plan",
      header: "Plan",
      render: (s) => (
        <span className="text-sm font-medium">
          {s.plan?.name} (${s.plan?.price}/{s.plan?.billing_cycle})
        </span>
      ),
    },
    { key: "status", header: "Status", render: (s) => <StatusBadge status={s.status} /> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (s) =>
        s.status === "active" ? (
          <Button size="sm" variant="outline" onClick={() => void handleCancel(s)}>
            <XCircle className="h-3.5 w-3.5 text-rose-600" /> Cancel
          </Button>
        ) : (
          <span className="text-xs text-[#8C827C]">—</span>
        ),
    },
  ];

  return (
    <AdminShell title="Subscriptions">
      <PageHeader
        title="Plans & Subscriptions"
        subtitle="Configure recurring LMS membership plans and active subscribers."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Plan
          </Button>
        }
      />

      {plans.length > 0 && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan.id}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-[#1C1917]">{plan.name}</p>
                  <p className="text-xs text-[#6B635E]">{plan.description || "Recurring membership"}</p>
                </div>
                <StatusBadge status={plan.is_active ? "active" : "archived"} />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-[#FF6A2B]">
                ${plan.price}
                <span className="text-xs font-normal text-[#6B635E]"> / {plan.billing_cycle}</span>
              </p>
              <p className="mt-1 text-xs text-[#8C827C]">{plan.subscriptions_count ?? 0} subscribers</p>
            </Card>
          ))}
        </div>
      )}

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        error={error}
        onRetry={() => void loadData()}
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Subscription Plan">
        <form onSubmit={handleCreatePlan} className="space-y-4">
          <FormField label="Plan Name">
            <input
              className={inputCls}
              required
              value={planForm.name}
              onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Price ($)">
              <input
                type="number"
                step="0.01"
                className={inputCls}
                required
                value={planForm.price}
                onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
              />
            </FormField>
            <FormField label="Billing Cycle">
              <select
                className={inputCls}
                value={planForm.billing_cycle}
                onChange={(e) =>
                  setPlanForm({
                    ...planForm,
                    billing_cycle: e.target.value as "monthly" | "quarterly" | "yearly" | "lifetime",
                  })
                }
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="lifetime">Lifetime</option>
              </select>
            </FormField>
            <FormField label="Trial Days">
              <input
                type="number"
                min={0}
                className={inputCls}
                value={planForm.trial_days}
                onChange={(e) => setPlanForm({ ...planForm, trial_days: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Description">
            <textarea
              rows={2}
              className={inputCls}
              value={planForm.description}
              onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Create Plan"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
