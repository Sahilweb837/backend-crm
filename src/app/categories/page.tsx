"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Category, PaginatedResponse } from "@/types/lms";

export default function CategoriesPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    color: "#FF6A2B",
    sort_order: 0,
    is_active: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<Category>>("/admin/categories", {
        params: { page, per_page: 20, search: search.trim() },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load categories.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", description: "", color: "#FF6A2B", sort_order: 0, is_active: true });
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description || "",
      color: cat.color || "#FF6A2B",
      sort_order: cat.sort_order ?? 0,
      is_active: cat.is_active,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, sort_order: Number(form.sort_order) || 0 };
      if (editing) {
        await apiFetch(`/admin/categories/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) });
        notify("success", "Category updated", `${form.name} saved.`);
      } else {
        await apiFetch("/admin/categories", { method: "POST", body: JSON.stringify(payload) });
        notify("success", "Category created", `${form.name} added.`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await apiFetch(`/admin/categories/${cat.id}`, { method: "DELETE" });
      notify("success", "Category deleted", `${cat.name} removed.`);
      await loadData();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to delete category.");
    }
  };

  const columns: ColumnDef<Category>[] = [
    {
      key: "name",
      header: "Category",
      render: (c) => (
        <div className="flex items-center gap-2.5">
          <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: c.color || "#FF6A2B" }} />
          <div>
            <p className="font-semibold text-[#1C1917]">{c.name}</p>
            <p className="font-mono text-xs text-[#8C827C]">{c.slug}</p>
          </div>
        </div>
      ),
    },
    { key: "courses_count", header: "Courses", render: (c) => <span>{c.courses_count ?? 0}</span> },
    { key: "sort_order", header: "Order", render: (c) => <span>{c.sort_order}</span> },
    {
      key: "is_active",
      header: "Status",
      render: (c) => <StatusBadge status={c.is_active ? "active" : "archived"} />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (c) => (
        <div className="flex justify-end gap-1.5">
          <Button size="sm" variant="outline" onClick={() => openEdit(c)}>
            <Pencil className="h-3.5 w-3.5" /> Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void handleDelete(c)}>
            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Categories">
      <PageHeader
        title="Course Categories"
        subtitle="Organize Netcoder catalog topics and learning tracks."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> New Category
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
        searchPlaceholder="Search categories..."
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Category" : "Create Category"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Name">
            <input
              className={inputCls}
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </FormField>
          <FormField label="Description">
            <textarea
              rows={3}
              className={inputCls}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Accent Color">
              <input
                type="color"
                className="h-10 w-full rounded-xl border border-[#E7DDD5] bg-white p-1"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
              />
            </FormField>
            <FormField label="Sort Order">
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
              />
            </FormField>
          </div>
          <label className="flex items-center gap-2 text-sm text-[#1C1917]">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            Active category
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Category"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
