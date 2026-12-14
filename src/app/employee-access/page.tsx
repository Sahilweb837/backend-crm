"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  KeyRound,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import {
  Button,
  EmptyState,
  ErrorBanner,
  FormField,
  LoadingSkeleton,
  Modal,
  PageHeader,
  StatusBadge,
  inputCls,
} from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { SuperAdminStaffUser } from "@/types/lms";

interface EmployeeAccessResponse {
  employees: SuperAdminStaffUser[];
  summary: {
    total: number;
    active: number;
    inactive: number;
  };
  firebase: {
    firebase_enabled: boolean;
    firebase_api_key: string;
    firebase_auth_domain: string;
    firebase_project_id: string;
    firebase_app_id: string;
  };
}

export default function EmployeeEmailAccessPage() {
  const { notify } = useToast();

  const [employees, setEmployees] = useState<SuperAdminStaffUser[]>([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, inactive: 0 });
  const [firebaseCfg, setFirebaseCfg] = useState({
    firebase_enabled: true,
    firebase_api_key: "",
    firebase_auth_domain: "",
    firebase_project_id: "",
    firebase_app_id: "",
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add / Edit Email Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SuperAdminStaffUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "employee" as "employee" | "instructor",
    department: "Operations",
    designation: "Employee",
    monthly_salary: "25000",
    status: "active" as "active" | "suspended",
  });

  // Bulk Email Modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkEmails, setBulkEmails] = useState("");
  const [bulkRole, setBulkRole] = useState<"employee" | "instructor">("employee");
  const [bulkPassword, setBulkPassword] = useState("");
  const [bulkActivate, setBulkActivate] = useState(true);
  const [bulkSaving, setBulkSaving] = useState(false);

  // Firebase Config Modal
  const [firebaseOpen, setFirebaseOpen] = useState(false);
  const [savingFirebase, setSavingFirebase] = useState(false);

  // Remove Access Modal
  const [deleteTarget, setDeleteTarget] = useState<SuperAdminStaffUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ data: EmployeeAccessResponse }>("/admin/employee-access", {
        params: { search: search.trim(), status: statusFilter },
        noCache: true,
      });
      setEmployees(res.data.employees || []);
      setSummary(res.data.summary || { total: 0, active: 0, inactive: 0 });
      if (res.data.firebase) {
        setFirebaseCfg(res.data.firebase);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load Employee Email Access list.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      email: "",
      password: "",
      role: "employee",
      department: "Operations",
      designation: "Employee",
      monthly_salary: "25000",
      status: "active",
    });
    setModalOpen(true);
  };

  const openEdit = (emp: SuperAdminStaffUser) => {
    setEditing(emp);
    setForm({
      name: emp.name,
      email: emp.email,
      password: "",
      role: emp.role === "instructor" ? "instructor" : "employee",
      department: emp.employee_profile?.department || "Operations",
      designation: emp.employee_profile?.designation || "Employee",
      monthly_salary: String(emp.employee_profile?.monthly_salary ?? 25000),
      status: emp.status === "suspended" ? "suspended" : "active",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        department: form.department.trim(),
        designation: form.designation.trim(),
        monthly_salary: Number(form.monthly_salary || 0),
        status: form.status,
      };
      if (form.password.trim()) {
        payload.password = form.password.trim();
      }

      if (editing) {
        await apiFetch(`/admin/employee-access/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        notify("success", "Employee Email Updated", `${form.email} saved.`);
      } else {
        await apiFetch("/admin/employee-access", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("success", "Employee Email Configured", `${form.email} can now sign in.`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Save Failed", err instanceof ApiError ? err.message : "Could not save email.");
    } finally {
      setSaving(false);
    }
  };

  const handleBulkSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkEmails.trim()) return;
    setBulkSaving(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/employee-access/bulk", {
        method: "POST",
        body: JSON.stringify({
          emails: bulkEmails,
          role: bulkRole,
          default_password: bulkPassword.trim() || undefined,
          activate: bulkActivate,
        }),
      });
      notify("success", "Bulk Emails Authorized", res.message);
      setBulkOpen(false);
      setBulkEmails("");
      setBulkPassword("");
      await loadData();
    } catch (err) {
      notify("error", "Bulk Authorize Failed", err instanceof ApiError ? err.message : "Check email list.");
    } finally {
      setBulkSaving(false);
    }
  };

  const handleToggle = async (emp: SuperAdminStaffUser) => {
    try {
      const res = await apiFetch<{ message: string }>(`/admin/employee-access/${emp.id}/toggle`, {
        method: "POST",
      });
      notify("success", "Access Updated", res.message);
      await loadData();
    } catch (err) {
      notify("error", "Toggle Failed", err instanceof ApiError ? err.message : "Could not update status.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch<{ message: string }>(`/admin/employee-access/${deleteTarget.id}`, {
        method: "DELETE",
      });
      notify("success", "Access Removed", res.message);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify("error", "Delete Failed", err instanceof ApiError ? err.message : "Unable to remove access.");
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveFirebase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFirebase(true);
    try {
      await apiFetch("/admin/employee-access/firebase", {
        method: "POST",
        body: JSON.stringify(firebaseCfg),
      });
      notify("success", "Firebase Config Saved");
      setFirebaseOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Save Failed", err instanceof ApiError ? err.message : "Unable to save Firebase settings.");
    } finally {
      setSavingFirebase(false);
    }
  };

  const copyEmployeeLoginUrl = () => {
    const url = `${window.location.origin}/`;
    void navigator.clipboard.writeText(url);
    notify("success", "Employee Login URL Copied", url);
  };

  return (
    <AdminShell title="Configure Employee Emails">
      <PageHeader
        title="Configure & Activate Employee Emails"
        subtitle="Only emails added and activated here can sign into the Employee Dashboard (/) via Firebase Google or Email/Password."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setFirebaseOpen(true)}>
              <KeyRound className="h-3.5 w-3.5 text-[#FF5830]" />
              Firebase Auth ({firebaseCfg.firebase_enabled ? "On" : "Off"})
            </Button>
            <Button variant="outline" size="sm" onClick={() => setBulkOpen(true)}>
              <Mail className="h-3.5 w-3.5" /> Bulk Add Emails
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" /> Add &amp; Activate Email
            </Button>
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadData()} />}

      {/* Two Dashboards Architecture Strip */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#7B7E87]">Configured Emails</p>
          <p className="mt-1 text-2xl font-extrabold text-[#101010]">{summary.total}</p>
          <p className="text-[11px] text-[#6B7280]">Total staff &amp; faculty accounts</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <p className="text-[11px] font-bold uppercase text-emerald-700">Active (Can Login)</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-800">{summary.active}</p>
          <p className="text-[11px] text-emerald-700">Allowed into Employee Dashboard</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#7B7E87]">Inactive / Blocked</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">{summary.inactive}</p>
          <p className="text-[11px] text-[#6B7280]">Blocked from login &amp; tokens revoked</p>
        </div>
        <div className="flex flex-col justify-between rounded-xl border border-[#FFE5D7] bg-[#FFF8F5] p-4">
          <div>
            <p className="text-[11px] font-bold uppercase text-[#FF5830]">Employee Dashboard Login</p>
            <p className="mt-1 font-mono text-xs font-bold text-[#101010]">/ (Homepage)</p>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md bg-[#101010] px-2.5 py-1 text-[11px] font-bold text-white"
            >
              Open <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={copyEmployeeLoginUrl}
              className="inline-flex items-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-2 py-1 text-[11px] font-semibold"
            >
              <Copy className="h-3 w-3" /> Copy
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3.5">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B7E87]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search configured employee emails or names..."
            className="w-full rounded-lg border border-[#D1D5DB] bg-[#FAFAFA] py-1.5 pl-9 pr-3 text-xs outline-none focus:border-[#FF5830]"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#D1D5DB] bg-[#FAFAFA] px-3 py-1.5 text-xs font-medium"
          >
            <option value="">All Access States</option>
            <option value="active">Active (Authorized)</option>
            <option value="suspended">Inactive (Blocked)</option>
          </select>
          <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Sync
          </Button>
        </div>
      </div>

      {/* Authorized Emails Table */}
      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : employees.length === 0 ? (
        <EmptyState
          title="No employee emails configured"
          description="Click 'Add & Activate Email' so employees can sign in via Firebase Google or Password."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" /> Add &amp; Activate Email
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-bold uppercase text-[#7B7E87]">
              <tr>
                <th className="px-4 py-3">Authorized Email &amp; Name</th>
                <th className="px-4 py-3">Code &amp; Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Access Status</th>
                <th className="px-4 py-3 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F1F3]">
              {employees.map((emp) => {
                const isActive = emp.status === "active";
                return (
                  <tr key={emp.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#101010]">{emp.name}</p>
                      <p className="font-mono text-[11px] text-[#FF5830]">{emp.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#101010]">
                        {emp.employee_profile?.employee_code || `NC-EMP-${emp.id}`}
                      </span>
                      <p className="mt-1 text-[11px] capitalize text-[#6B7280]">
                        {emp.role === "instructor" ? "Faculty / Instructor" : "Employee"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#52545A]">
                      <p className="font-semibold">{emp.employee_profile?.designation || "Employee"}</p>
                      <p className="text-[11px] text-[#7B7E87]">{emp.employee_profile?.department || "Operations"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={emp.status} />
                        {(emp.active_sessions ?? 0) > 0 && (
                          <span className="text-[10px] font-semibold text-emerald-700">
                            {emp.active_sessions} live
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleToggle(emp)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-bold text-white transition ${
                            isActive
                              ? "bg-amber-600 hover:bg-amber-700"
                              : "bg-emerald-600 hover:bg-emerald-700"
                          }`}
                        >
                          {isActive ? "Deactivate" : "Activate Email"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(emp)}
                          className="rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-semibold hover:bg-[#F3F4F6]"
                        >
                          <Edit3 className="inline h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(emp)}
                          className="rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="inline h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: Add / Edit Configured Email */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Email Access: ${editing.email}` : "Add & Configure Employee Email"}
        subtitle="Authorized emails can immediately log into the Employee Dashboard (/)"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Employee Full Name *">
              <input
                required
                className={inputCls}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Rohan Verma"
              />
            </FormField>
            <FormField label="Authorized Login Email *">
              <input
                required
                type="email"
                className={inputCls}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="employee@gmail.com"
              />
            </FormField>
            <FormField label={editing ? "New Password (optional)" : "Password (optional if Firebase Google)"}>
              <input
                type="password"
                minLength={3}
                className={inputCls}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Leave blank for Firebase-only"
              />
            </FormField>
            <FormField label="Activation Status">
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as "active" | "suspended" })}
              >
                <option value="active">Active (Allow Login Now)</option>
                <option value="suspended">Inactive (Block Login)</option>
              </select>
            </FormField>
            <FormField label="Role">
              <select
                className={inputCls}
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as "employee" | "instructor" })}
              >
                <option value="employee">Employee</option>
                <option value="instructor">Faculty / Instructor</option>
              </select>
            </FormField>
            <FormField label="Department">
              <input
                className={inputCls}
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </FormField>
            <FormField label="Designation">
              <input
                className={inputCls}
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
              />
            </FormField>
            <FormField label="Monthly Salary (₹)">
              <input
                type="number"
                min="0"
                className={inputCls}
                value={form.monthly_salary}
                onChange={(e) => setForm({ ...form, monthly_salary: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save Email Config" : "Save & Activate Email"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Bulk Authorize Emails */}
      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk Configure & Activate Employee Emails"
        subtitle="Paste emails separated by commas or new lines"
      >
        <form onSubmit={handleBulkSave} className="space-y-3.5">
          <FormField label="Employee Emails *">
            <textarea
              required
              rows={4}
              className={inputCls}
              value={bulkEmails}
              onChange={(e) => setBulkEmails(e.target.value)}
              placeholder={"rohan@gmail.com\npriya@netcoder.in\namit@gmail.com"}
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Role">
              <select
                className={inputCls}
                value={bulkRole}
                onChange={(e) => setBulkRole(e.target.value as "employee" | "instructor")}
              >
                <option value="employee">Employee</option>
                <option value="instructor">Faculty / Instructor</option>
              </select>
            </FormField>
            <FormField label="Default Password (optional)">
              <input
                type="text"
                className={inputCls}
                value={bulkPassword}
                onChange={(e) => setBulkPassword(e.target.value)}
                placeholder="Blank = Firebase Google only"
              />
            </FormField>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#101010]">
            <input
              type="checkbox"
              checked={bulkActivate}
              onChange={(e) => setBulkActivate(e.target.checked)}
            />
            Activate all listed emails immediately
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setBulkOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={bulkSaving}>
              {bulkSaving ? "Authorizing..." : "Authorize & Activate All"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Firebase Configuration */}
      <Modal
        open={firebaseOpen}
        onClose={() => setFirebaseOpen(false)}
        title="Firebase Email Authentication Setup"
        subtitle="Verified Firebase tokens only log in if the email is Active in this Admin list"
      >
        <form onSubmit={handleSaveFirebase} className="space-y-3.5">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#101010]">
            <input
              type="checkbox"
              checked={firebaseCfg.firebase_enabled}
              onChange={(e) => setFirebaseCfg({ ...firebaseCfg, firebase_enabled: e.target.checked })}
            />
            Enable Firebase Email &amp; Google Sign-In
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Firebase API Key">
              <input
                className={inputCls}
                value={firebaseCfg.firebase_api_key}
                onChange={(e) => setFirebaseCfg({ ...firebaseCfg, firebase_api_key: e.target.value })}
              />
            </FormField>
            <FormField label="Firebase Auth Domain">
              <input
                className={inputCls}
                value={firebaseCfg.firebase_auth_domain}
                onChange={(e) => setFirebaseCfg({ ...firebaseCfg, firebase_auth_domain: e.target.value })}
              />
            </FormField>
            <FormField label="Firebase Project ID">
              <input
                className={inputCls}
                value={firebaseCfg.firebase_project_id}
                onChange={(e) => setFirebaseCfg({ ...firebaseCfg, firebase_project_id: e.target.value })}
              />
            </FormField>
            <FormField label="Firebase App ID">
              <input
                className={inputCls}
                value={firebaseCfg.firebase_app_id}
                onChange={(e) => setFirebaseCfg({ ...firebaseCfg, firebase_app_id: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setFirebaseOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingFirebase}>
              <Save className="h-3.5 w-3.5" /> {savingFirebase ? "Saving..." : "Save Firebase Config"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Remove Confirmation */}
      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Remove Employee Email Access">
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <p>
              Remove login access for <strong>{deleteTarget?.email}</strong>? They will no longer be able to log into the Employee Dashboard.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button onClick={() => void handleDelete()} disabled={deleting} className="bg-rose-600 hover:bg-rose-700">
              {deleting ? "Removing..." : "Remove Access"}
            </Button>
          </div>
        </div>
      </Modal>
    </AdminShell>
  );
}
