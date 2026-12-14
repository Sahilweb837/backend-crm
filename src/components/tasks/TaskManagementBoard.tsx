"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Edit3,
  Eye,
  Kanban,
  List,
  MessageSquare,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  Tag,
  Trash2,
  UserCheck,
  X,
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
import type {
  AssignableStaffUser,
  EmployeeTask,
  EmployeeTaskComment,
  TaskSummaryStats,
} from "@/types/lms";

type TaskStatus = EmployeeTask["status"];
type TaskPriority = EmployeeTask["priority"];
type ViewMode = "board" | "list";

const STATUS_COLUMNS: Array<{
  key: TaskStatus;
  label: string;
  accent: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "pending", label: "Pending", accent: "border-t-neutral-400", Icon: Clock },
  { key: "in_progress", label: "In Progress", accent: "border-t-[#FF5830]", Icon: PlayCircle },
  { key: "review", label: "In Review", accent: "border-t-blue-500", Icon: Eye },
  { key: "blocked", label: "Blocked", accent: "border-t-rose-500", Icon: AlertTriangle },
  { key: "completed", label: "Completed", accent: "border-t-emerald-500", Icon: CheckCircle2 },
];

const CATEGORIES = [
  { value: "general", label: "General" },
  { value: "development", label: "Development & Tech" },
  { value: "client", label: "Client Delivery" },
  { value: "admissions", label: "Admissions & CRM" },
  { value: "academic", label: "Academic & Batches" },
  { value: "operations", label: "Office Operations" },
  { value: "netchat", label: "From NetChat" },
];

function isOverdue(task: EmployeeTask): boolean {
  if (!task.due_date || task.status === "completed") return false;
  const today = new Date().toISOString().slice(0, 10);
  return task.due_date < today;
}

export function TaskManagementBoard({
  mode,
  onStatsChange,
}: {
  mode: "admin" | "employee";
  onStatsChange?: () => void;
}) {
  const { notify } = useToast();
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  const [tasks, setTasks] = useState<EmployeeTask[]>([]);
  const [summary, setSummary] = useState<TaskSummaryStats>({
    total: 0,
    pending: 0,
    in_progress: 0,
    review: 0,
    blocked: 0,
    completed: 0,
    overdue: 0,
  });
  const [assignableUsers, setAssignableUsers] = useState<AssignableStaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");

  // Create / Edit Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<EmployeeTask | null>(null);
  const [taskForm, setTaskForm] = useState({
    employee_id: "",
    title: "",
    description: "",
    client_name: "",
    category: "general",
    priority: "medium" as TaskPriority,
    status: "pending" as TaskStatus,
    progress_percent: "0",
    due_date: "",
    work_note: "",
    notify_netchat: true,
  });
  const [savingTask, setSavingTask] = useState(false);

  // Task Detail + Comments Drawer
  const [selectedTask, setSelectedTask] = useState<EmployeeTask | null>(null);
  const [comments, setComments] = useState<EmployeeTaskComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [detailForm, setDetailForm] = useState({
    status: "pending" as TaskStatus,
    progress_percent: 0,
    work_note: "",
  });
  const [updatingDetail, setUpdatingDetail] = useState(false);

  // Custom Confirm Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<EmployeeTask | null>(null);
  const [deleting, setDeleting] = useState(false);

  const baseEndpoint = mode === "admin" ? "/admin/office/tasks" : "/employee/tasks";

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (categoryFilter) params.category = categoryFilter;
      if (mode === "admin" && assigneeFilter) params.employee_id = assigneeFilter;

      const res = await apiFetch<{
        data: EmployeeTask[];
        summary?: TaskSummaryStats;
        assignable_users?: AssignableStaffUser[];
      }>(baseEndpoint, { params, noCache: true });

      const rows = res.data || [];
      setTasks(rows);
      if (res.summary) setSummary(res.summary);
      if (res.assignable_users) setAssignableUsers(res.assignable_users);

      setSelectedTask((prev) => (prev ? rows.find((t) => t.id === prev.id) || null : null));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load task workspace.");
    } finally {
      setLoading(false);
    }
  }, [baseEndpoint, search, statusFilter, priorityFilter, categoryFilter, assigneeFilter, mode]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const loadComments = useCallback(
    async (taskId: number) => {
      setLoadingComments(true);
      try {
        const res = await apiFetch<{ data: EmployeeTaskComment[] }>(`${baseEndpoint}/${taskId}/comments`, {
          noCache: true,
        });
        setComments(res.data || []);
      } catch {
        setComments([]);
      } finally {
        setLoadingComments(false);
      }
    },
    [baseEndpoint]
  );

  const openTaskDetail = (task: EmployeeTask) => {
    setSelectedTask(task);
    setDetailForm({
      status: task.status,
      progress_percent: task.progress_percent,
      work_note: task.work_note || "",
    });
    void loadComments(task.id);
  };

  const openCreateModal = (presetStatus: TaskStatus = "pending") => {
    setEditingTask(null);
    setTaskForm({
      employee_id: assignableUsers[0] ? String(assignableUsers[0].id) : "",
      title: "",
      description: "",
      client_name: "",
      category: "general",
      priority: "medium",
      status: presetStatus,
      progress_percent: presetStatus === "in_progress" ? "20" : "0",
      due_date: "",
      work_note: "",
      notify_netchat: true,
    });
    setTaskModalOpen(true);
  };

  const openEditModal = (task: EmployeeTask) => {
    setEditingTask(task);
    setTaskForm({
      employee_id: String(task.employee_id),
      title: task.title,
      description: task.description || "",
      client_name: task.client_name || "",
      category: task.category || "general",
      priority: task.priority,
      status: task.status,
      progress_percent: String(task.progress_percent),
      due_date: task.due_date || "",
      work_note: task.work_note || "",
      notify_netchat: false,
    });
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    setSavingTask(true);
    try {
      if (mode === "admin") {
        const payload = {
          employee_id: Number(taskForm.employee_id),
          title: taskForm.title.trim(),
          description: taskForm.description.trim() || null,
          client_name: taskForm.client_name.trim() || null,
          category: taskForm.category,
          priority: taskForm.priority,
          status: taskForm.status,
          progress_percent: Number(taskForm.progress_percent || 0),
          due_date: taskForm.due_date || null,
          work_note: taskForm.work_note.trim() || null,
          notify_netchat: editingTask ? undefined : taskForm.notify_netchat,
        };
        if (editingTask) {
          await apiFetch(`/admin/office/tasks/${editingTask.id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          });
          notify("success", "Task updated");
        } else {
          await apiFetch("/admin/office/tasks", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          notify("success", "Task assigned successfully");
        }
      } else {
        await apiFetch("/employee/tasks", {
          method: "POST",
          body: JSON.stringify({
            title: taskForm.title.trim(),
            description: taskForm.description.trim() || null,
            client_name: taskForm.client_name.trim() || "Internal",
            category: taskForm.category,
            priority: taskForm.priority,
            status: taskForm.status === "completed" ? "in_progress" : taskForm.status,
            due_date: taskForm.due_date || null,
          }),
        });
        notify("success", "Task added to your queue");
      }
      setTaskModalOpen(false);
      await loadTasks();
      onStatsChange?.();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Could not save task.");
    } finally {
      setSavingTask(false);
    }
  };

  const handleQuickStatus = async (task: EmployeeTask, nextStatus: TaskStatus) => {
    const nextProgress =
      nextStatus === "completed"
        ? 100
        : nextStatus === "review"
          ? Math.max(task.progress_percent, 85)
          : nextStatus === "in_progress"
            ? Math.max(task.progress_percent, 35)
            : task.progress_percent;
    try {
      await apiFetch(`${baseEndpoint}/${task.id}`, {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus, progress_percent: nextProgress }),
      });
      notify("success", `Moved to ${nextStatus.replace("_", " ")}`);
      await loadTasks();
      onStatsChange?.();
    } catch (err) {
      notify("error", "Status update failed", err instanceof ApiError ? err.message : "Failed.");
    }
  };

  const handleSaveDetailProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    setUpdatingDetail(true);
    try {
      await apiFetch(`${baseEndpoint}/${selectedTask.id}`, {
        method: "PUT",
        body: JSON.stringify({
          status: detailForm.status,
          progress_percent: Number(detailForm.progress_percent),
          work_note: detailForm.work_note.trim() || null,
        }),
      });
      notify("success", "Task progress updated");
      await loadTasks();
      onStatsChange?.();
    } catch (err) {
      notify("error", "Update failed", err instanceof ApiError ? err.message : "Failed.");
    } finally {
      setUpdatingDetail(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !commentText.trim()) return;
    setPostingComment(true);
    try {
      await apiFetch(`${baseEndpoint}/${selectedTask.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ comment: commentText.trim() }),
      });
      setCommentText("");
      await loadComments(selectedTask.id);
      await loadTasks();
    } catch (err) {
      notify("error", "Comment failed", err instanceof ApiError ? err.message : "Could not post comment.");
    } finally {
      setPostingComment(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/admin/office/tasks/${deleteTarget.id}`, { method: "DELETE" });
      notify("success", "Task deleted");
      if (selectedTask?.id === deleteTarget.id) setSelectedTask(null);
      setDeleteTarget(null);
      await loadTasks();
      onStatsChange?.();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Failed.");
    } finally {
      setDeleting(false);
    }
  };

  const columnTasks = useMemo(() => {
    const grouped: Record<TaskStatus, EmployeeTask[]> = {
      pending: [],
      in_progress: [],
      review: [],
      blocked: [],
      completed: [],
    };
    tasks.forEach((t) => {
      grouped[t.status]?.push(t);
    });
    return grouped;
  }, [tasks]);

  return (
    <div className="space-y-4">
      {error && <ErrorBanner message={error} onRetry={() => void loadTasks()} />}

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
            <span>Total Tasks</span>
            <CheckSquare className="h-4 w-4 text-[#101010]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#101010]">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
            <span>Pending</span>
            <Clock className="h-4 w-4 text-neutral-500" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#101010]">{summary.pending}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
            <span>In Progress</span>
            <PlayCircle className="h-4 w-4 text-[#FF5830]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#FF5830]">{summary.in_progress}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
            <span>In Review</span>
            <Eye className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-blue-700">{summary.review}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
            <span>Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-700">{summary.completed}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
            <span>Overdue / Blocked</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-rose-600">
            {summary.overdue} <span className="text-xs font-medium text-[#6B7280]">/ {summary.blocked} blk</span>
          </p>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:flex md:flex-wrap md:items-center">
          <div className="relative sm:col-span-2 md:w-48">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7B7E87]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks or client..."
              className="w-full rounded-lg border border-[#D1D5DB] bg-[#FAFAFA] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#FF5830]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="">All Statuses</option>
            {STATUS_COLUMNS.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          {mode === "admin" && (
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="">All Staff &amp; Faculty</option>
              {assignableUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("board")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                viewMode === "board" ? "bg-white text-[#101010] shadow-xs" : "text-[#6B7280]"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                viewMode === "list" ? "bg-white text-[#101010] shadow-xs" : "text-[#6B7280]"
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={() => void loadTasks()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Sync
          </Button>
          <Button type="button" size="sm" onClick={() => openCreateModal("pending")}>
            <Plus className="h-3.5 w-3.5" /> {mode === "admin" ? "Assign New Task" : "Log New Task"}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      {loading && tasks.length === 0 ? (
        <LoadingSkeleton rows={5} />
      ) : tasks.length === 0 ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-8">
          <EmptyState
            title="No tasks match current filters"
            description={
              mode === "admin"
                ? "Create and assign a new task to any Employee, Faculty Instructor, or Admin."
                : "Create a work task or wait for your manager to assign items to your queue."
            }
            action={
              <Button type="button" size="sm" onClick={() => openCreateModal("pending")}>
                <Plus className="h-3.5 w-3.5" /> {mode === "admin" ? "Assign First Task" : "Create Work Task"}
              </Button>
            }
          />
        </div>
      ) : viewMode === "board" ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {STATUS_COLUMNS.map((col) => {
            const ColIcon = col.Icon;
            const list = columnTasks[col.key] || [];
            return (
              <div
                key={col.key}
                className={`flex min-h-[380px] flex-col rounded-xl border border-[#E5E7EB] border-t-4 ${col.accent} bg-[#FAFAFA]`}
              >
                <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-3 py-2.5">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#101010]">
                    <ColIcon className="h-3.5 w-3.5 text-[#52545A]" />
                    {col.label}
                  </span>
                  <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10px] font-bold text-[#101010]">
                    {list.length}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5 p-2.5">
                  {list.length === 0 ? (
                    <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-[#D1D5DB] text-[11px] text-[#9CA3AF]">
                      Empty column
                    </div>
                  ) : (
                    list.map((task) => {
                      const overdue = isOverdue(task);
                      return (
                        <div
                          key={task.id}
                          onClick={() => openTaskDetail(task)}
                          className="cursor-pointer rounded-xl border border-[#E5E7EB] bg-white p-3 transition hover:border-[#FF5830] hover:shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <StatusBadge status={task.priority} />
                            <span className="inline-flex items-center gap-1 rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#52545A]">
                              <Tag className="h-2.5 w-2.5" /> {task.category || "general"}
                            </span>
                          </div>

                          <h4 className="mt-2 line-clamp-2 text-xs font-bold leading-snug text-[#101010]">
                            {task.title}
                          </h4>
                          {task.client_name && (
                            <p className="mt-0.5 truncate text-[11px] text-[#6B7280]">Client: {task.client_name}</p>
                          )}

                          {/* Progress bar */}
                          <div className="mt-2.5 flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]">
                              <div
                                className="h-full bg-[#FF5830]"
                                style={{ width: `${Math.min(100, task.progress_percent)}%` }}
                              />
                            </div>
                            <span className="tabular-nums text-[10px] font-bold text-[#52545A]">
                              {task.progress_percent}%
                            </span>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between border-t border-[#F3F4F6] pt-2 text-[10px] text-[#6B7280]">
                            <span className="flex items-center gap-1 truncate font-semibold text-[#101010]">
                              <UserCheck className="h-3 w-3 text-[#FF5830]" />
                              {task.employee?.name || "Assigned"}
                            </span>
                            <div className="flex items-center gap-2">
                              {(task.comments_count ?? 0) > 0 && (
                                <span className="inline-flex items-center gap-0.5 font-semibold">
                                  <MessageSquare className="h-3 w-3" /> {task.comments_count}
                                </span>
                              )}
                              {task.due_date && (
                                <span
                                  className={`inline-flex items-center gap-0.5 font-semibold ${
                                    overdue ? "text-rose-600" : ""
                                  }`}
                                >
                                  <Calendar className="h-3 w-3" /> {task.due_date.slice(5)}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* 1-click transition buttons */}
                          <div
                            className="mt-2 flex items-center justify-between gap-1 border-t border-[#F3F4F6] pt-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {task.status !== "in_progress" && task.status !== "completed" && (
                              <button
                                type="button"
                                onClick={() => void handleQuickStatus(task, "in_progress")}
                                className="rounded bg-[#FFF0EC] px-1.5 py-0.5 text-[10px] font-bold text-[#FF5830] hover:bg-[#FF5830] hover:text-white"
                              >
                                Start
                              </button>
                            )}
                            {task.status === "in_progress" && (
                              <button
                                type="button"
                                onClick={() => void handleQuickStatus(task, "review")}
                                className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-600 hover:text-white"
                              >
                                Review
                              </button>
                            )}
                            {task.status !== "completed" && (
                              <button
                                type="button"
                                onClick={() => void handleQuickStatus(task, "completed")}
                                className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-600 hover:text-white"
                              >
                                Complete
                              </button>
                            )}
                            {mode === "admin" && (
                              <div className="ml-auto flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(task)}
                                  className="rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#101010]"
                                  title="Edit Task"
                                >
                                  <Edit3 className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(task)}
                                  className="rounded p-1 text-rose-500 hover:bg-rose-50"
                                  title="Delete Task"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Category / Client</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Due</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {tasks.map((task) => {
                  const overdue = isOverdue(task);
                  return (
                    <tr key={task.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => openTaskDetail(task)}
                          className="text-left font-bold text-[#101010] hover:text-[#FF5830]"
                        >
                          {task.title}
                        </button>
                        {task.work_note && (
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-[#6B7280]">Note: {task.work_note}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#101010]">
                        {task.employee?.name || "—"}
                        {task.assigner && (
                          <p className="text-[10px] text-[#6B7280]">By: {task.assigner.name}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#52545A]">
                          {task.category || "general"}
                        </span>
                        <p className="mt-0.5 text-[11px] text-[#6B7280]">{task.client_name || "Internal"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={task.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E5E7EB]">
                            <div className="h-full bg-[#FF5830]" style={{ width: `${task.progress_percent}%` }} />
                          </div>
                          <span className="tabular-nums text-[11px] font-bold">{task.progress_percent}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className={`px-4 py-3 ${overdue ? "font-bold text-rose-600" : "text-[#6B7280]"}`}>
                        {task.due_date || "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button size="sm" variant="outline" onClick={() => openTaskDetail(task)}>
                            <MessageSquare className="h-3 w-3" /> {task.comments_count ?? 0}
                          </Button>
                          {mode === "admin" && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                className="rounded border border-[#E5E7EB] p-1.5 text-[#52545A] hover:text-[#101010]"
                                title="Edit"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(task)}
                                className="rounded border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                                title="Delete"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Task Detail & Comments Modal */}
      <Modal
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask ? `Task #${selectedTask.id}: ${selectedTask.title}` : "Task Details"}
        size="xl"
      >
        {selectedTask && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={selectedTask.priority} />
                <StatusBadge status={selectedTask.status} />
                <span className="rounded bg-white px-2 py-0.5 font-semibold text-[#52545A] border border-[#E5E7EB]">
                  {selectedTask.category || "general"}
                </span>
                {selectedTask.client_name && (
                  <span className="text-[#52545A]">Client: <strong>{selectedTask.client_name}</strong></span>
                )}
              </div>
              <div className="text-[#6B7280]">
                Assigned to <strong>{selectedTask.employee?.name}</strong>
                {selectedTask.due_date ? ` · Due ${selectedTask.due_date}` : ""}
              </div>
            </div>

            {selectedTask.description && (
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-3 text-xs leading-relaxed text-[#374151]">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">Task Brief</p>
                <p className="whitespace-pre-wrap">{selectedTask.description}</p>
              </div>
            )}

            {/* Update Status & Progress */}
            <form onSubmit={handleSaveDetailProgress} className="space-y-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Status">
                  <select
                    className={inputCls}
                    value={detailForm.status}
                    onChange={(e) => setDetailForm({ ...detailForm, status: e.target.value as TaskStatus })}
                  >
                    {STATUS_COLUMNS.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label={`Completion Progress (${detailForm.progress_percent}%)`}>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={detailForm.progress_percent}
                    onChange={(e) => setDetailForm({ ...detailForm, progress_percent: Number(e.target.value) })}
                    className="mt-2 w-full accent-[#FF5830]"
                  />
                </FormField>
              </div>
              <FormField label="Latest Work Note">
                <textarea
                  rows={2}
                  className={inputCls}
                  value={detailForm.work_note}
                  onChange={(e) => setDetailForm({ ...detailForm, work_note: e.target.value })}
                  placeholder="Share deliverable link, blockers, or work summary..."
                />
              </FormField>
              <div className="flex items-center justify-between gap-2">
                {mode === "admin" ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => openEditModal(selectedTask)}>
                    <Edit3 className="h-3.5 w-3.5" /> Edit Full Details
                  </Button>
                ) : (
                  <span />
                )}
                <Button type="submit" size="sm" disabled={updatingDetail}>
                  {updatingDetail ? "Updating..." : "Save Status Update"}
                </Button>
              </div>
            </form>

            {/* Comments & Collaboration Thread */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#101010]">
                  <MessageSquare className="h-3.5 w-3.5 text-[#FF5830]" />
                  Task Comments ({comments.length})
                </p>
              </div>

              <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3">
                {loadingComments ? (
                  <p className="text-center text-xs text-[#6B7280]">Loading comments...</p>
                ) : comments.length === 0 ? (
                  <p className="text-center text-xs text-[#6B7280]">
                    No comments yet. Discuss task updates or blockers here.
                  </p>
                ) : (
                  comments.map((c) => (
                    <div key={c.id} className="rounded-lg border border-[#E5E7EB] bg-white p-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#101010]">
                          {c.user?.name || "Team Member"}{" "}
                          <span className="ml-1 rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[9px] uppercase text-[#52545A]">
                            {c.user?.role?.replace("_", " ")}
                          </span>
                        </span>
                        <span className="text-[10px] text-[#7B7E87]">
                          {new Date(c.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-[#374151]">{c.comment}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handlePostComment} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment or instruction on this task..."
                  className="flex-1 rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs outline-none focus:border-[#FF5830]"
                />
                <Button type="submit" size="sm" disabled={postingComment || !commentText.trim()}>
                  <Send className="h-3.5 w-3.5" /> {postingComment ? "Posting" : "Post"}
                </Button>
              </form>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Task Modal */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? "Edit Task" : mode === "admin" ? "Assign Task to Staff / Faculty" : "Create Work Task"}
        size="lg"
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <FormField label="Task Title *">
            <input
              required
              className={inputCls}
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              placeholder="e.g. Complete React Batch Landing Page"
            />
          </FormField>

          {mode === "admin" && (
            <FormField label="Assign To Staff / Faculty / Admin *">
              <select
                required
                className={inputCls}
                value={taskForm.employee_id}
                onChange={(e) => setTaskForm({ ...taskForm, employee_id: e.target.value })}
              >
                <option value="">Select assignee...</option>
                {assignableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role.replace("_", " ")})
                  </option>
                ))}
              </select>
            </FormField>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Category">
              <select
                className={inputCls}
                value={taskForm.category}
                onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Client / Project">
              <input
                className={inputCls}
                value={taskForm.client_name}
                onChange={(e) => setTaskForm({ ...taskForm, client_name: e.target.value })}
                placeholder="Netcoder Internal or Client Name"
              />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="Priority">
              <select
                className={inputCls}
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={taskForm.status}
                onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as TaskStatus })}
              >
                {STATUS_COLUMNS.filter((c) => mode === "admin" || c.key !== "completed").map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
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

          <FormField label="Description & Instructions">
            <textarea
              rows={3}
              className={inputCls}
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              placeholder="Outline requirements, deliverables, or acceptance criteria..."
            />
          </FormField>

          {mode === "admin" && !editingTask && (
            <label className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs">
              <span className="font-semibold text-[#101010]">Notify #tasks-and-sprints in NetChat</span>
              <input
                type="checkbox"
                checked={taskForm.notify_netchat}
                onChange={(e) => setTaskForm({ ...taskForm, notify_netchat: e.target.checked })}
                className="h-4 w-4 accent-[#FF5830]"
              />
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setTaskModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingTask}>
              {savingTask ? "Saving..." : editingTask ? "Update Task" : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Task?"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#52545A]">
            Permanently delete <strong>{deleteTarget?.title}</strong> and its comments?
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
