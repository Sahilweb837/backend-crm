"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  FileSpreadsheet,
  Pencil,
  Phone,
  PhoneCall,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import {
  Button,
  EmptyState,
  ErrorBanner,
  FormField,
  LoadingSkeleton,
  Modal,
  inputCls,
} from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiDownloadCsv, apiFetch, ApiError } from "@/lib/api";
import type { Course, CrmBackupItem, CrmDashboardData, CrmLead, CrmLeadStatus, PaginatedResponse } from "@/types/lms";

const STATUS_META: Record<
  CrmLeadStatus,
  { label: string; dot: string; text: string; bg: string }
> = {
  new: { label: "New", dot: "bg-slate-400", text: "text-slate-700", bg: "bg-slate-50 border-slate-200" },
  called: { label: "Called", dot: "bg-sky-500", text: "text-sky-700", bg: "bg-sky-50 border-sky-200" },
  interested: { label: "Interested", dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" },
  follow_up: { label: "Follow Up", dot: "bg-[#FF5830]", text: "text-[#D93F1B]", bg: "bg-[#FFF0EC] border-[#FFD2C6]" },
  no_answer: { label: "No Answer", dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50 border-amber-200" },
  not_interested: { label: "Not Interested", dot: "bg-rose-500", text: "text-rose-700", bg: "bg-rose-50 border-rose-200" },
  converted: { label: "Converted", dot: "bg-indigo-600", text: "text-indigo-700", bg: "bg-indigo-50 border-indigo-200" },
};

const EDITABLE_STATUSES: CrmLeadStatus[] = [
  "new",
  "called",
  "interested",
  "follow_up",
  "no_answer",
  "not_interested",
];

export default function CrmPage() {
  const { notify } = useToast();
  const [activeTab, setActiveTab] = useState<"database" | "analytics" | "backups">("database");

  const [overview, setOverview] = useState<CrmDashboardData | null>(null);
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [backups, setBackups] = useState<CrmBackupItem[]>([]);
  const [backupsLoading, setBackupsLoading] = useState(false);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [draftSearch, setDraftSearch] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sourceFilter, setSourceFilter] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add / Edit Lead Modal
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<CrmLead | null>(null);
  const [savingLead, setSavingLead] = useState(false);
  const [leadForm, setLeadForm] = useState({
    name: "",
    phone: "",
    email: "",
    city: "",
    course_interest: "",
    source: "manual",
    status: "new" as CrmLeadStatus,
    assigned_name: "",
    next_follow_up_at: "",
    notes: "",
  });

  // Import CSV / Excel Modal
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importMarketer, setImportMarketer] = useState("");
  const [importSource, setImportSource] = useState("");
  const [importing, setImporting] = useState(false);

  // Right-Hand Slide-Over Calling Drawer
  const [drawerLead, setDrawerLead] = useState<CrmLead | null>(null);
  const [callForm, setCallForm] = useState({
    status: "interested" as CrmLeadStatus,
    marketer_name: "",
    next_follow_up_at: "",
    note: "",
  });
  const [loggingCall, setLoggingCall] = useState(false);

  // Convert to Student Modal
  const [convertLead, setConvertLead] = useState<CrmLead | null>(null);
  const [convertForm, setConvertForm] = useState({ email: "", password: "Password@123", course_id: "" });
  const [converting, setConverting] = useState(false);

  // Custom Confirmation Popup Modal (replaces browser confirm)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    subtitle?: string;
    message: string;
    confirmLabel: string;
    tone: "danger" | "primary";
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearch(draftSearch.trim());
    }, 250);
    return () => clearTimeout(t);
  }, [draftSearch]);

  const loadCrm = useCallback(async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, leadsRes] = await Promise.all([
        apiFetch<{ data: CrmDashboardData }>("/admin/crm/dashboard", { noCache: force }),
        apiFetch<PaginatedResponse<CrmLead>>("/admin/crm/leads", {
          noCache: force,
          params: {
            page,
            per_page: 25,
            search,
            status: statusFilter,
            source: sourceFilter,
          },
        }),
      ]);
      setOverview(dashRes.data);
      setLeads(leadsRes.data);
      setLastPage(leadsRes.last_page);
      setTotal(leadsRes.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load CRM leads.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, sourceFilter]);

  useEffect(() => {
    void loadCrm();
  }, [loadCrm]);

  const loadBackups = useCallback(async (force = false) => {
    setBackupsLoading(true);
    try {
      const res = await apiFetch<{ data: CrmBackupItem[] }>("/admin/crm/backups", { noCache: force });
      setBackups(res.data || []);
    } catch (err) {
      notify("error", "Backup load failed", err instanceof ApiError ? err.message : "Unable to load backups.");
    } finally {
      setBackupsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (activeTab === "backups") {
      void loadBackups(true);
    }
  }, [activeTab, loadBackups]);

  const handleCreateSqlBackup = async () => {
    setCreatingBackup(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/crm/backups", { method: "POST" });
      notify("success", "SQL Backup Saved", res.message);
      if (activeTab === "backups") {
        await loadBackups(true);
      }
    } catch (err) {
      notify("error", "Backup failed", err instanceof ApiError ? err.message : "Unable to create SQL backup.");
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleRestoreBackup = (backup: CrmBackupItem) => {
    setConfirmDialog({
      title: "Restore SQL Backup",
      subtitle: `${backup.record_count} lead(s) will be restored into CRM`,
      message: `Restore leads from "${backup.label}" back into your active CRM leads table?`,
      confirmLabel: "Restore Leads",
      tone: "primary",
      onConfirm: async () => {
        try {
          const res = await apiFetch<{ message: string }>(`/admin/crm/backups/${backup.id}/restore`, {
            method: "POST",
          });
          notify("success", "Backup restored", res.message);
          await loadCrm(true);
        } catch (err) {
          notify("error", "Restore failed", err instanceof ApiError ? err.message : "Unable to restore backup.");
        }
      },
    });
  };

  const handleDeleteBackup = (backup: CrmBackupItem) => {
    setConfirmDialog({
      title: "Delete SQL Backup Permanently",
      subtitle: "Permanent removal",
      message: `Permanently delete backup "${backup.label}"? This removes the SQL archive before its 30-day expiry and cannot be undone.`,
      confirmLabel: "Delete Permanently",
      tone: "danger",
      onConfirm: async () => {
        try {
          await apiFetch(`/admin/crm/backups/${backup.id}`, { method: "DELETE" });
          notify("success", "Backup deleted permanently");
          await loadBackups(true);
        } catch (err) {
          notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to delete backup.");
        }
      },
    });
  };

  const loadCoursesIfNeeded = useCallback(async () => {
    if (courses.length > 0) return;
    try {
      const res = await apiFetch<PaginatedResponse<Course>>("/admin/courses", { params: { per_page: 50 } });
      setCourses(res.data || []);
    } catch {
      // Optional lookup
    }
  }, [courses.length]);

  const openCreateModal = () => {
    setEditingLead(null);
    setLeadForm({
      name: "",
      phone: "",
      email: "",
      city: "",
      course_interest: "",
      source: "manual",
      status: "new",
      assigned_name: "",
      next_follow_up_at: "",
      notes: "",
    });
    setLeadModalOpen(true);
  };

  const openEditModal = (lead: CrmLead) => {
    setEditingLead(lead);
    setLeadForm({
      name: lead.name,
      phone: lead.phone || "",
      email: lead.email || "",
      city: lead.city || "",
      course_interest: lead.course_interest || "",
      source: lead.source || "manual",
      status: lead.status,
      assigned_name: lead.assigned_name || "",
      next_follow_up_at: lead.next_follow_up_at ? lead.next_follow_up_at.slice(0, 16) : "",
      notes: lead.notes || "",
    });
    setLeadModalOpen(true);
  };

  const openCallDrawer = (lead: CrmLead) => {
    setDrawerLead(lead);
    setCallForm({
      status: lead.status === "new" ? "interested" : lead.status,
      marketer_name: lead.assigned_name || "",
      next_follow_up_at: lead.next_follow_up_at ? lead.next_follow_up_at.slice(0, 16) : "",
      note: "",
    });
  };

  const openConvertModal = (lead: CrmLead) => {
    void loadCoursesIfNeeded();
    setConvertLead(lead);
    setConvertForm({
      email: lead.email || "",
      password: "Password@123",
      course_id: lead.course_id ? String(lead.course_id) : "",
    });
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLead(true);
    try {
      const payload = {
        ...leadForm,
        phone: leadForm.phone || null,
        email: leadForm.email || null,
        city: leadForm.city || null,
        course_interest: leadForm.course_interest || null,
        assigned_name: leadForm.assigned_name || null,
        next_follow_up_at: leadForm.next_follow_up_at || null,
        notes: leadForm.notes || null,
      };
      if (editingLead) {
        await apiFetch(`/admin/crm/leads/${editingLead.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        notify("success", "Lead updated", `${leadForm.name} saved.`);
      } else {
        await apiFetch("/admin/crm/leads", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("success", "Lead added", `${leadForm.name} added to CRM.`);
      }
      setLeadModalOpen(false);
      await loadCrm(true);
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save lead.");
    } finally {
      setSavingLead(false);
    }
  };

  const handleInlineStatus = async (lead: CrmLead, nextStatus: CrmLeadStatus) => {
    try {
      await apiFetch(`/admin/crm/leads/${lead.id}`, {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus }),
      });
      notify("success", "Status updated", `${lead.name} → ${STATUS_META[nextStatus].label}`);
      await loadCrm(true);
    } catch (err) {
      notify("error", "Update failed", err instanceof ApiError ? err.message : "Unable to update status.");
    }
  };

  const handleLogCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerLead) return;
    setLoggingCall(true);
    try {
      const res = await apiFetch<{ data: CrmLead }>(`/admin/crm/leads/${drawerLead.id}/log-call`, {
        method: "POST",
        body: JSON.stringify({
          status: callForm.status,
          marketer_name: callForm.marketer_name || null,
          next_follow_up_at: callForm.next_follow_up_at || null,
          note: callForm.note || null,
        }),
      });
      notify("success", "Call logged", `${drawerLead.name} marked ${STATUS_META[callForm.status].label}.`);
      setDrawerLead(res.data);
      setCallForm((prev) => ({ ...prev, note: "" }));
      await loadCrm(true);
    } catch (err) {
      notify("error", "Log failed", err instanceof ApiError ? err.message : "Unable to log call.");
    } finally {
      setLoggingCall(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    try {
      const form = new FormData();
      form.append("file", importFile);
      if (importMarketer.trim()) form.append("default_marketer", importMarketer.trim());
      if (importSource.trim()) form.append("default_source", importSource.trim());

      const res = await apiFetch<{ message: string }>("/admin/crm/leads/import", {
        method: "POST",
        body: form,
      });
      notify("success", "Spreadsheet imported", res.message);
      setImportOpen(false);
      setImportFile(null);
      await loadCrm(true);
    } catch (err) {
      notify("error", "Import failed", err instanceof ApiError ? err.message : "Could not import file.");
    } finally {
      setImporting(false);
    }
  };

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertLead) return;
    setConverting(true);
    try {
      const res = await apiFetch<{ message: string; data: CrmLead }>(`/admin/crm/leads/${convertLead.id}/convert`, {
        method: "POST",
        body: JSON.stringify({
          email: convertForm.email || null,
          password: convertForm.password || "Password@123",
          course_id: convertForm.course_id ? Number(convertForm.course_id) : null,
        }),
      });
      notify("success", "Converted to Student", res.message);
      setConvertLead(null);
      if (drawerLead?.id === res.data.id) setDrawerLead(res.data);
      await loadCrm(true);
    } catch (err) {
      notify("error", "Conversion failed", err instanceof ApiError ? err.message : "Unable to convert lead.");
    } finally {
      setConverting(false);
    }
  };

  const handleBulkStatus = async (status: CrmLeadStatus) => {
    if (selectedIds.length === 0) return;
    try {
      await apiFetch("/admin/crm/leads/bulk-status", {
        method: "POST",
        body: JSON.stringify({ lead_ids: selectedIds, status }),
      });
      notify("success", "Bulk updated", `${selectedIds.length} leads updated.`);
      setSelectedIds([]);
      await loadCrm(true);
    } catch (err) {
      notify("error", "Bulk update failed", err instanceof ApiError ? err.message : "Unable to update.");
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setConfirmDialog({
      title: `Delete ${selectedIds.length} Selected Lead(s)`,
      subtitle: "Automatic 30-day SQL backup enabled",
      message: `Move ${selectedIds.length} selected lead(s) out of active CRM? All deleted rows will be archived in a 30-day SQL backup automatically.`,
      confirmLabel: `Delete ${selectedIds.length} Lead(s)`,
      tone: "danger",
      onConfirm: async () => {
        try {
          const res = await apiFetch<{ message: string }>("/admin/crm/leads/bulk-delete", {
            method: "POST",
            body: JSON.stringify({ lead_ids: selectedIds }),
          });
          notify("success", "Bulk deleted (30d backup saved)", res.message);
          setSelectedIds([]);
          await loadCrm(true);
        } catch (err) {
          notify("error", "Bulk delete failed", err instanceof ApiError ? err.message : "Unable to delete leads.");
        }
      },
    });
  };

  const handleDelete = (lead: CrmLead) => {
    setConfirmDialog({
      title: "Delete CRM Lead",
      subtitle: "Backed up automatically for 30 days",
      message: `Delete "${lead.name}" (${lead.phone || lead.email || "No contact"}) from CRM leads? You can restore it anytime within 30 days from SQL Backups.`,
      confirmLabel: "Delete Lead",
      tone: "danger",
      onConfirm: async () => {
        try {
          await apiFetch(`/admin/crm/leads/${lead.id}`, { method: "DELETE" });
          notify("success", "Lead deleted (30d backup saved)");
          if (drawerLead?.id === lead.id) setDrawerLead(null);
          await loadCrm(true);
        } catch (err) {
          notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to delete lead.");
        }
      },
    });
  };

  const kpis = overview?.kpis;
  const allVisibleSelected = leads.length > 0 && leads.every((l) => selectedIds.includes(l.id));

  const statusTabs: Array<{ key: string; label: string; count?: number }> = [
    { key: "", label: "All Leads", count: kpis?.total_leads },
    { key: "new", label: "New", count: kpis?.new_leads },
    { key: "interested", label: "Interested", count: kpis?.interested },
    { key: "follow_up", label: "Follow Up", count: kpis?.follow_up },
    { key: "called", label: "Called", count: kpis?.called },
    { key: "no_answer", label: "No Answer", count: kpis?.no_answer },
    { key: "not_interested", label: "Not Interested", count: kpis?.not_interested },
    { key: "converted", label: "Converted", count: kpis?.converted },
  ];

  return (
    <AdminShell title="CRM & Calling">
      {/* Header Row */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#101010]">CRM & Marketer Calling</h1>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Manage student inquiries, import CSV/Excel sheets, log calls, and convert leads into enrolled students.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void apiDownloadCsv("/admin/crm/leads/export?template=1", "netcoder-crm-template.csv")}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Template
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void apiDownloadCsv("/admin/crm/leads/export", "netcoder-crm-leads.csv")}
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleCreateSqlBackup()}
            disabled={creatingBackup}
          >
            <Archive className="h-3.5 w-3.5 text-[#FF5830]" />{" "}
            {creatingBackup ? "Saving SQL..." : "Save SQL Backup"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
            <Upload className="h-3.5 w-3.5 text-[#FF5830]" /> Import CSV / Excel
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" /> Add Lead
          </Button>
        </div>
      </div>

      {/* Unified Clean Metric Bar (No thick rainbow borders) */}
      <div className="mb-5 grid grid-cols-2 divide-y divide-[#E5E7EB] overflow-hidden rounded-lg border border-[#E5E7EB] bg-white sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium text-[#6B7280]">Total Leads</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#101010]">{kpis?.total_leads ?? 0}</p>
          <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{kpis?.total_calls ?? 0} calls logged</p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium text-[#6B7280]">Pending Queue</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#101010]">{kpis?.new_leads ?? 0}</p>
          <p className="mt-0.5 text-[11px] text-[#9CA3AF]">Not yet dialed</p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium text-[#6B7280]">Interested</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700">{kpis?.interested ?? 0}</p>
          <p className="mt-0.5 text-[11px] text-[#9CA3AF]">Ready for counseling</p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium text-[#6B7280]">Follow Ups</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#FF5830]">{kpis?.follow_up ?? 0}</p>
          <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{kpis?.due_follow_ups ?? 0} due today</p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium text-[#6B7280]">Not Interested</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-rose-700">{kpis?.not_interested ?? 0}</p>
          <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{kpis?.no_answer ?? 0} no answer</p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium text-[#6B7280]">Converted</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-indigo-700">{kpis?.converted ?? 0}</p>
          <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{kpis?.conversion_rate ?? 0}% conversion</p>
        </div>
      </div>

      {/* Clean View Switcher & Underline Status Tabs */}
      <div className="mb-4 flex flex-col gap-3 border-b border-[#E5E7EB] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5 overflow-x-auto">
          {activeTab === "database" ? (
            statusTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key || "all"}
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setStatusFilter(tab.key);
                  }}
                  className={`whitespace-nowrap border-b-2 pb-2.5 text-xs font-semibold transition ${
                    active
                      ? "border-[#FF5830] text-[#101010]"
                      : "border-transparent text-[#6B7280] hover:text-[#101010]"
                  }`}
                >
                  {tab.label}
                  {tab.count !== undefined && (
                    <span className="ml-1.5 rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#52545A]">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })
          ) : activeTab === "analytics" ? (
            <span className="border-b-2 border-[#FF5830] pb-2.5 text-xs font-semibold text-[#101010]">
              Marketer Calling & Conversion Report
            </span>
          ) : (
            <span className="border-b-2 border-[#FF5830] pb-2.5 text-xs font-semibold text-[#101010]">
              SQL Snapshots & Deleted Leads (Auto-deletes after 30 days)
            </span>
          )}
        </div>

        <div className="mb-2 inline-flex self-start rounded-md border border-[#E5E7EB] bg-white p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab("database")}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "database" ? "bg-[#101010] text-white" : "text-[#52545A] hover:text-[#101010]"
            }`}
          >
            <Database className="h-3.5 w-3.5" /> Leads Table
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "analytics" ? "bg-[#FF5830] text-white" : "text-[#52545A] hover:text-[#101010]"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" /> Calling Report
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("backups")}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "backups" ? "bg-[#101010] text-white" : "text-[#52545A] hover:text-[#101010]"
            }`}
          >
            <Archive className="h-3.5 w-3.5" /> SQL Backups (30d)
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void loadCrm(true)} />}

      {activeTab === "database" ? (
        <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
          {/* Search & Filter Toolbar */}
          <div className="flex flex-col gap-2.5 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                placeholder="Search name, phone, email, course, marketer..."
                className="w-full rounded-md border border-[#D1D5DB] bg-white py-1.5 pl-8 pr-3 text-xs text-[#101010] placeholder:text-[#9CA3AF] focus:border-[#FF5830] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sourceFilter}
                onChange={(e) => {
                  setPage(1);
                  setSourceFilter(e.target.value);
                }}
                className="rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#374151]"
              >
                <option value="">All Sources</option>
                <option value="manual">Manual</option>
                <option value="csv_import">CSV Import</option>
                <option value="excel_import">Excel Import</option>
                <option value="website">Website</option>
                <option value="instagram">Instagram</option>
                <option value="referral">Referral</option>
              </select>

              {selectedIds.length > 0 && (
                <div className="flex items-center gap-1.5 rounded-md border border-[#FFD2C6] bg-[#FFF0EC] px-2.5 py-1 text-xs">
                  <span className="font-semibold text-[#101010]">{selectedIds.length} selected</span>
                  <button
                    type="button"
                    onClick={() => void handleBulkStatus("interested")}
                    className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700 shadow-xs hover:bg-emerald-50"
                  >
                    Interested
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkStatus("not_interested")}
                    className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-rose-700 shadow-xs hover:bg-rose-50"
                  >
                    Not Interested
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkDelete()}
                    className="inline-flex items-center gap-1 rounded bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                  >
                    <Trash2 className="h-3 w-3" /> Delete Selected
                  </button>
                </div>
              )}
            </div>
          </div>

          {loading ? (
            <div className="p-4">
              <LoadingSkeleton rows={6} />
            </div>
          ) : leads.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No matching student leads"
                description="Import a CSV or Excel sheet or add a student lead to start calling."
                action={
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}>
                      <Upload className="h-3.5 w-3.5" /> Import CSV / Excel
                    </Button>
                    <Button size="sm" onClick={openCreateModal}>
                      <Plus className="h-3.5 w-3.5" /> Add Lead
                    </Button>
                  </div>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                    <th className="w-9 px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={(e) => setSelectedIds(e.target.checked ? leads.map((l) => l.id) : [])}
                      />
                    </th>
                    <th className="px-3 py-2.5">ID</th>
                    <th className="px-3 py-2.5">Student Name</th>
                    <th className="px-3 py-2.5">Contact</th>
                    <th className="px-3 py-2.5">Course Interest</th>
                    <th className="px-3 py-2.5">Source</th>
                    <th className="px-3 py-2.5">Marketer</th>
                    <th className="px-3 py-2.5">Calls</th>
                    <th className="px-3 py-2.5">Call Status</th>
                    <th className="px-3 py-2.5">Notes</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {leads.map((lead) => {
                    const meta = STATUS_META[lead.status] || STATUS_META.new;
                    return (
                      <tr key={lead.id} className="hover:bg-[#FAFAFA]">
                        <td className="px-3 py-2.5">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(lead.id)}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked ? [...prev, lead.id] : prev.filter((x) => x !== lead.id)
                              )
                            }
                          />
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                          {lead.id}
                        </td>
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => openCallDrawer(lead)}
                            className="text-left font-semibold text-[#101010] hover:text-[#FF5830]"
                          >
                            {lead.name}
                          </button>
                          {lead.city && <p className="text-[11px] text-[#6B7280]">{lead.city}</p>}
                        </td>
                        <td className="px-3 py-2.5">
                          {lead.phone ? (
                            <a
                              href={`tel:${lead.phone}`}
                              className="inline-flex items-center gap-1 font-mono text-[11px] font-medium tabular-nums text-[#101010] hover:text-[#FF5830]"
                            >
                              <Phone className="h-3 w-3 text-[#FF5830]" />
                              {lead.phone}
                            </a>
                          ) : (
                            <span className="text-[#9CA3AF]">—</span>
                          )}
                          {lead.email && <p className="text-[11px] text-[#6B7280]">{lead.email}</p>}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-[#374151]">
                          {lead.course?.title || lead.course_interest || "—"}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-mono text-[11px] text-[#6B7280]">{lead.source}</span>
                        </td>
                        <td className="px-3 py-2.5 text-[#374151]">
                          {lead.assigned_name || <span className="text-[#9CA3AF]">Unassigned</span>}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums text-[#374151]">
                          <span className="font-semibold">{lead.call_count}</span>
                          {lead.last_called_at && (
                            <p className="text-[10px] text-[#9CA3AF]">
                              {new Date(lead.last_called_at).toLocaleDateString()}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          {lead.status === "converted" ? (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold ${meta.bg} ${meta.text}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                              Converted
                            </span>
                          ) : (
                            <div
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 ${meta.bg}`}
                            >
                              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                              <select
                                aria-label={`Status for ${lead.name}`}
                                value={lead.status}
                                onChange={(e) => void handleInlineStatus(lead, e.target.value as CrmLeadStatus)}
                                className={`bg-transparent py-0.5 text-[11px] font-semibold focus:outline-none ${meta.text}`}
                              >
                                {EDITABLE_STATUSES.map((st) => (
                                  <option key={st} value={st} className="text-[#101010]">
                                    {STATUS_META[st].label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </td>
                        <td className="max-w-[180px] px-3 py-2.5 text-[11px] text-[#52545A]">
                          <p className="truncate" title={lead.notes || undefined}>
                            {lead.notes || "—"}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openCallDrawer(lead)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-semibold text-[#101010] hover:border-[#FF5830] hover:text-[#FF5830]"
                            >
                              <PhoneCall className="h-3 w-3" /> Call
                            </button>
                            {lead.status !== "converted" ? (
                              <button
                                type="button"
                                onClick={() => openConvertModal(lead)}
                                className="inline-flex items-center gap-1 rounded-md bg-[#101010] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#FF5830]"
                              >
                                <UserPlus className="h-3 w-3" /> Convert
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                                <Check className="h-3 w-3" /> #{lead.converted_user_id}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(lead)}
                              title="Edit row"
                              className="rounded-md p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#101010]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(lead)}
                              title="Delete row"
                              className="rounded-md p-1 text-[#6B7280] hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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

          {lastPage > 1 && (
            <div className="flex items-center justify-between border-t border-[#E5E7EB] bg-[#FAFAFA] px-4 py-2.5 text-xs text-[#52545A]">
              <span>
                Page <strong className="text-[#101010]">{page}</strong> of{" "}
                <strong className="text-[#101010]">{lastPage}</strong> ({total} records)
              </span>
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Button>
                <Button size="sm" variant="outline" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : activeTab === "analytics" ? (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white lg:col-span-7">
            <div className="border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
              <h2 className="text-sm font-bold text-[#101010]">Marketer Calling Leaderboard</h2>
              <p className="text-[11px] text-[#6B7280]">
                Calls made, interested leads, rejections, and student conversion rate by marketer
              </p>
            </div>
            {(overview?.by_marketer || []).length === 0 ? (
              <p className="py-10 text-center text-xs text-[#6B7280]">No marketer calling data recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] text-[11px] font-semibold uppercase text-[#6B7280]">
                      <th className="px-4 py-2.5">Marketer</th>
                      <th className="px-4 py-2.5">Leads</th>
                      <th className="px-4 py-2.5">Calls</th>
                      <th className="px-4 py-2.5">Interested</th>
                      <th className="px-4 py-2.5">Not Interested</th>
                      <th className="px-4 py-2.5">Converted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {overview?.by_marketer.map((m) => (
                      <tr key={m.marketer} className="hover:bg-[#FAFAFA]">
                        <td className="px-4 py-2.5 font-semibold text-[#101010]">{m.marketer}</td>
                        <td className="px-4 py-2.5 tabular-nums">{m.total_leads}</td>
                        <td className="px-4 py-2.5 tabular-nums">{m.total_calls}</td>
                        <td className="px-4 py-2.5 font-semibold tabular-nums text-emerald-700">{m.interested}</td>
                        <td className="px-4 py-2.5 font-semibold tabular-nums text-rose-700">{m.not_interested}</td>
                        <td className="px-4 py-2.5 font-bold tabular-nums text-[#FF5830]">{m.converted}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
              <div className="border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                <h2 className="text-sm font-bold text-[#101010]">Lead Sources</h2>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(overview?.by_source || []).map((s) => (
                  <div key={s.source} className="flex items-center justify-between px-4 py-2.5 text-xs">
                    <span className="font-mono font-semibold text-[#101010]">{s.source}</span>
                    <span className="tabular-nums text-[#52545A]">
                      <strong className="text-[#101010]">{s.total}</strong> leads ·{" "}
                      <strong className="text-[#FF5830]">{s.converted}</strong> converted
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
              <div className="border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                <h2 className="text-sm font-bold text-[#101010]">Recent Calls</h2>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(overview?.recent_calls || []).slice(0, 6).map((rc) => {
                  const meta = STATUS_META[rc.status] || STATUS_META.new;
                  return (
                    <div key={rc.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#101010]">{rc.name}</p>
                        <p className="truncate text-[11px] text-[#6B7280]">
                          {rc.assigned_name || "Marketer"} · {rc.notes || "Call logged"}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${meta.bg} ${meta.text}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
          <div className="flex flex-col gap-2 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#101010]">30-Day SQL Backups & Deleted Lead Archive</h2>
              <p className="text-[11px] text-[#6B7280]">
                All manual SQL snapshots and deleted / bulk-deleted leads are saved in SQL and automatically deleted after 30 days.
              </p>
            </div>
            <Button size="sm" onClick={() => void handleCreateSqlBackup()} disabled={creatingBackup}>
              <Plus className="h-3.5 w-3.5" /> {creatingBackup ? "Creating..." : "Create SQL Backup Now"}
            </Button>
          </div>

          {backupsLoading ? (
            <div className="p-4">
              <LoadingSkeleton rows={4} />
            </div>
          ) : backups.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No active backups"
                description="Create an SQL snapshot of your CRM database or delete leads (which auto-backup for 30 days)."
                action={
                  <Button size="sm" onClick={() => void handleCreateSqlBackup()}>
                    <Archive className="h-3.5 w-3.5" /> Create SQL Backup
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                    <th className="px-4 py-2.5">ID</th>
                    <th className="px-4 py-2.5">Backup Label</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Records</th>
                    <th className="px-4 py-2.5">SQL Size</th>
                    <th className="px-4 py-2.5">Created</th>
                    <th className="px-4 py-2.5">Auto-Deletes In</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {backups.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[#9CA3AF]">#{b.id}</td>
                      <td className="px-4 py-2.5 font-semibold text-[#101010]">{b.label}</td>
                      <td className="px-4 py-2.5">
                        <span className="rounded border border-[#E5E7EB] bg-[#FAFAFA] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#374151]">
                          {b.backup_type === "sql_snapshot" ? "SQL Snapshot" : "Deleted Archive"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 tabular-nums font-medium">{b.record_count} leads</td>
                      <td className="px-4 py-2.5 tabular-nums text-[#6B7280]">
                        {(b.file_size_bytes / 1024).toFixed(1)} KB
                      </td>
                      <td className="px-4 py-2.5 text-[#6B7280]">
                        {new Date(b.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded border border-[#FFD2C6] bg-[#FFF0EC] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#FF5830]">
                          {b.days_remaining}d left
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void apiDownloadCsv(
                                `/admin/crm/backups/${b.id}/download`,
                                `netcoder-crm-backup-${b.id}.sql`
                              )
                            }
                          >
                            <Download className="h-3 w-3" /> .SQL
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => void handleRestoreBackup(b)}>
                            <RotateCcw className="h-3 w-3" /> Restore
                          </Button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteBackup(b)}
                            title="Delete backup permanently"
                            className="rounded-md p-1 text-[#6B7280] hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Right-Hand Slide-Over Calling Drawer */}
      {drawerLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#E5E7EB] bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E5E7EB] px-5 py-4">
              <div>
                <p className="font-mono text-[11px] text-[#6B7280]">LEAD #{drawerLead.id}</p>
                <h2 className="text-base font-bold text-[#101010]">{drawerLead.name}</h2>
                <p className="mt-0.5 text-xs text-[#52545A]">
                  {drawerLead.course_interest || "No course specified"}
                  {drawerLead.city ? ` · ${drawerLead.city}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerLead(null)}
                className="rounded-md p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#101010]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Contact Strip */}
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-3 text-xs">
                <div>
                  <p className="text-[11px] text-[#6B7280]">Phone</p>
                  {drawerLead.phone ? (
                    <a
                      href={`tel:${drawerLead.phone}`}
                      className="mt-0.5 inline-flex items-center gap-1 font-mono font-semibold text-[#FF5830] hover:underline"
                    >
                      <Phone className="h-3 w-3" /> {drawerLead.phone}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-[#9CA3AF]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-[11px] text-[#6B7280]">Email</p>
                  <p className="mt-0.5 truncate font-medium text-[#101010]">{drawerLead.email || "—"}</p>
                </div>
              </div>

              {/* Log Call Form */}
              <form onSubmit={handleLogCall} className="space-y-3">
                <p className="text-xs font-bold text-[#101010]">Call Outcome</p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { val: "interested", label: "Interested" },
                      { val: "follow_up", label: "Follow Up" },
                      { val: "no_answer", label: "No Answer" },
                      { val: "not_interested", label: "Not Interested" },
                    ] as const
                  ).map((opt) => {
                    const active = callForm.status === opt.val;
                    return (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setCallForm({ ...callForm, status: opt.val })}
                        className={`rounded-md border px-3 py-2 text-left text-xs font-semibold transition ${
                          active
                            ? "border-[#FF5830] bg-[#FFF0EC] text-[#FF5830]"
                            : "border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Marketer Name">
                    <input
                      className={inputCls}
                      value={callForm.marketer_name}
                      onChange={(e) => setCallForm({ ...callForm, marketer_name: e.target.value })}
                      placeholder="Caller name"
                    />
                  </FormField>
                  <FormField label="Follow-Up Date">
                    <input
                      type="datetime-local"
                      className={inputCls}
                      value={callForm.next_follow_up_at}
                      onChange={(e) => setCallForm({ ...callForm, next_follow_up_at: e.target.value })}
                    />
                  </FormField>
                </div>

                <FormField label="Call Notes">
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={callForm.note}
                    onChange={(e) => setCallForm({ ...callForm, note: e.target.value })}
                    placeholder="Record student response, fee discussion, batch preference..."
                  />
                </FormField>

                <Button type="submit" disabled={loggingCall} className="w-full">
                  {loggingCall ? "Saving..." : "Save Call Log"}
                </Button>
              </form>

              {/* Call History */}
              <div className="border-t border-[#E5E7EB] pt-4">
                <p className="mb-2 text-xs font-bold text-[#101010]">
                  Call History ({drawerLead.call_count})
                </p>
                {!drawerLead.call_logs_json || drawerLead.call_logs_json.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">No calls logged yet.</p>
                ) : (
                  <div className="space-y-2">
                    {drawerLead.call_logs_json.map((entry, idx) => (
                      <div key={idx} className="rounded-md border border-[#E5E7EB] bg-[#FAFAFA] p-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#101010]">{entry.called_by}</span>
                          <span className="text-[11px] text-[#6B7280]">
                            {new Date(entry.called_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1 text-[#374151]">
                          <strong className="capitalize">{entry.status.replace("_", " ")}:</strong>{" "}
                          {entry.note || "No note"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#E5E7EB] bg-[#FAFAFA] px-5 py-3">
              <Button size="sm" variant="outline" onClick={() => openEditModal(drawerLead)}>
                <Pencil className="h-3.5 w-3.5" /> Edit Details
              </Button>
              {drawerLead.status !== "converted" ? (
                <Button size="sm" onClick={() => openConvertModal(drawerLead)}>
                  <UserPlus className="h-3.5 w-3.5" /> Convert to Student
                </Button>
              ) : (
                <span className="text-xs font-semibold text-emerald-700">
                  Converted (User #{drawerLead.converted_user_id})
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Lead Modal */}
      <Modal
        open={leadModalOpen}
        onClose={() => setLeadModalOpen(false)}
        title={editingLead ? `Edit Lead — ${editingLead.name}` : "Add Student Lead"}
        size="lg"
      >
        <form onSubmit={handleSaveLead} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Student Name">
              <input
                className={inputCls}
                required
                value={leadForm.name}
                onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
              />
            </FormField>
            <FormField label="Phone Number">
              <input
                className={inputCls}
                value={leadForm.phone}
                onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                placeholder="+91 9876543210"
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Email">
              <input
                type="email"
                className={inputCls}
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
              />
            </FormField>
            <FormField label="City">
              <input
                className={inputCls}
                value={leadForm.city}
                onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
              />
            </FormField>
            <FormField label="Course Interest">
              <input
                className={inputCls}
                value={leadForm.course_interest}
                onChange={(e) => setLeadForm({ ...leadForm, course_interest: e.target.value })}
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Marketer Name">
              <input
                className={inputCls}
                value={leadForm.assigned_name}
                onChange={(e) => setLeadForm({ ...leadForm, assigned_name: e.target.value })}
              />
            </FormField>
            <FormField label="Source">
              <select
                className={inputCls}
                value={leadForm.source}
                onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })}
              >
                <option value="manual">Manual</option>
                <option value="website">Website</option>
                <option value="instagram">Instagram</option>
                <option value="referral">Referral</option>
                <option value="walk_in">Walk-in</option>
                <option value="csv_import">CSV Import</option>
                <option value="excel_import">Excel Import</option>
              </select>
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={leadForm.status}
                onChange={(e) => setLeadForm({ ...leadForm, status: e.target.value as CrmLeadStatus })}
              >
                {EDITABLE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label="Notes">
            <textarea
              rows={3}
              className={inputCls}
              value={leadForm.notes}
              onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setLeadModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingLead}>
              {savingLead ? "Saving..." : editingLead ? "Save Changes" : "Create Lead"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Import CSV / Excel Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Student Leads (CSV or Excel .xlsx)"
        subtitle="Supported columns: Name, Phone, Email, City, Course Interest, Source, Status, Marketer, Notes."
      >
        <form onSubmit={handleImport} className="space-y-4">
          <FormField label="Spreadsheet File (.csv, .xlsx, .xls)">
            <input
              type="file"
              accept=".csv,.xlsx,.xls,.txt"
              required
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-dashed border-[#D1D5DB] bg-[#FAFAFA] p-4 text-xs text-[#101010]"
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Default Marketer (optional)">
              <input
                className={inputCls}
                value={importMarketer}
                onChange={(e) => setImportMarketer(e.target.value)}
                placeholder="Assign imported rows to..."
              />
            </FormField>
            <FormField label="Default Source (optional)">
              <input
                className={inputCls}
                value={importSource}
                onChange={(e) => setImportSource(e.target.value)}
                placeholder="e.g. campus_drive"
              />
            </FormField>
          </div>
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => void apiDownloadCsv("/admin/crm/leads/export?template=1", "netcoder-crm-template.csv")}
              className="text-xs font-semibold text-[#FF5830] hover:underline"
            >
              Download sample CSV template
            </button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setImportOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={importing || !importFile}>
                {importing ? "Importing..." : "Upload & Import"}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Convert to Student Modal */}
      <Modal
        open={Boolean(convertLead)}
        onClose={() => setConvertLead(null)}
        title={convertLead ? `Convert "${convertLead.name}" to Student` : "Convert Lead"}
        subtitle="Creates an active LMS Student account and optionally enrolls them in a course."
      >
        <form onSubmit={handleConvert} className="space-y-4">
          <FormField label="Student Email (auto-generated if blank)">
            <input
              type="email"
              className={inputCls}
              value={convertForm.email}
              onChange={(e) => setConvertForm({ ...convertForm, email: e.target.value })}
              placeholder="student@netcoder.in"
            />
          </FormField>
          <FormField label="Initial Password">
            <input
              className={inputCls}
              value={convertForm.password}
              onChange={(e) => setConvertForm({ ...convertForm, password: e.target.value })}
            />
          </FormField>
          <FormField label="Auto-Enroll in Course (optional)">
            <select
              className={inputCls}
              value={convertForm.course_id}
              onChange={(e) => setConvertForm({ ...convertForm, course_id: e.target.value })}
            >
              <option value="">Create student account only</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setConvertLead(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={converting}>
              {converting ? "Converting..." : "Convert to Student"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Custom Confirmation Popup Modal */}
      <Modal
        open={Boolean(confirmDialog)}
        onClose={() => {
          if (!confirmBusy) setConfirmDialog(null);
        }}
        title={confirmDialog?.title || "Confirm Action"}
        subtitle={confirmDialog?.subtitle}
        size="md"
      >
        {confirmDialog && (
          <div className="space-y-4">
            <div
              className={`flex items-start gap-3 rounded-lg border p-3.5 text-sm ${
                confirmDialog.tone === "danger"
                  ? "border-rose-200 bg-rose-50 text-rose-900"
                  : "border-[#FFD2C6] bg-[#FFF0EC] text-[#101010]"
              }`}
            >
              <AlertTriangle
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  confirmDialog.tone === "danger" ? "text-rose-600" : "text-[#FF5830]"
                }`}
              />
              <p className="leading-relaxed">{confirmDialog.message}</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={confirmBusy}
                onClick={() => setConfirmDialog(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant={confirmDialog.tone === "danger" ? "danger" : "primary"}
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
              >
                {confirmBusy ? "Processing..." : confirmDialog.confirmLabel}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
