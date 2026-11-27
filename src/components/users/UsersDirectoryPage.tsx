"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { PaginatedResponse, User } from "@/types/lms";

interface UsersDirectoryPageProps {
  role: "student" | "instructor";
  title: string;
  subtitle: string;
  singularLabel: string;
}

export function UsersDirectoryPage({ role, title, subtitle, singularLabel }: UsersDirectoryPageProps) {
  const { notify } = useToast();
  const [rows, setRows] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    headline: "",
    bio: "",
    status: "active" as "active" | "suspended" | "pending",
  });

  const endpoint = role === "student" ? "/admin/students" : "/admin/instructors";

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<User>>(endpoint, {
        params: { page, per_page: 15, search: search.trim(), status: statusFilter },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `Failed to load ${title.toLowerCase()}.`);
    } finally {
      setLoading(false);
    }
  }, [endpoint, page, search, statusFilter, title]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", email: "", password: "", phone: "", headline: "", bio: "", status: "active" });
    setModalOpen(true);
  };

  const openEdit = (user: User) => {
    setEditing(user);
    setForm({
      name: user.name,
      email: user.email,
      password: "",
      phone: user.phone || "",
      headline: user.headline || "",
      bio: user.bio || "",
      status: user.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const payload: Record<string, unknown> = {
          name: form.name,
          email: form.email,
          phone: form.phone || null,
          headline: form.headline || null,
          bio: form.bio || null,
          status: form.status,
        };
        if (form.password.trim()) payload.password = form.password;
        await apiFetch(`/admin/users/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        notify("success", `${singularLabel} updated`, `${form.name} has been saved.`);
      } else {
        await apiFetch(endpoint, {
          method: "POST",
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            password: form.password,
            phone: form.phone || null,
            headline: form.headline || null,
            bio: form.bio || null,
            status: form.status,
          }),
        });
        notify("success", `${singularLabel} created`, `${form.name} has been added.`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save user.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (user: User) => {
    if (!window.confirm(`Archive ${singularLabel.toLowerCase()} "${user.name}"?`)) return;
    try {
      await apiFetch(`/admin/users/${user.id}`, { method: "DELETE" });
      notify("success", `${singularLabel} archived`, `${user.name} removed.`);
      await loadData();
    } catch (err) {
      notify("error", "Action failed", err instanceof ApiError ? err.message : "Unable to archive user.");
    }
  };

  const columns: ColumnDef<User>[] = [
    {
      key: "name",
      header: singularLabel,
      render: (u) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{u.name}</p>
          <p className="text-xs text-[#6B635E]">{u.email}</p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone / Headline",
      render: (u) => (
        <div className="text-xs text-[#57504B]">
          <p>{u.phone || "—"}</p>
          {u.headline && <p className="text-[#8C827C]">{u.headline}</p>}
        </div>
      ),
    },
    {
      key: "activity",
      header: role === "student" ? "Enrollments / Certs" : "Courses",
      render: (u) =>
        role === "student" ? (
          <span className="text-xs font-medium text-[#57504B]">
            {u.enrollments_count ?? 0} courses · {u.certificates_count ?? 0} certs
          </span>
        ) : (
          <span className="text-xs font-medium text-[#57504B]">
            {u.instructed_courses_count ?? 0} courses
          </span>
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (u) => <StatusBadge status={u.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (u) => (
        <div className="flex justify-end gap-1.5">
          <Button size="sm" variant="outline" onClick={() => openEdit(u)}>
            <Pencil className="h-3.5 w-3.5" /> Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void handleDelete(u)}>
            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title={title}>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add {singularLabel}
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
        searchPlaceholder={`Search ${title.toLowerCase()} by name or email...`}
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
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
          </select>
        }
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${singularLabel}` : `Create ${singularLabel}`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Full Name">
            <input
              className={inputCls}
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </FormField>
          <FormField label="Email">
            <input
              type="email"
              className={inputCls}
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </FormField>
          <FormField label={editing ? "New Password (leave blank to keep)" : "Password (min 8 chars)"}>
            <input
              type="password"
              className={inputCls}
              required={!editing}
              minLength={editing ? undefined : 8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Phone">
              <input
                className={inputCls}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as "active" | "suspended" | "pending" })}
              >
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="suspended">Suspended</option>
              </select>
            </FormField>
          </div>
          <FormField label="Headline">
            <input
              className={inputCls}
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
            />
          </FormField>
          <FormField label="Bio">
            <textarea
              rows={3}
              className={inputCls}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save Changes" : `Create ${singularLabel}`}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
