"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  LogIn,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Send,
  Wallet,
} from "lucide-react";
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
  AppNotification,
  EmployeeAttendance,
  EmployeeDashboardData,
  EmployeeLeave,
  EmployeeSalary,
  EmployeeTask,
  MessageItem,
  PaginatedResponse,
} from "@/types/lms";

type EmployeeTab = "tasks" | "attendance" | "leaves" | "salaries" | "messages";

export default function EmployeePortalPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const { notify } = useToast();

  const [activeTab, setActiveTab] = useState<EmployeeTab>("tasks");
  const [dashboard, setDashboard] = useState<EmployeeDashboardData | null>(null);
  const [tasks, setTasks] = useState<EmployeeTask[]>([]);
  const [attendance, setAttendance] = useState<EmployeeAttendance[]>([]);
  const [attendanceMonth, setAttendanceMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [leaves, setLeaves] = useState<EmployeeLeave[]>([]);
  const [salaries, setSalaries] = useState<EmployeeSalary[]>([]);
  const [monthlyPackage, setMonthlyPackage] = useState(0);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [directory, setDirectory] = useState<Array<{ id: number; name: string; email: string; role: string }>>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clockBusy, setClockBusy] = useState(false);

  // Task Update Modal
  const [editingTask, setEditingTask] = useState<EmployeeTask | null>(null);
  const [taskForm, setTaskForm] = useState({
    status: "in_progress" as EmployeeTask["status"],
    progress_percent: "50",
    work_note: "",
  });
  const [savingTask, setSavingTask] = useState(false);

  // Leave Apply Modal
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leave_type: "casual" as EmployeeLeave["leave_type"],
    from_date: new Date().toISOString().slice(0, 10),
    to_date: new Date().toISOString().slice(0, 10),
    reason: "",
  });
  const [applyingLeave, setApplyingLeave] = useState(false);

  // Message Modal
  const [msgModalOpen, setMsgModalOpen] = useState(false);
  const [msgForm, setMsgForm] = useState({ recipient_id: "", subject: "", body: "" });
  const [sendingMsg, setSendingMsg] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/employee-login");
    }
  }, [authLoading, user, router]);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [dashRes, tasksRes, attRes, leavesRes, salRes, msgRes, notifRes, dirRes] = await Promise.all([
        apiFetch<{ data: EmployeeDashboardData }>("/employee/dashboard", { noCache: true }),
        apiFetch<{ data: EmployeeTask[] }>("/employee/tasks", { noCache: true }),
        apiFetch<{ data: EmployeeAttendance[] }>("/employee/attendance", {
          params: { month: attendanceMonth },
          noCache: true,
        }),
        apiFetch<{ data: EmployeeLeave[] }>("/employee/leaves", { noCache: true }),
        apiFetch<{ data: EmployeeSalary[]; monthly_package: number }>("/employee/salaries", { noCache: true }),
        apiFetch<PaginatedResponse<MessageItem>>("/messages", { params: { box: "all", per_page: 25 }, noCache: true }),
        apiFetch<PaginatedResponse<AppNotification>>("/notifications", { params: { per_page: 12 }, noCache: true }),
        apiFetch<{ data: Array<{ id: number; name: string; email: string; role: string }> }>("/users/directory"),
      ]);
      setDashboard(dashRes.data);
      setTasks(tasksRes.data || []);
      setAttendance(attRes.data || []);
      setLeaves(leavesRes.data || []);
      setSalaries(salRes.data || []);
      setMonthlyPackage(salRes.monthly_package || 0);
      setMessages(msgRes.data || []);
      setNotifications(notifRes.data || []);
      const admins = (dirRes.data || []).filter((u) => u.id !== user.id);
      setDirectory(admins);
      if (admins.length > 0 && !msgForm.recipient_id) {
        const preferred = admins.find((u) => u.role === "super_admin" || u.role === "admin") || admins[0];
        setMsgForm((prev) => ({ ...prev, recipient_id: String(preferred.id) }));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load employee workspace.");
    } finally {
      setLoading(false);
    }
  }, [user, attendanceMonth, msgForm.recipient_id]);

  useEffect(() => {
    if (user) {
      void loadAll();
    }
  }, [user, loadAll]);

  const handleClock = async (action: "check-in" | "check-out", mode: "present" | "wfh" = "present") => {
    setClockBusy(true);
    try {
      const res = await apiFetch<{ message: string }>(`/employee/attendance/${action}`, {
        method: "POST",
        body: action === "check-in" ? JSON.stringify({ status: mode }) : undefined,
      });
      notify("success", action === "check-in" ? "Checked In" : "Checked Out", res.message);
      await loadAll();
    } catch (err) {
      notify("error", "Attendance action failed", err instanceof ApiError ? err.message : "Unable to update attendance.");
    } finally {
      setClockBusy(false);
    }
  };

  const openTaskModal = (task: EmployeeTask) => {
    setEditingTask(task);
    setTaskForm({
      status: task.status,
      progress_percent: String(task.progress_percent),
      work_note: task.work_note || "",
    });
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    setSavingTask(true);
    try {
      await apiFetch(`/employee/tasks/${editingTask.id}`, {
        method: "PUT",
        body: JSON.stringify({
          status: taskForm.status,
          progress_percent: Number(taskForm.progress_percent),
          work_note: taskForm.work_note || null,
        }),
      });
      notify("success", "Work status updated");
      setEditingTask(null);
      await loadAll();
    } catch (err) {
      notify("error", "Update failed", err instanceof ApiError ? err.message : "Unable to update work status.");
    } finally {
      setSavingTask(false);
    }
  };

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplyingLeave(true);
    try {
      const res = await apiFetch<{ message: string }>("/employee/leaves", {
        method: "POST",
        body: JSON.stringify(leaveForm),
      });
      notify("success", "Leave submitted", res.message);
      setLeaveModalOpen(false);
      setLeaveForm({
        leave_type: "casual",
        from_date: new Date().toISOString().slice(0, 10),
        to_date: new Date().toISOString().slice(0, 10),
        reason: "",
      });
      await loadAll();
    } catch (err) {
      notify("error", "Leave request failed", err instanceof ApiError ? err.message : "Unable to submit leave.");
    } finally {
      setApplyingLeave(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingMsg(true);
    try {
      await apiFetch("/messages", {
        method: "POST",
        body: JSON.stringify({
          recipient_id: Number(msgForm.recipient_id),
          subject: msgForm.subject || "Staff Update",
          body: msgForm.body,
        }),
      });
      notify("success", "Message sent");
      setMsgModalOpen(false);
      setMsgForm((prev) => ({ ...prev, subject: "", body: "" }));
      await loadAll();
    } catch (err) {
      notify("error", "Send failed", err instanceof ApiError ? err.message : "Unable to send message.");
    } finally {
      setSendingMsg(false);
    }
  };

  const markMsgRead = async (id: number) => {
    try {
      await apiFetch(`/messages/${id}/read`, { method: "POST" });
      await loadAll();
    } catch {
      // Ignore
    }
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F8]">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#FFE1D9] border-t-[#FF5830]" />
      </div>
    );
  }

  const todayAtt = dashboard?.today_attendance;
  const profile = dashboard?.profile;

  return (
    <div className="min-h-screen bg-[#F7F7F8] text-[#101010]">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/images/logo.png" alt="Netcoder Technology" className="h-8 w-auto object-contain" />
            <div className="h-5 w-px bg-[#E5E7EB]" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#101010]">Employee Workspace</span>
                {profile?.employee_code && (
                  <span className="rounded border border-[#E5E7EB] bg-[#FAFAFA] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#52545A]">
                    {profile.employee_code}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#6B7280]">
                {user.name} · {profile?.designation || user.role} ({profile?.department || "Operations"})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(user.role === "admin" || user.role === "super_admin") && (
              <Link
                href="/office"
                className="rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] hover:bg-[#F7F7F8]"
              >
                Open Admin Office →
              </Link>
            )}
            <Button variant="outline" size="sm" onClick={() => void loadAll()} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await logout();
                router.replace("/employee-login");
              }}
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

        {/* Top Attendance Clock & KPI Strip */}
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span className="font-semibold">Today&apos;s Attendance</span>
              <Clock className="h-4 w-4 text-[#FF5830]" />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              {todayAtt?.check_in_at ? (
                <div>
                  <p className="text-sm font-bold text-[#101010]">
                    In: {todayAtt.check_in_at} {todayAtt.check_out_at ? `· Out: ${todayAtt.check_out_at}` : ""}
                  </p>
                  <div className="mt-1">
                    <StatusBadge status={todayAtt.status} />
                  </div>
                </div>
              ) : (
                <p className="text-sm font-semibold text-[#6B7280]">Not checked in yet</p>
              )}
              <div className="flex flex-col gap-1">
                {!todayAtt?.check_in_at ? (
                  <>
                    <Button size="sm" onClick={() => void handleClock("check-in", "present")} disabled={clockBusy}>
                      <LogIn className="h-3 w-3" /> Check In
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleClock("check-in", "wfh")}
                      disabled={clockBusy}
                    >
                      WFH
                    </Button>
                  </>
                ) : !todayAtt.check_out_at ? (
                  <Button size="sm" variant="secondary" onClick={() => void handleClock("check-out")} disabled={clockBusy}>
                    Check Out
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span className="font-semibold">Work Status</span>
              <ClipboardList className="h-4 w-4 text-[#FF5830]" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#101010]">
              {dashboard?.tasks_summary.active ?? 0}{" "}
              <span className="text-xs font-normal text-[#6B7280]">active tasks</span>
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              {dashboard?.tasks_summary.completed ?? 0} completed · {dashboard?.tasks_summary.total ?? 0} total assigned
            </p>
          </div>

          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span className="font-semibold">Monthly Leave ({dashboard?.leave_summary.month || "Current"})</span>
              <CalendarCheck className="h-4 w-4 text-[#FF5830]" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#101010]">
              {dashboard?.leave_summary.used ?? 0} / {dashboard?.leave_summary.quota ?? 2}{" "}
              <span className="text-xs font-normal text-[#6B7280]">days used</span>
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              {dashboard?.leave_summary.pending ?? 0} pending approval · {dashboard?.attendance_summary.present ?? 0} present days
            </p>
          </div>

          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span className="font-semibold">Latest Salary Status</span>
              <Wallet className="h-4 w-4 text-[#FF5830]" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#101010]">
              ₹{Number(dashboard?.latest_salary?.net_salary ?? monthlyPackage ?? 0).toLocaleString()}
            </p>
            <div className="mt-1 flex items-center gap-2 text-xs text-[#6B7280]">
              <span>{dashboard?.latest_salary?.salary_month || "Package"}</span>
              {dashboard?.latest_salary && <StatusBadge status={dashboard.latest_salary.status} />}
            </div>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "tasks", label: "Work Status", icon: Briefcase },
                { key: "attendance", label: "Attendance Record", icon: CalendarCheck },
                { key: "leaves", label: "Monthly Leave Apply", icon: FileText },
                { key: "salaries", label: "Salary Status", icon: Wallet },
                {
                  key: "messages",
                  label: `Messages & Updates${dashboard?.unread_messages ? ` (${dashboard.unread_messages})` : ""}`,
                  icon: Mail,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[#101010] bg-[#101010] text-white"
                      : "border-[#E5E7EB] bg-white text-[#4B4D54] hover:bg-[#FAFAFA]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setMsgModalOpen(true)}>
              <Send className="h-3.5 w-3.5" /> Message Admin
            </Button>
            <Button size="sm" onClick={() => setLeaveModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Apply Leave
            </Button>
          </div>
        </div>

        {loading && !dashboard ? (
          <LoadingSkeleton rows={5} />
        ) : (
          <>
            {/* Tab 1: Work Status */}
            {activeTab === "tasks" && (
              <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#101010]">Assigned Work &amp; Progress</h2>
                    <p className="text-[11px] text-[#6B7280]">Update task status, progress %, and work notes for your manager.</p>
                  </div>
                </div>
                {tasks.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="No work assigned yet"
                      description="Tasks assigned by Super Admin or Admin will appear here."
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                          <th className="px-4 py-2.5">Task</th>
                          <th className="px-4 py-2.5">Client</th>
                          <th className="px-4 py-2.5">Priority</th>
                          <th className="px-4 py-2.5">Progress</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5">Due Date</th>
                          <th className="px-4 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {tasks.map((t) => (
                          <tr key={t.id} className="hover:bg-[#FAFAFA]">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#101010]">{t.title}</p>
                              {t.work_note && <p className="mt-0.5 text-[11px] text-[#6B7280]">Note: {t.work_note}</p>}
                            </td>
                            <td className="px-4 py-3 text-[#374151]">{t.client_name || "Internal"}</td>
                            <td className="px-4 py-3">
                              <StatusBadge status={t.priority} />
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E5E7EB]">
                                  <div
                                    className="h-full bg-[#FF5830]"
                                    style={{ width: `${Math.min(100, t.progress_percent)}%` }}
                                  />
                                </div>
                                <span className="tabular-nums text-[11px] font-semibold">{t.progress_percent}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={t.status} />
                            </td>
                            <td className="px-4 py-3 text-[#6B7280]">{t.due_date || "—"}</td>
                            <td className="px-4 py-3 text-right">
                              <Button size="sm" variant="outline" onClick={() => openTaskModal(t)}>
                                Update Status
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Attendance Record */}
            {activeTab === "attendance" && (
              <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#101010]">Attendance Record</h2>
                    <p className="text-[11px] text-[#6B7280]">
                      Present: {dashboard?.attendance_summary.present ?? 0} · WFH: {dashboard?.attendance_summary.wfh ?? 0} · Half Day: {dashboard?.attendance_summary.half_day ?? 0} · Total Hours: {dashboard?.attendance_summary.total_hours ?? 0}h
                    </p>
                  </div>
                  <input
                    type="month"
                    value={attendanceMonth}
                    onChange={(e) => setAttendanceMonth(e.target.value)}
                    className="rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium"
                  />
                </div>
                {attendance.length === 0 ? (
                  <div className="p-6">
                    <EmptyState title="No attendance records for this month" description="Check in from the top bar or ask Admin to mark attendance." />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                          <th className="px-4 py-2.5">Date</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5">Check In</th>
                          <th className="px-4 py-2.5">Check Out</th>
                          <th className="px-4 py-2.5">Hours</th>
                          <th className="px-4 py-2.5">Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {attendance.map((a) => (
                          <tr key={a.id} className="hover:bg-[#FAFAFA]">
                            <td className="px-4 py-2.5 font-semibold text-[#101010]">{a.attendance_date}</td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={a.status} />
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[#374151]">{a.check_in_at || "—"}</td>
                            <td className="px-4 py-2.5 font-mono text-[#374151]">{a.check_out_at || "—"}</td>
                            <td className="px-4 py-2.5 tabular-nums font-medium">{a.work_hours}h</td>
                            <td className="px-4 py-2.5 text-[#6B7280]">{a.note || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Monthly Leave Apply */}
            {activeTab === "leaves" && (
              <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#101010]">Monthly Leave Applications</h2>
                    <p className="text-[11px] text-[#6B7280]">
                      Monthly Quota: {dashboard?.leave_summary.quota ?? 2} days · Used this month: {dashboard?.leave_summary.used ?? 0} days
                    </p>
                  </div>
                  <Button size="sm" onClick={() => setLeaveModalOpen(true)}>
                    <Plus className="h-3.5 w-3.5" /> Apply Monthly Leave
                  </Button>
                </div>
                {leaves.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="No leave applications"
                      description="Submit a casual, sick, paid, or unpaid leave request."
                      action={
                        <Button size="sm" onClick={() => setLeaveModalOpen(true)}>
                          <Plus className="h-3.5 w-3.5" /> Apply Leave
                        </Button>
                      }
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                          <th className="px-4 py-2.5">Month</th>
                          <th className="px-4 py-2.5">Type</th>
                          <th className="px-4 py-2.5">Dates</th>
                          <th className="px-4 py-2.5">Days</th>
                          <th className="px-4 py-2.5">Reason</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5">Admin Review</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {leaves.map((l) => (
                          <tr key={l.id} className="hover:bg-[#FAFAFA]">
                            <td className="px-4 py-2.5 font-mono text-[#374151]">{l.leave_month}</td>
                            <td className="px-4 py-2.5 capitalize font-medium">{l.leave_type}</td>
                            <td className="px-4 py-2.5 text-[#101010]">
                              {l.from_date} → {l.to_date}
                            </td>
                            <td className="px-4 py-2.5 tabular-nums font-semibold">{l.total_days}d</td>
                            <td className="px-4 py-2.5 max-w-xs text-[#374151]">{l.reason}</td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={l.status} />
                            </td>
                            <td className="px-4 py-2.5 text-[#6B7280]">
                              {l.review_note || (l.reviewer?.name ? `Reviewed by ${l.reviewer.name}` : "Awaiting review")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Tab 4: Salary Status */}
            {activeTab === "salaries" && (
              <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#101010]">Monthly Salary &amp; Payroll Status</h2>
                    <p className="text-[11px] text-[#6B7280]">
                      Base Monthly Package: ₹{monthlyPackage.toLocaleString()}
                    </p>
                  </div>
                </div>
                {salaries.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="No salary slips generated yet"
                      description="Once Admin generates payroll for the month, your salary breakdown will appear here."
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                          <th className="px-4 py-2.5">Salary Month</th>
                          <th className="px-4 py-2.5">Base</th>
                          <th className="px-4 py-2.5">Bonus</th>
                          <th className="px-4 py-2.5">Deductions</th>
                          <th className="px-4 py-2.5">Net Pay</th>
                          <th className="px-4 py-2.5">Method</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5">Paid Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {salaries.map((s) => (
                          <tr key={s.id} className="hover:bg-[#FAFAFA]">
                            <td className="px-4 py-2.5 font-mono font-semibold text-[#101010]">{s.salary_month}</td>
                            <td className="px-4 py-2.5 tabular-nums">₹{Number(s.base_salary).toLocaleString()}</td>
                            <td className="px-4 py-2.5 tabular-nums text-emerald-700">+₹{Number(s.bonus).toLocaleString()}</td>
                            <td className="px-4 py-2.5 tabular-nums text-rose-600">-₹{Number(s.deductions).toLocaleString()}</td>
                            <td className="px-4 py-2.5 tabular-nums font-bold text-[#101010]">
                              ₹{Number(s.net_salary).toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 uppercase text-[11px] text-[#6B7280]">
                              {s.payment_method.replace(/_/g, " ")}
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={s.status} />
                            </td>
                            <td className="px-4 py-2.5 text-[#6B7280]">
                              {s.paid_at ? new Date(s.paid_at).toLocaleDateString() : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Tab 5: Messages & System Updates */}
            {activeTab === "messages" && (
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                    <h2 className="text-sm font-bold text-[#101010]">Direct Messages (Admin / Team)</h2>
                    <Button size="sm" onClick={() => setMsgModalOpen(true)}>
                      <Send className="h-3.5 w-3.5" /> New Message
                    </Button>
                  </div>
                  {messages.length === 0 ? (
                    <div className="p-6">
                      <EmptyState title="No messages yet" description="Send an update or question to Super Admin / Admin." />
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E5E7EB]">
                      {messages.map((m) => {
                        const isIncoming = m.recipient_id === user.id;
                        return (
                          <div key={m.id} className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-[#FAFAFA]">
                            <div>
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-semibold text-[#101010]">
                                  {isIncoming ? `From: ${m.sender?.name || "Admin"}` : `To: ${m.recipient?.name || "Admin"}`}
                                </span>
                                <span className="rounded border border-[#E5E7EB] bg-[#FAFAFA] px-1.5 py-0.5 text-[10px] uppercase text-[#6B7280]">
                                  {isIncoming ? m.sender?.role : m.recipient?.role}
                                </span>
                                {isIncoming && !m.read_at && (
                                  <span className="rounded bg-[#FFF0EC] px-1.5 py-0.5 text-[10px] font-bold text-[#FF5830]">
                                    Unread
                                  </span>
                                )}
                              </div>
                              {m.subject && <p className="mt-1 text-xs font-semibold text-[#101010]">{m.subject}</p>}
                              <p className="mt-0.5 text-xs text-[#4B4D54]">{m.body}</p>
                              <p className="mt-1 text-[10px] text-[#9CA3AF]">{new Date(m.created_at).toLocaleString()}</p>
                            </div>
                            {isIncoming && !m.read_at && (
                              <button
                                type="button"
                                onClick={() => void markMsgRead(m.id)}
                                className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-medium text-[#374151] hover:bg-[#F3F4F6]"
                              >
                                <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Mark Read
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white lg:col-span-5">
                  <div className="flex items-center gap-2 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                    <Bell className="h-4 w-4 text-[#FF5830]" />
                    <h2 className="text-sm font-bold text-[#101010]">System Updates &amp; Alerts</h2>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#6B7280]">No recent notifications.</div>
                  ) : (
                    <div className="divide-y divide-[#E5E7EB]">
                      {notifications.map((n) => (
                        <div key={n.id} className="px-4 py-3">
                          <p className="text-xs font-semibold text-[#101010]">{n.title}</p>
                          <p className="mt-0.5 text-xs text-[#4B4D54]">{n.message}</p>
                          <p className="mt-1 text-[10px] text-[#9CA3AF]">{new Date(n.created_at).toLocaleString()}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Update Work Status Modal */}
      <Modal
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        title="Update Work Status"
        subtitle={editingTask?.title}
      >
        <form onSubmit={handleUpdateTask} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Work Status">
              <select
                className={inputCls}
                value={taskForm.status}
                onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as EmployeeTask["status"] })}
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Ready for Review</option>
                <option value="completed">Completed</option>
                <option value="blocked">Blocked</option>
              </select>
            </FormField>
            <FormField label="Progress (%)">
              <input
                type="number"
                min={0}
                max={100}
                className={inputCls}
                value={taskForm.progress_percent}
                onChange={(e) => setTaskForm({ ...taskForm, progress_percent: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Work Update Note">
            <textarea
              rows={3}
              className={inputCls}
              value={taskForm.work_note}
              onChange={(e) => setTaskForm({ ...taskForm, work_note: e.target.value })}
              placeholder="Share progress details or blockers..."
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditingTask(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingTask}>
              {savingTask ? "Saving..." : "Save Work Update"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Apply Monthly Leave Modal */}
      <Modal
        open={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        title="Apply for Monthly Leave"
        subtitle="Submitted directly to Super Admin / Admin for approval"
      >
        <form onSubmit={handleApplyLeave} className="space-y-4">
          <FormField label="Leave Type">
            <select
              className={inputCls}
              value={leaveForm.leave_type}
              onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value as EmployeeLeave["leave_type"] })}
            >
              <option value="casual">Casual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="paid">Paid Leave</option>
              <option value="unpaid">Unpaid Leave</option>
            </select>
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="From Date">
              <input
                type="date"
                required
                className={inputCls}
                value={leaveForm.from_date}
                onChange={(e) => setLeaveForm({ ...leaveForm, from_date: e.target.value })}
              />
            </FormField>
            <FormField label="To Date">
              <input
                type="date"
                required
                className={inputCls}
                value={leaveForm.to_date}
                onChange={(e) => setLeaveForm({ ...leaveForm, to_date: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Reason">
            <textarea
              rows={3}
              required
              className={inputCls}
              value={leaveForm.reason}
              onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
              placeholder="Explain leave reason..."
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setLeaveModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={applyingLeave}>
              {applyingLeave ? "Submitting..." : "Submit Leave Request"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Send Message Modal */}
      <Modal
        open={msgModalOpen}
        onClose={() => setMsgModalOpen(false)}
        title="Send Message / Update"
        subtitle="Communicate directly with Super Admin or Admin"
      >
        <form onSubmit={handleSendMessage} className="space-y-4">
          <FormField label="Recipient">
            <select
              required
              className={inputCls}
              value={msgForm.recipient_id}
              onChange={(e) => setMsgForm({ ...msgForm, recipient_id: e.target.value })}
            >
              <option value="">Select recipient</option>
              {directory.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Subject">
            <input
              className={inputCls}
              value={msgForm.subject}
              onChange={(e) => setMsgForm({ ...msgForm, subject: e.target.value })}
              placeholder="Daily status update / Leave follow-up"
            />
          </FormField>
          <FormField label="Message">
            <textarea
              rows={4}
              required
              className={inputCls}
              value={msgForm.body}
              onChange={(e) => setMsgForm({ ...msgForm, body: e.target.value })}
              placeholder="Write your update..."
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setMsgModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={sendingMsg}>
              {sendingMsg ? "Sending..." : "Send Message"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
