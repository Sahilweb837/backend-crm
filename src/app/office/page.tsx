"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Building2,
  CalendarCheck,
  Check,
  CheckSquare,
  ClipboardList,
  DollarSign,
  Edit3,
  ExternalLink,
  LayoutGrid,
  Mail,
  Menu,
  MessageSquare,
  MessagesSquare,
  Phone,
  PhoneCall,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { HorizontalBarChart } from "@/components/charts/AnalyticsCharts";
import {
  Button,
  EmptyState,
  ErrorBanner,
  FormField,
  LoadingSkeleton,
  Modal,
  StatusBadge,
  inputCls,
} from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type {
  EmployeeAttendance,
  EmployeeLeave,
  EmployeeRecord,
  EmployeeSalary,
  EmployeeTask,
  OfficeClient,
  OfficeExpense,
  OfficeOverviewData,
} from "@/types/lms";

type OfficeTab = "expenses" | "clients" | "employees" | "operations" | "payroll";

const EXPENSE_CATEGORIES = [
  "rent",
  "utilities",
  "salaries",
  "software",
  "marketing",
  "equipment",
  "travel",
  "maintenance",
  "other",
];

export default function OfficeWorkspacePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { notify } = useToast();

  const [tab, setTab] = useState<OfficeTab>("expenses");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<OfficeOverviewData | null>(null);
  const [expenses, setExpenses] = useState<OfficeExpense[]>([]);
  const [clients, setClients] = useState<OfficeClient[]>([]);
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [tasks, setTasks] = useState<EmployeeTask[]>([]);
  const [attendance, setAttendance] = useState<EmployeeAttendance[]>([]);
  const [leaves, setLeaves] = useState<EmployeeLeave[]>([]);
  const [salaries, setSalaries] = useState<EmployeeSalary[]>([]);

  // Expense Modal
  const [expenseModal, setExpenseModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<OfficeExpense | null>(null);
  const [expenseForm, setExpenseForm] = useState({
    title: "",
    category: "utilities",
    vendor_name: "",
    amount: "",
    expense_date: new Date().toISOString().slice(0, 10),
    payment_mode: "upi" as OfficeExpense["payment_mode"],
    status: "paid" as OfficeExpense["status"],
    reference_no: "",
    notes: "",
  });

  // Client Modal
  const [clientModal, setClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState<OfficeClient | null>(null);
  const [clientForm, setClientForm] = useState({
    company_name: "",
    contact_name: "",
    phone: "",
    email: "",
    service_type: "Web & Software",
    assigned_employee_id: "",
    project_value: "0",
    paid_amount: "0",
    status: "active" as OfficeClient["status"],
    next_followup_date: "",
    notes: "",
  });

  // Employee Modal (Admin / Super Admin creates employee login & password)
  const [empModal, setEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState<EmployeeRecord | null>(null);
  const [empForm, setEmpForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    department: "Development",
    designation: "Executive",
    monthly_salary: "25000",
    monthly_leave_quota: "2",
    status: "active" as "active" | "suspended",
  });

  // Task Modal
  const [taskModal, setTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    employee_id: "",
    title: "",
    client_name: "",
    priority: "medium" as EmployeeTask["priority"],
    due_date: "",
    description: "",
  });

  // Attendance Modal
  const [attModal, setAttModal] = useState(false);
  const [attForm, setAttForm] = useState({
    employee_id: "",
    attendance_date: new Date().toISOString().slice(0, 10),
    status: "present" as EmployeeAttendance["status"],
    check_in_at: "09:30",
    check_out_at: "18:30",
    note: "",
  });

  // Salary Modal
  const [salModal, setSalModal] = useState(false);
  const [salForm, setSalForm] = useState({
    employee_id: "",
    salary_month: new Date().toISOString().slice(0, 7),
    base_salary: "25000",
    bonus: "0",
    deductions: "0",
    status: "pending" as EmployeeSalary["status"],
    payment_method: "bank_transfer" as EmployeeSalary["payment_method"],
    notes: "",
  });

  // Direct Message Modal
  const [msgModal, setMsgModal] = useState<{ id: number; name: string } | null>(null);
  const [msgForm, setMsgForm] = useState({ subject: "", body: "" });

  // Custom Confirm Delete Popup (no window.confirm)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/admin");
    } else if (!authLoading && (user?.role === "employee" || user?.role === "instructor")) {
      router.replace("/employee");
    } else if (!authLoading && user?.role === "student") {
      router.replace("/student");
    }
  }, [authLoading, user, router]);

  const loadAll = useCallback(async () => {
    if (!user || (user.role !== "admin" && user.role !== "super_admin")) return;
    setLoading(true);
    setError(null);
    try {
      const [ovRes, expRes, cliRes, empRes, taskRes, attRes, leaveRes, salRes] = await Promise.all([
        apiFetch<{ data: OfficeOverviewData }>("/admin/office/overview", { noCache: true }),
        apiFetch<{ data: OfficeExpense[] }>("/admin/office/expenses", { params: { search }, noCache: true }),
        apiFetch<{ data: OfficeClient[] }>("/admin/office/clients", { params: { search }, noCache: true }),
        apiFetch<{ data: EmployeeRecord[] }>("/admin/office/employees", { params: { month, search }, noCache: true }),
        apiFetch<{ data: EmployeeTask[] }>("/admin/office/tasks", { noCache: true }),
        apiFetch<{ data: EmployeeAttendance[] }>("/admin/office/attendance", { params: { month }, noCache: true }),
        apiFetch<{ data: EmployeeLeave[] }>("/admin/office/leaves", { noCache: true }),
        apiFetch<{ data: EmployeeSalary[] }>("/admin/office/salaries", { params: { month }, noCache: true }),
      ]);
      setOverview(ovRes.data);
      setExpenses(expRes.data || []);
      setClients(cliRes.data || []);
      setEmployees(empRes.data || []);
      setTasks(taskRes.data || []);
      setAttendance(attRes.data || []);
      setLeaves(leaveRes.data || []);
      setSalaries(salRes.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load Office & Expense console.");
    } finally {
      setLoading(false);
    }
  }, [user, month, search]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const askDelete = (title: string, message: string, onConfirm: () => Promise<void>) => {
    setConfirmDialog({ title, message, confirmLabel: "Delete", onConfirm });
  };

  // Expense Handlers
  const openExpenseModal = (e?: OfficeExpense) => {
    if (e) {
      setEditingExpense(e);
      setExpenseForm({
        title: e.title,
        category: e.category,
        vendor_name: e.vendor_name || "",
        amount: String(e.amount),
        expense_date: e.expense_date,
        payment_mode: e.payment_mode,
        status: e.status,
        reference_no: e.reference_no || "",
        notes: e.notes || "",
      });
    } else {
      setEditingExpense(null);
      setExpenseForm({
        title: "",
        category: "utilities",
        vendor_name: "",
        amount: "",
        expense_date: new Date().toISOString().slice(0, 10),
        payment_mode: "upi",
        status: "paid",
        reference_no: "",
        notes: "",
      });
    }
    setExpenseModal(true);
  };

  const saveExpense = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    try {
      const payload = { ...expenseForm, amount: Number(expenseForm.amount) };
      if (editingExpense) {
        await apiFetch(`/admin/office/expenses/${editingExpense.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        notify("success", "Expense updated");
      } else {
        await apiFetch("/admin/office/expenses", { method: "POST", body: JSON.stringify(payload) });
        notify("success", "Office expense added");
      }
      setExpenseModal(false);
      await loadAll();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save expense.");
    } finally {
      setBusy(false);
    }
  };

  // Client Handlers
  const openClientModal = (c?: OfficeClient) => {
    if (c) {
      setEditingClient(c);
      setClientForm({
        company_name: c.company_name,
        contact_name: c.contact_name,
        phone: c.phone || "",
        email: c.email || "",
        service_type: c.service_type,
        assigned_employee_id: c.assigned_employee_id ? String(c.assigned_employee_id) : "",
        project_value: String(c.project_value),
        paid_amount: String(c.paid_amount),
        status: c.status,
        next_followup_date: c.next_followup_date || "",
        notes: c.notes || "",
      });
    } else {
      setEditingClient(null);
      setClientForm({
        company_name: "",
        contact_name: "",
        phone: "",
        email: "",
        service_type: "Web & Software",
        assigned_employee_id: employees[0] ? String(employees[0].id) : "",
        project_value: "0",
        paid_amount: "0",
        status: "active",
        next_followup_date: "",
        notes: "",
      });
    }
    setClientModal(true);
  };

  const saveClient = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    try {
      const payload = {
        ...clientForm,
        assigned_employee_id: clientForm.assigned_employee_id ? Number(clientForm.assigned_employee_id) : null,
        project_value: Number(clientForm.project_value || 0),
        paid_amount: Number(clientForm.paid_amount || 0),
        next_followup_date: clientForm.next_followup_date || null,
        email: clientForm.email || null,
      };
      if (editingClient) {
        await apiFetch(`/admin/office/clients/${editingClient.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        notify("success", "Client updated");
      } else {
        await apiFetch("/admin/office/clients", { method: "POST", body: JSON.stringify(payload) });
        notify("success", "Client created");
      }
      setClientModal(false);
      await loadAll();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save client.");
    } finally {
      setBusy(false);
    }
  };

  // Employee Handlers
  const openEmpModal = (emp?: EmployeeRecord) => {
    if (emp) {
      setEditingEmp(emp);
      setEmpForm({
        name: emp.name,
        email: emp.email,
        password: "",
        phone: emp.phone || "",
        department: emp.employee_profile?.department || "Operations",
        designation: emp.employee_profile?.designation || "Executive",
        monthly_salary: String(emp.employee_profile?.monthly_salary ?? 25000),
        monthly_leave_quota: String(emp.employee_profile?.monthly_leave_quota ?? 2),
        status: emp.status === "suspended" ? "suspended" : "active",
      });
    } else {
      setEditingEmp(null);
      setEmpForm({
        name: "",
        email: "",
        password: "",
        phone: "",
        department: "Development",
        designation: "Executive",
        monthly_salary: "25000",
        monthly_leave_quota: "2",
        status: "active",
      });
    }
    setEmpModal(true);
  };

  const saveEmployee = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    try {
      const payload = {
        ...empForm,
        monthly_salary: Number(empForm.monthly_salary || 0),
        monthly_leave_quota: Number(empForm.monthly_leave_quota || 2),
        password: empForm.password || undefined,
      };
      if (editingEmp) {
        await apiFetch(`/admin/office/employees/${editingEmp.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        notify("success", "Employee updated");
      } else {
        await apiFetch("/admin/office/employees", { method: "POST", body: JSON.stringify(payload) });
        notify("success", "Employee created", `Login ready at /employee-login (${empForm.email})`);
      }
      setEmpModal(false);
      await loadAll();
    } catch (err) {
      notify("error", "Employee save failed", err instanceof ApiError ? err.message : "Unable to save employee.");
    } finally {
      setBusy(false);
    }
  };

  const saveTask = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/admin/office/tasks", {
        method: "POST",
        body: JSON.stringify({
          ...taskForm,
          employee_id: Number(taskForm.employee_id),
          due_date: taskForm.due_date || null,
        }),
      });
      notify("success", "Task assigned to employee");
      setTaskModal(false);
      await loadAll();
    } catch (err) {
      notify("error", "Task failed", err instanceof ApiError ? err.message : "Unable to assign task.");
    } finally {
      setBusy(false);
    }
  };

  const saveAttendance = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/admin/office/attendance", {
        method: "POST",
        body: JSON.stringify({ ...attForm, employee_id: Number(attForm.employee_id) }),
      });
      notify("success", "Attendance saved");
      setAttModal(false);
      await loadAll();
    } catch (err) {
      notify("error", "Attendance failed", err instanceof ApiError ? err.message : "Unable to save attendance.");
    } finally {
      setBusy(false);
    }
  };

  const reviewLeave = async (leaveId: number, status: "approved" | "rejected") => {
    try {
      await apiFetch(`/admin/office/leaves/${leaveId}/review`, {
        method: "POST",
        body: JSON.stringify({ status }),
      });
      notify("success", `Leave ${status}`);
      await loadAll();
    } catch (err) {
      notify("error", "Review failed", err instanceof ApiError ? err.message : "Unable to review leave.");
    }
  };

  const generateSalaries = async () => {
    try {
      const res = await apiFetch<{ message: string }>("/admin/office/salaries/generate", {
        method: "POST",
        body: JSON.stringify({ salary_month: month }),
      });
      notify("success", "Payroll generated", res.message);
      await loadAll();
    } catch (err) {
      notify("error", "Generation failed", err instanceof ApiError ? err.message : "Unable to generate salaries.");
    }
  };

  const saveSalary = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/admin/office/salaries", {
        method: "POST",
        body: JSON.stringify({
          ...salForm,
          employee_id: Number(salForm.employee_id),
          base_salary: Number(salForm.base_salary || 0),
          bonus: Number(salForm.bonus || 0),
          deductions: Number(salForm.deductions || 0),
        }),
      });
      notify("success", "Salary saved");
      setSalModal(false);
      await loadAll();
    } catch (err) {
      notify("error", "Salary save failed", err instanceof ApiError ? err.message : "Unable to save salary.");
    } finally {
      setBusy(false);
    }
  };

  const sendDirectMessage = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!msgModal) return;
    setBusy(true);
    try {
      await apiFetch("/messages", {
        method: "POST",
        body: JSON.stringify({
          recipient_id: msgModal.id,
          subject: msgForm.subject || "Admin Update",
          body: msgForm.body,
        }),
      });
      notify("success", `Message sent to ${msgModal.name}`);
      setMsgModal(null);
      setMsgForm({ subject: "", body: "" });
    } catch (err) {
      notify("error", "Send failed", err instanceof ApiError ? err.message : "Unable to send message.");
    } finally {
      setBusy(false);
    }
  };

  if (authLoading || !user || (user.role !== "admin" && user.role !== "super_admin")) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F8]">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#FFE1D9] border-t-[#FF5830]" />
      </div>
    );
  }

  const kpis = overview?.kpis;

  const officeNavItems: Array<{
    key: OfficeTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { key: "expenses", label: "Office Expenses", icon: Receipt, badge: expenses.length || undefined },
    { key: "clients", label: "Client Handling", icon: Building2, badge: clients.length || undefined },
    { key: "employees", label: "Employees & Logins", icon: Users, badge: employees.length || undefined },
    { key: "operations", label: "Work, Attendance & Leaves", icon: ClipboardList, badge: kpis?.pending_leaves || undefined },
    { key: "payroll", label: "Monthly Salaries", icon: Wallet },
  ];

  const expenseByCategory = EXPENSE_CATEGORIES.map((cat) => ({
    label: cat.toUpperCase(),
    value: expenses
      .filter((e) => e.category === cat)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0),
  })).filter((c) => c.value > 0);

  const renderOfficeSidebar = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between bg-white px-3 py-4">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2 border-b border-[#F0F1F3] px-1.5 pb-3.5">
          <Link href="/dashboard" className="flex items-center gap-2">
            <img src="/images/logo.png" alt="Netcoder Technology" className="h-8 w-auto max-w-[140px] object-contain" />
          </Link>
          <span className="rounded-md bg-[#101010] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
            Office
          </span>
        </div>

        <div>
          <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">
            Office &amp; Expense
          </p>
          <nav className="space-y-1">
            {officeNavItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    if (isMobile) setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                    active
                      ? "bg-[#FFF0EC] font-bold text-[#FF5830]"
                      : "font-medium text-[#4B4D54] hover:bg-[#F3F4F6] hover:text-[#101010]"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[#FF5830]" : "text-[#7B7E87]"}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        active ? "bg-[#FF5830] text-white" : "bg-[#F1F2F4] text-[#52545A]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">
            Admin Modules (New Tab)
          </p>
          <div className="space-y-0.5">
            {[
              { href: "/dashboard", label: "Admin Overview", icon: LayoutGrid },
              { href: "/reports", label: "Reports & Graphs", icon: BarChart3 },
              { href: "/tasks", label: "Task Management", icon: CheckSquare },
              { href: "/crm", label: "CRM & Calling", icon: PhoneCall },
              { href: "/netchat", label: "NetChat", icon: MessagesSquare },
              { href: "/roles-permissions", label: "Roles & RBAC", icon: ShieldCheck },
            ].map((ext) => {
              const Icon = ext.icon;
              return (
                <a
                  key={ext.href}
                  href={ext.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#4B4D54] transition hover:bg-[#F3F4F6] hover:text-[#101010]"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#7B7E87]" />
                    <span className="truncate">{ext.label}</span>
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-[#9CA3AF]" />
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-[#F0F1F3] pt-3 text-[11px] text-[#6B7280]">
        <p className="font-bold text-[#101010]">{user.name}</p>
        <p className="text-[10px] uppercase text-[#FF5830]">{user.role.replace("_", " ")}</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F7F8] text-[#101010]">
      {/* Desktop Office Sidebar */}
      <aside className="hidden w-[248px] shrink-0 border-r border-[#E5E7EB] bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderOfficeSidebar(false)}</div>
      </aside>

      {/* Mobile Office Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/35" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 h-full w-72 overflow-y-auto bg-white shadow-2xl">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-xl p-1.5 text-[#52545A] hover:bg-[#F3F4F6]"
            >
              <X className="h-5 w-5" />
            </button>
            {renderOfficeSidebar(true)}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Standalone Window Header */}
        <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-[#E5E7EB] p-2 text-[#52545A] hover:bg-[#F7F7F8] lg:hidden"
                aria-label="Open office menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-bold text-[#101010] sm:text-base">
                    Office Expense, Client CRM &amp; Staff Console
                  </h1>
                  <span className="rounded bg-[#101010] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                    {user.role === "super_admin" ? "Super Admin" : "Admin"}
                  </span>
                </div>
                <p className="text-[11px] text-[#6B7280]">Dedicated operations tab · Live MySQL sync</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/netchat"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101010] hover:border-[#FF5830]"
              >
                <MessagesSquare className="h-3.5 w-3.5 text-[#FF5830]" />
                NetChat
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
              <a
                href="/dashboard"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101010] hover:bg-[#FAFAFA]"
              >
                Admin Overview
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
              <Button variant="outline" size="sm" onClick={() => void loadAll()} disabled={loading}>
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6">
        {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

        {/* KPI Bar */}
        {kpis && (
          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Month Expenses</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#101010]">
                ₹{kpis.expense_this_month.toLocaleString()}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B7280]">
                Total ₹{kpis.expense_total.toLocaleString()} · Pending ₹{kpis.expense_pending.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Client Handling</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#101010]">
                {kpis.active_clients} <span className="text-xs font-normal text-[#6B7280]">/ {kpis.total_clients} active</span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B7280]">
                Value ₹{kpis.clients_value.toLocaleString()} · Due ₹{kpis.clients_due.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Employees</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#101010]">{kpis.active_employees}</p>
              <p className="mt-0.5 text-[11px] text-[#6B7280]">
                Login at <span className="font-mono text-[#FF5830]">/employee-login</span>
              </p>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Work &amp; Leaves</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#101010]">{kpis.open_tasks} open tasks</p>
              <p className="mt-0.5 text-[11px] text-[#FF5830] font-semibold">{kpis.pending_leaves} pending leave requests</p>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Payroll ({month})</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700">
                ₹{kpis.paid_salaries_month.toLocaleString()} paid
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B7280]">
                Pending ₹{kpis.unpaid_salaries_month.toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {/* Controls & Tabs */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "expenses", label: "Office Expenses", icon: Receipt },
                { key: "clients", label: "Client Handling", icon: Building2 },
                { key: "employees", label: "Employees & Logins", icon: Users },
                { key: "operations", label: "Work, Attendance & Leaves", icon: ClipboardList },
                { key: "payroll", label: "Monthly Salaries", icon: Wallet },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[#101010] bg-[#101010] text-white"
                      : "border-[#E5E7EB] bg-white text-[#4B4D54] hover:bg-[#FAFAFA]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search expenses, clients, staff..."
                className="w-52 rounded-md border border-[#D1D5DB] bg-white py-1.5 pl-8 pr-3 text-xs focus:border-[#FF5830] focus:outline-none"
              />
            </div>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium"
            />
          </div>
        </div>

        {loading && !overview ? (
          <LoadingSkeleton rows={6} />
        ) : (
          <>
            {/* Tab 1: Office Expenses */}
            {tab === "expenses" && (
              <div className="space-y-4">
                {expenseByCategory.length > 0 && (
                  <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#101010]">
                          Expense Breakdown by Category
                        </h3>
                        <p className="text-[11px] text-[#6B7280]">Live spend distribution across office categories</p>
                      </div>
                      <BarChart3 className="h-4 w-4 text-[#FF5830]" />
                    </div>
                    <HorizontalBarChart
                      valuePrefix="₹"
                      items={expenseByCategory.map((c, idx) => ({
                        label: c.label,
                        value: c.value,
                        color: idx === 0 ? "#FF5830" : "#101010",
                      }))}
                    />
                  </div>
                )}
              <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#101010]">Office Expense Ledger</h2>
                    <p className="text-[11px] text-[#6B7280]">Track rent, internet, software, equipment, utilities, and vendor payouts.</p>
                  </div>
                  <Button size="sm" onClick={() => openExpenseModal()}>
                    <Plus className="h-3.5 w-3.5" /> Add Expense
                  </Button>
                </div>
                {expenses.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="No expenses recorded"
                      description="Create your first office expense entry."
                      action={
                        <Button size="sm" onClick={() => openExpenseModal()}>
                          <Plus className="h-3.5 w-3.5" /> Add Expense
                        </Button>
                      }
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                          <th className="px-4 py-2.5">Date</th>
                          <th className="px-4 py-2.5">Expense Title</th>
                          <th className="px-4 py-2.5">Category</th>
                          <th className="px-4 py-2.5">Vendor</th>
                          <th className="px-4 py-2.5">Mode</th>
                          <th className="px-4 py-2.5">Amount</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {expenses.map((ex) => (
                          <tr key={ex.id} className="hover:bg-[#FAFAFA]">
                            <td className="px-4 py-2.5 font-mono text-[#6B7280]">{ex.expense_date}</td>
                            <td className="px-4 py-2.5">
                              <p className="font-semibold text-[#101010]">{ex.title}</p>
                              {ex.reference_no && <p className="text-[11px] text-[#6B7280]">Ref: {ex.reference_no}</p>}
                            </td>
                            <td className="px-4 py-2.5 capitalize">{ex.category}</td>
                            <td className="px-4 py-2.5 text-[#374151]">{ex.vendor_name || "—"}</td>
                            <td className="px-4 py-2.5 uppercase text-[11px] text-[#6B7280]">
                              {ex.payment_mode.replace(/_/g, " ")}
                            </td>
                            <td className="px-4 py-2.5 tabular-nums font-bold text-[#101010]">
                              ₹{Number(ex.amount).toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={ex.status} />
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openExpenseModal(ex)}
                                  className="rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#101010]"
                                  title="Edit"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    askDelete("Delete Expense", `Delete expense "${ex.title}" (₹${ex.amount})?`, async () => {
                                      await apiFetch(`/admin/office/expenses/${ex.id}`, { method: "DELETE" });
                                      notify("success", "Expense deleted");
                                      await loadAll();
                                    })
                                  }
                                  className="rounded p-1 text-[#6B7280] hover:bg-rose-50 hover:text-rose-600"
                                  title="Delete"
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
              </div>
            )}

            {/* Tab 2: Client Handling */}
            {tab === "clients" && (
              <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#101010]">Client Handling &amp; Project Accounts</h2>
                    <p className="text-[11px] text-[#6B7280]">Manage company clients, assign account handlers, track project dues, and follow-ups.</p>
                  </div>
                  <Button size="sm" onClick={() => openClientModal()}>
                    <Plus className="h-3.5 w-3.5" /> Add Client
                  </Button>
                </div>
                {clients.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="No clients yet"
                      description="Add agency or corporate clients to track deliverables and collections."
                      action={
                        <Button size="sm" onClick={() => openClientModal()}>
                          <Plus className="h-3.5 w-3.5" /> Add Client
                        </Button>
                      }
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                          <th className="px-4 py-2.5">Company &amp; Contact</th>
                          <th className="px-4 py-2.5">Service</th>
                          <th className="px-4 py-2.5">Handler</th>
                          <th className="px-4 py-2.5">Value / Paid / Due</th>
                          <th className="px-4 py-2.5">Follow-Up</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {clients.map((c) => {
                          const due = Math.max(0, Number(c.project_value) - Number(c.paid_amount));
                          return (
                            <tr key={c.id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-2.5">
                                <p className="font-semibold text-[#101010]">{c.company_name}</p>
                                <p className="text-[11px] text-[#6B7280]">
                                  {c.contact_name} {c.phone ? `· ${c.phone}` : ""}
                                </p>
                              </td>
                              <td className="px-4 py-2.5">{c.service_type}</td>
                              <td className="px-4 py-2.5 text-[#374151]">{c.assigned_employee?.name || "Unassigned"}</td>
                              <td className="px-4 py-2.5 tabular-nums">
                                <span className="font-bold text-[#101010]">₹{Number(c.project_value).toLocaleString()}</span>
                                <span className="block text-[11px] text-[#6B7280]">
                                  Paid ₹{Number(c.paid_amount).toLocaleString()} · Due{" "}
                                  <span className={due > 0 ? "font-semibold text-[#FF5830]" : "text-emerald-700"}>
                                    ₹{due.toLocaleString()}
                                  </span>
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-[#6B7280]">{c.next_followup_date || "—"}</td>
                              <td className="px-4 py-2.5">
                                <StatusBadge status={c.status} />
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <div className="inline-flex items-center gap-1">
                                  {c.phone && (
                                    <a
                                      href={`https://wa.me/${c.phone.replace(/\D/g, "")}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="rounded p-1 text-emerald-700 hover:bg-emerald-50"
                                      title="WhatsApp Client"
                                    >
                                      <Phone className="h-3.5 w-3.5" />
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => openClientModal(c)}
                                    className="rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#101010]"
                                    title="Edit"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      askDelete("Delete Client", `Delete client "${c.company_name}"?`, async () => {
                                        await apiFetch(`/admin/office/clients/${c.id}`, { method: "DELETE" });
                                        notify("success", "Client deleted");
                                        await loadAll();
                                      })
                                    }
                                    className="rounded p-1 text-[#6B7280] hover:bg-rose-50 hover:text-rose-600"
                                    title="Delete"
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
              </div>
            )}

            {/* Tab 3: Employees & Logins */}
            {tab === "employees" && (
              <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#101010]">Employee Directory &amp; Login Credentials</h2>
                    <p className="text-[11px] text-[#6B7280]">
                      Super Admin &amp; Admin can create employee accounts with email &amp; password for <span className="font-mono text-[#FF5830]">/employee-login</span>.
                    </p>
                  </div>
                  <Button size="sm" onClick={() => openEmpModal()}>
                    <Plus className="h-3.5 w-3.5" /> Create Employee Login
                  </Button>
                </div>
                {employees.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="No employees yet"
                      description="Create an employee login so staff can view tasks, attendance, leave requests, and salary."
                      action={
                        <Button size="sm" onClick={() => openEmpModal()}>
                          <Plus className="h-3.5 w-3.5" /> Create Employee
                        </Button>
                      }
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                          <th className="px-4 py-2.5">Code &amp; Name</th>
                          <th className="px-4 py-2.5">Login Email</th>
                          <th className="px-4 py-2.5">Department / Role</th>
                          <th className="px-4 py-2.5">Salary / Leave</th>
                          <th className="px-4 py-2.5">Open Work</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {employees.map((emp) => (
                          <tr key={emp.id} className="hover:bg-[#FAFAFA]">
                            <td className="px-4 py-2.5">
                              <p className="font-semibold text-[#101010]">{emp.name}</p>
                              <p className="font-mono text-[10px] text-[#6B7280]">
                                {emp.employee_profile?.employee_code || `EMP-${emp.id}`}
                              </p>
                            </td>
                            <td className="px-4 py-2.5">
                              <p className="font-mono text-[#101010]">{emp.email}</p>
                              {emp.phone && <p className="text-[11px] text-[#6B7280]">{emp.phone}</p>}
                            </td>
                            <td className="px-4 py-2.5">
                              <p className="font-medium">{emp.employee_profile?.designation || "Executive"}</p>
                              <p className="text-[11px] text-[#6B7280]">{emp.employee_profile?.department || "Operations"}</p>
                            </td>
                            <td className="px-4 py-2.5 tabular-nums">
                              <p className="font-bold">₹{Number(emp.employee_profile?.monthly_salary ?? 0).toLocaleString()}/mo</p>
                              <p className="text-[11px] text-[#6B7280]">
                                Quota: {emp.employee_profile?.monthly_leave_quota ?? 2}d/mo
                              </p>
                            </td>
                            <td className="px-4 py-2.5">
                              <span className="font-semibold">{emp.open_tasks_count ?? 0} tasks</span>
                              {(emp.pending_leaves_count ?? 0) > 0 && (
                                <span className="ml-1.5 rounded bg-[#FFF0EC] px-1.5 py-0.5 text-[10px] font-bold text-[#FF5830]">
                                  {emp.pending_leaves_count} leave req
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={emp.status} />
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setTaskForm({
                                      employee_id: String(emp.id),
                                      title: "",
                                      client_name: "",
                                      priority: "medium",
                                      due_date: "",
                                      description: "",
                                    });
                                    setTaskModal(true);
                                  }}
                                >
                                  + Task
                                </Button>
                                <button
                                  type="button"
                                  onClick={() => setMsgModal({ id: emp.id, name: emp.name })}
                                  className="rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#101010]"
                                  title="Message Employee"
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEmpModal(emp)}
                                  className="rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#101010]"
                                  title="Edit / Reset Password"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    askDelete(
                                      "Delete Employee Account",
                                      `Delete "${emp.name}" (${emp.email}) and revoke their employee login?`,
                                      async () => {
                                        await apiFetch(`/admin/office/employees/${emp.id}`, { method: "DELETE" });
                                        notify("success", "Employee deleted");
                                        await loadAll();
                                      }
                                    )
                                  }
                                  className="rounded p-1 text-[#6B7280] hover:bg-rose-50 hover:text-rose-600"
                                  title="Delete Employee"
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

            {/* Tab 4: Work Tasks, Attendance & Monthly Leaves */}
            {tab === "operations" && (
              <div className="space-y-5">
                {/* Pending & Recent Leave Requests */}
                <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                    <h2 className="text-sm font-bold text-[#101010]">Employee Monthly Leave Requests</h2>
                  </div>
                  {leaves.length === 0 ? (
                    <p className="p-4 text-xs text-[#6B7280]">No leave requests submitted.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                            <th className="px-4 py-2">Employee</th>
                            <th className="px-4 py-2">Type / Month</th>
                            <th className="px-4 py-2">Dates</th>
                            <th className="px-4 py-2">Reason</th>
                            <th className="px-4 py-2">Status</th>
                            <th className="px-4 py-2 text-right">Review</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E7EB]">
                          {leaves.map((l) => (
                            <tr key={l.id}>
                              <td className="px-4 py-2.5 font-semibold">{l.employee?.name}</td>
                              <td className="px-4 py-2.5 capitalize">
                                {l.leave_type} · <span className="font-mono">{l.leave_month}</span>
                              </td>
                              <td className="px-4 py-2.5">
                                {l.from_date} → {l.to_date} ({l.total_days}d)
                              </td>
                              <td className="px-4 py-2.5 max-w-xs text-[#374151]">{l.reason}</td>
                              <td className="px-4 py-2.5">
                                <StatusBadge status={l.status} />
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                {l.status === "pending" ? (
                                  <div className="inline-flex gap-1.5">
                                    <Button size="sm" onClick={() => void reviewLeave(l.id, "approved")}>
                                      <Check className="h-3 w-3" /> Approve
                                    </Button>
                                    <Button size="sm" variant="danger" onClick={() => void reviewLeave(l.id, "rejected")}>
                                      <X className="h-3 w-3" /> Reject
                                    </Button>
                                  </div>
                                ) : (
                                  <span className="text-[#6B7280]">{l.reviewer?.name || "Reviewed"}</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Tasks & Attendance Grid */}
                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                    <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                      <h2 className="text-sm font-bold text-[#101010]">Assigned Work Status</h2>
                      <Button
                        size="sm"
                        onClick={() => {
                          setTaskForm({
                            employee_id: employees[0] ? String(employees[0].id) : "",
                            title: "",
                            client_name: "",
                            priority: "medium",
                            due_date: "",
                            description: "",
                          });
                          setTaskModal(true);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" /> Assign Work
                      </Button>
                    </div>
                    <div className="divide-y divide-[#E5E7EB]">
                      {tasks.length === 0 ? (
                        <p className="p-4 text-xs text-[#6B7280]">No tasks assigned.</p>
                      ) : (
                        tasks.map((t) => (
                          <div key={t.id} className="flex items-start justify-between gap-3 px-4 py-3 text-xs">
                            <div>
                              <p className="font-semibold text-[#101010]">{t.title}</p>
                              <p className="text-[11px] text-[#6B7280]">
                                {t.employee?.name} · {t.client_name || "Internal"} · {t.progress_percent}%
                              </p>
                              {t.work_note && <p className="mt-1 text-[11px] text-[#374151]">Update: {t.work_note}</p>}
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={t.status} />
                              <button
                                type="button"
                                onClick={() =>
                                  askDelete("Delete Task", `Delete work task "${t.title}"?`, async () => {
                                    await apiFetch(`/admin/office/tasks/${t.id}`, { method: "DELETE" });
                                    notify("success", "Task deleted");
                                    await loadAll();
                                  })
                                }
                                className="rounded p-1 text-[#6B7280] hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                    <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                      <h2 className="text-sm font-bold text-[#101010]">Attendance Records ({month})</h2>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setAttForm({
                            employee_id: employees[0] ? String(employees[0].id) : "",
                            attendance_date: new Date().toISOString().slice(0, 10),
                            status: "present",
                            check_in_at: "09:30",
                            check_out_at: "18:30",
                            note: "",
                          });
                          setAttModal(true);
                        }}
                      >
                        <CalendarCheck className="h-3.5 w-3.5" /> Mark Attendance
                      </Button>
                    </div>
                    <div className="divide-y divide-[#E5E7EB]">
                      {attendance.length === 0 ? (
                        <p className="p-4 text-xs text-[#6B7280]">No attendance logs for {month}.</p>
                      ) : (
                        attendance.map((a) => (
                          <div key={a.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                            <div>
                              <p className="font-semibold text-[#101010]">{a.employee?.name}</p>
                              <p className="text-[11px] text-[#6B7280]">
                                {a.attendance_date} · In {a.check_in_at || "—"} / Out {a.check_out_at || "—"} ({a.work_hours}h)
                              </p>
                            </div>
                            <StatusBadge status={a.status} />
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 5: Monthly Salaries */}
            {tab === "payroll" && (
              <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#101010]">Monthly Employee Salaries ({month})</h2>
                    <p className="text-[11px] text-[#6B7280]">Generate payroll from employee salary packages, adjust bonus/deductions, and mark paid.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSalForm({
                          employee_id: employees[0] ? String(employees[0].id) : "",
                          salary_month: month,
                          base_salary: String(employees[0]?.employee_profile?.monthly_salary ?? 25000),
                          bonus: "0",
                          deductions: "0",
                          status: "pending",
                          payment_method: "bank_transfer",
                          notes: "",
                        });
                        setSalModal(true);
                      }}
                    >
                      <DollarSign className="h-3.5 w-3.5" /> Add / Adjust Salary
                    </Button>
                    <Button size="sm" onClick={() => void generateSalaries()}>
                      <Plus className="h-3.5 w-3.5" /> Generate {month} Payroll
                    </Button>
                  </div>
                </div>
                {salaries.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title={`No salary sheets for ${month}`}
                      description="Click Generate Payroll to auto-populate salaries from employee profiles."
                      action={
                        <Button size="sm" onClick={() => void generateSalaries()}>
                          Generate {month} Payroll
                        </Button>
                      }
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                          <th className="px-4 py-2.5">Employee</th>
                          <th className="px-4 py-2.5">Base</th>
                          <th className="px-4 py-2.5">Bonus</th>
                          <th className="px-4 py-2.5">Deductions</th>
                          <th className="px-4 py-2.5">Net Pay</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {salaries.map((s) => (
                          <tr key={s.id} className="hover:bg-[#FAFAFA]">
                            <td className="px-4 py-2.5 font-semibold text-[#101010]">{s.employee?.name}</td>
                            <td className="px-4 py-2.5 tabular-nums">₹{Number(s.base_salary).toLocaleString()}</td>
                            <td className="px-4 py-2.5 tabular-nums text-emerald-700">+₹{Number(s.bonus).toLocaleString()}</td>
                            <td className="px-4 py-2.5 tabular-nums text-rose-600">-₹{Number(s.deductions).toLocaleString()}</td>
                            <td className="px-4 py-2.5 tabular-nums font-bold">₹{Number(s.net_salary).toLocaleString()}</td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={s.status} />
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {s.status !== "paid" ? (
                                <Button
                                  size="sm"
                                  onClick={async () => {
                                    await apiFetch(`/admin/office/salaries/${s.id}/mark-paid`, { method: "POST" });
                                    notify("success", "Salary marked paid");
                                    await loadAll();
                                  }}
                                >
                                  Mark Paid
                                </Button>
                              ) : (
                                <span className="text-[#6B7280]">
                                  Paid {s.paid_at ? new Date(s.paid_at).toLocaleDateString() : ""}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Expense Modal */}
      <Modal
        open={expenseModal}
        onClose={() => setExpenseModal(false)}
        title={editingExpense ? "Edit Office Expense" : "Create Office Expense"}
      >
        <form onSubmit={saveExpense} className="space-y-3">
          <FormField label="Expense Title *">
            <input
              required
              className={inputCls}
              value={expenseForm.title}
              onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
              placeholder="Office Rent / Internet Bill / Cloud Hosting"
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Category">
              <select
                className={inputCls}
                value={expenseForm.category}
                onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.toUpperCase()}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Amount (₹) *">
              <input
                type="number"
                step="0.01"
                required
                className={inputCls}
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
              />
            </FormField>
            <FormField label="Vendor / Payee">
              <input
                className={inputCls}
                value={expenseForm.vendor_name}
                onChange={(e) => setExpenseForm({ ...expenseForm, vendor_name: e.target.value })}
              />
            </FormField>
            <FormField label="Date *">
              <input
                type="date"
                required
                className={inputCls}
                value={expenseForm.expense_date}
                onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
              />
            </FormField>
            <FormField label="Payment Mode">
              <select
                className={inputCls}
                value={expenseForm.payment_mode}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, payment_mode: e.target.value as OfficeExpense["payment_mode"] })
                }
              >
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Card</option>
                <option value="cash">Cash</option>
              </select>
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={expenseForm.status}
                onChange={(e) => setExpenseForm({ ...expenseForm, status: e.target.value as OfficeExpense["status"] })}
              >
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="reimbursed">Reimbursed</option>
              </select>
            </FormField>
          </div>
          <FormField label="Reference No / Notes">
            <input
              className={inputCls}
              value={expenseForm.reference_no}
              onChange={(e) => setExpenseForm({ ...expenseForm, reference_no: e.target.value })}
              placeholder="Invoice / UTR reference"
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setExpenseModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving..." : "Save Expense"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Client Modal */}
      <Modal
        open={clientModal}
        onClose={() => setClientModal(false)}
        title={editingClient ? "Edit Client Account" : "Add New Client"}
        size="lg"
      >
        <form onSubmit={saveClient} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Company Name *">
              <input
                required
                className={inputCls}
                value={clientForm.company_name}
                onChange={(e) => setClientForm({ ...clientForm, company_name: e.target.value })}
              />
            </FormField>
            <FormField label="Contact Person *">
              <input
                required
                className={inputCls}
                value={clientForm.contact_name}
                onChange={(e) => setClientForm({ ...clientForm, contact_name: e.target.value })}
              />
            </FormField>
            <FormField label="Phone">
              <input
                className={inputCls}
                value={clientForm.phone}
                onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
              />
            </FormField>
            <FormField label="Email">
              <input
                type="email"
                className={inputCls}
                value={clientForm.email}
                onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
              />
            </FormField>
            <FormField label="Service Type *">
              <input
                required
                className={inputCls}
                value={clientForm.service_type}
                onChange={(e) => setClientForm({ ...clientForm, service_type: e.target.value })}
              />
            </FormField>
            <FormField label="Assigned Employee">
              <select
                className={inputCls}
                value={clientForm.assigned_employee_id}
                onChange={(e) => setClientForm({ ...clientForm, assigned_employee_id: e.target.value })}
              >
                <option value="">Unassigned</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Project Value (₹)">
              <input
                type="number"
                className={inputCls}
                value={clientForm.project_value}
                onChange={(e) => setClientForm({ ...clientForm, project_value: e.target.value })}
              />
            </FormField>
            <FormField label="Paid Amount (₹)">
              <input
                type="number"
                className={inputCls}
                value={clientForm.paid_amount}
                onChange={(e) => setClientForm({ ...clientForm, paid_amount: e.target.value })}
              />
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={clientForm.status}
                onChange={(e) => setClientForm({ ...clientForm, status: e.target.value as OfficeClient["status"] })}
              >
                <option value="lead">Lead</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
                <option value="closed">Closed</option>
              </select>
            </FormField>
            <FormField label="Next Follow-Up Date">
              <input
                type="date"
                className={inputCls}
                value={clientForm.next_followup_date}
                onChange={(e) => setClientForm({ ...clientForm, next_followup_date: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Client Handling Notes">
            <textarea
              rows={2}
              className={inputCls}
              value={clientForm.notes}
              onChange={(e) => setClientForm({ ...clientForm, notes: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setClientModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving..." : "Save Client"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create / Edit Employee Modal */}
      <Modal
        open={empModal}
        onClose={() => setEmpModal(false)}
        title={editingEmp ? "Edit Employee & Password" : "Create Employee Login"}
        subtitle="Staff sign in using this email & password at /employee-login"
        size="lg"
      >
        <form onSubmit={saveEmployee} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Full Name *">
              <input
                required
                className={inputCls}
                value={empForm.name}
                onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
              />
            </FormField>
            <FormField label="Login Email *">
              <input
                type="email"
                required
                className={inputCls}
                value={empForm.email}
                onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                placeholder="name@netcoder.in"
              />
            </FormField>
            <FormField label={editingEmp ? "Reset Password (leave blank to keep)" : "Login Password *"}>
              <input
                type="password"
                required={!editingEmp}
                className={inputCls}
                value={empForm.password}
                onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })}
                placeholder="Minimum 3 characters"
              />
            </FormField>
            <FormField label="Phone">
              <input
                className={inputCls}
                value={empForm.phone}
                onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
              />
            </FormField>
            <FormField label="Department *">
              <input
                required
                className={inputCls}
                value={empForm.department}
                onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
              />
            </FormField>
            <FormField label="Designation *">
              <input
                required
                className={inputCls}
                value={empForm.designation}
                onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
              />
            </FormField>
            <FormField label="Monthly Salary (₹) *">
              <input
                type="number"
                required
                className={inputCls}
                value={empForm.monthly_salary}
                onChange={(e) => setEmpForm({ ...empForm, monthly_salary: e.target.value })}
              />
            </FormField>
            <FormField label="Monthly Leave Quota (days)">
              <input
                type="number"
                className={inputCls}
                value={empForm.monthly_leave_quota}
                onChange={(e) => setEmpForm({ ...empForm, monthly_leave_quota: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEmpModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving..." : editingEmp ? "Update Employee" : "Create Employee Login"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Work Modal */}
      <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Assign Work to Employee">
        <form onSubmit={saveTask} className="space-y-3">
          <FormField label="Employee *">
            <select
              required
              className={inputCls}
              value={taskForm.employee_id}
              onChange={(e) => setTaskForm({ ...taskForm, employee_id: e.target.value })}
            >
              <option value="">Select employee</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.employee_profile?.department || "Staff"})
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Task Title *">
            <input
              required
              className={inputCls}
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="Client Name">
              <input
                className={inputCls}
                value={taskForm.client_name}
                onChange={(e) => setTaskForm({ ...taskForm, client_name: e.target.value })}
              />
            </FormField>
            <FormField label="Priority">
              <select
                className={inputCls}
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as EmployeeTask["priority"] })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </FormField>
            <FormField label="Due Date">
              <input
                type="date"
                className={inputCls}
                value={taskForm.due_date}
                onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Instructions">
            <textarea
              rows={2}
              className={inputCls}
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setTaskModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Assign Task
            </Button>
          </div>
        </form>
      </Modal>

      {/* Mark Attendance Modal */}
      <Modal open={attModal} onClose={() => setAttModal(false)} title="Mark Employee Attendance">
        <form onSubmit={saveAttendance} className="space-y-3">
          <FormField label="Employee *">
            <select
              required
              className={inputCls}
              value={attForm.employee_id}
              onChange={(e) => setAttForm({ ...attForm, employee_id: e.target.value })}
            >
              <option value="">Select employee</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Date *">
              <input
                type="date"
                required
                className={inputCls}
                value={attForm.attendance_date}
                onChange={(e) => setAttForm({ ...attForm, attendance_date: e.target.value })}
              />
            </FormField>
            <FormField label="Status *">
              <select
                className={inputCls}
                value={attForm.status}
                onChange={(e) => setAttForm({ ...attForm, status: e.target.value as EmployeeAttendance["status"] })}
              >
                <option value="present">Present</option>
                <option value="wfh">WFH</option>
                <option value="half_day">Half Day</option>
                <option value="leave">Leave</option>
                <option value="absent">Absent</option>
              </select>
            </FormField>
            <FormField label="Check In">
              <input
                className={inputCls}
                value={attForm.check_in_at}
                onChange={(e) => setAttForm({ ...attForm, check_in_at: e.target.value })}
              />
            </FormField>
            <FormField label="Check Out">
              <input
                className={inputCls}
                value={attForm.check_out_at}
                onChange={(e) => setAttForm({ ...attForm, check_out_at: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAttModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Save Attendance
            </Button>
          </div>
        </form>
      </Modal>

      {/* Salary Modal */}
      <Modal open={salModal} onClose={() => setSalModal(false)} title="Save Employee Salary">
        <form onSubmit={saveSalary} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Employee *">
              <select
                required
                className={inputCls}
                value={salForm.employee_id}
                onChange={(e) => setSalForm({ ...salForm, employee_id: e.target.value })}
              >
                <option value="">Select employee</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Salary Month *">
              <input
                type="month"
                required
                className={inputCls}
                value={salForm.salary_month}
                onChange={(e) => setSalForm({ ...salForm, salary_month: e.target.value })}
              />
            </FormField>
            <FormField label="Base Salary (₹)">
              <input
                type="number"
                required
                className={inputCls}
                value={salForm.base_salary}
                onChange={(e) => setSalForm({ ...salForm, base_salary: e.target.value })}
              />
            </FormField>
            <FormField label="Bonus (₹)">
              <input
                type="number"
                className={inputCls}
                value={salForm.bonus}
                onChange={(e) => setSalForm({ ...salForm, bonus: e.target.value })}
              />
            </FormField>
            <FormField label="Deductions (₹)">
              <input
                type="number"
                className={inputCls}
                value={salForm.deductions}
                onChange={(e) => setSalForm({ ...salForm, deductions: e.target.value })}
              />
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={salForm.status}
                onChange={(e) => setSalForm({ ...salForm, status: e.target.value as EmployeeSalary["status"] })}
              >
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="paid">Paid</option>
              </select>
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setSalModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Save Salary
            </Button>
          </div>
        </form>
      </Modal>

      {/* Send Message to Employee Modal */}
      <Modal
        open={Boolean(msgModal)}
        onClose={() => setMsgModal(null)}
        title={`Message ${msgModal?.name || "Employee"}`}
      >
        <form onSubmit={sendDirectMessage} className="space-y-3">
          <FormField label="Subject">
            <input
              className={inputCls}
              value={msgForm.subject}
              onChange={(e) => setMsgForm({ ...msgForm, subject: e.target.value })}
              placeholder="Work update / Salary notice"
            />
          </FormField>
          <FormField label="Message *">
            <textarea
              rows={3}
              required
              className={inputCls}
              value={msgForm.body}
              onChange={(e) => setMsgForm({ ...msgForm, body: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setMsgModal(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              <Send className="h-3.5 w-3.5" /> Send Message
            </Button>
          </div>
        </form>
      </Modal>

      {/* Custom Delete Confirmation Popup */}
      <Modal
        open={Boolean(confirmDialog)}
        onClose={() => {
          if (!busy) setConfirmDialog(null);
        }}
        title={confirmDialog?.title || "Confirm Delete"}
      >
        {confirmDialog && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <p>{confirmDialog.message}</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirmDialog(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Deleting..." : confirmDialog.confirmLabel}
              </Button>
            </div>
          </div>
        )}
      </Modal>
      </div>
    </div>
  );
}
