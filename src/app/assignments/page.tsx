"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ClipboardList, Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Assignment, AssignmentSubmission, Course, PaginatedResponse, User } from "@/types/lms";

export default function AssignmentsPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<Assignment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [instructors, setInstructors] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    course_id: "",
    instructor_id: "",
    title: "",
    description: "",
    max_score: "100",
    passing_score: "50",
    due_at: "",
    status: "published" as "draft" | "published" | "closed",
  });

  const [submissionsTarget, setSubmissionsTarget] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [gradeInputs, setGradeInputs] = useState<Record<number, { score: string; feedback: string }>>({});

  const loadLookups = useCallback(async () => {
    try {
      const [cRes, iRes] = await Promise.all([
        apiFetch<PaginatedResponse<Course>>("/admin/courses", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<User>>("/admin/instructors", { params: { per_page: 50 } }),
      ]);
      setCourses(cRes.data || []);
      setInstructors(iRes.data || []);
    } catch {
      // Ignore
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<Assignment>>("/admin/assignments", {
        params: { page, per_page: 15, search: search.trim() },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load assignments.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/assignments", {
        method: "POST",
        body: JSON.stringify({
          course_id: Number(form.course_id),
          instructor_id: Number(form.instructor_id),
          title: form.title,
          description: form.description || null,
          max_score: Number(form.max_score) || 100,
          passing_score: Number(form.passing_score) || 50,
          due_at: form.due_at || null,
          status: form.status,
        }),
      });
      notify("success", "Assignment created");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Create failed", err instanceof ApiError ? err.message : "Unable to create assignment.");
    } finally {
      setSaving(false);
    }
  };

  const openSubmissions = async (assignment: Assignment) => {
    setSubmissionsTarget(assignment);
    try {
      const res = await apiFetch<{ data: AssignmentSubmission[] }>(`/admin/assignments/${assignment.id}/submissions`);
      setSubmissions(res.data || []);
      const map: Record<number, { score: string; feedback: string }> = {};
      (res.data || []).forEach((s) => {
        map[s.id] = { score: s.score !== null && s.score !== undefined ? String(s.score) : "", feedback: s.feedback || "" };
      });
      setGradeInputs(map);
    } catch (err) {
      notify("error", "Load failed", err instanceof ApiError ? err.message : "Unable to load submissions.");
    }
  };

  const handleGrade = async (submissionId: number) => {
    const g = gradeInputs[submissionId];
    if (!g || g.score === "") return;
    try {
      await apiFetch(`/admin/submissions/${submissionId}/grade`, {
        method: "POST",
        body: JSON.stringify({ score: Number(g.score), feedback: g.feedback || null }),
      });
      notify("success", "Submission graded");
      if (submissionsTarget) await openSubmissions(submissionsTarget);
    } catch (err) {
      notify("error", "Grade failed", err instanceof ApiError ? err.message : "Unable to grade.");
    }
  };

  const handleDelete = async (assignment: Assignment) => {
    if (!window.confirm(`Delete assignment "${assignment.title}"?`)) return;
    try {
      await apiFetch(`/admin/assignments/${assignment.id}`, { method: "DELETE" });
      notify("success", "Assignment deleted");
      await loadData();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to delete.");
    }
  };

  const columns: ColumnDef<Assignment>[] = [
    {
      key: "title",
      header: "Assignment",
      render: (a) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{a.title}</p>
          <p className="text-xs text-[#6B635E]">
            {a.course?.title} · {a.instructor?.name}
          </p>
        </div>
      ),
    },
    {
      key: "marks",
      header: "Score",
      render: (a) => (
        <span className="text-xs">
          Pass {a.passing_score} / {a.max_score}
        </span>
      ),
    },
    { key: "submissions", header: "Submissions", render: (a) => <span>{a.submissions_count ?? 0}</span> },
    { key: "status", header: "Status", render: (a) => <StatusBadge status={a.status} /> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (a) => (
        <div className="flex justify-end gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => void openSubmissions(a)}>
            <ClipboardList className="h-3.5 w-3.5" /> Submissions
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void handleDelete(a)}>
            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Assignments">
      <PageHeader
        title="Assignments & Grading"
        subtitle="Publish coursework assignments and grade student submissions."
        actions={
          <Button
            onClick={() => {
              setForm({
                course_id: courses[0] ? String(courses[0].id) : "",
                instructor_id: instructors[0] ? String(instructors[0].id) : "",
                title: "",
                description: "",
                max_score: "100",
                passing_score: "50",
                due_at: "",
                status: "published",
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New Assignment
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
        searchPlaceholder="Search assignments..."
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Assignment">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Title">
            <input
              className={inputCls}
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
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
                    {c.title}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Instructor">
              <select
                className={inputCls}
                required
                value={form.instructor_id}
                onChange={(e) => setForm({ ...form, instructor_id: e.target.value })}
              >
                <option value="">Select instructor</option>
                {instructors.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Max Score">
              <input
                type="number"
                className={inputCls}
                value={form.max_score}
                onChange={(e) => setForm({ ...form, max_score: e.target.value })}
              />
            </FormField>
            <FormField label="Passing Score">
              <input
                type="number"
                className={inputCls}
                value={form.passing_score}
                onChange={(e) => setForm({ ...form, passing_score: e.target.value })}
              />
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as "draft" | "published" | "closed" })}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="closed">Closed</option>
              </select>
            </FormField>
          </div>
          <FormField label="Description">
            <textarea
              rows={3}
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
              {saving ? "Saving..." : "Create Assignment"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(submissionsTarget)}
        onClose={() => setSubmissionsTarget(null)}
        title={submissionsTarget ? `Submissions — ${submissionsTarget.title}` : "Submissions"}
        size="xl"
      >
        {submissions.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#8C827C]">No student submissions yet.</p>
        ) : (
          <div className="space-y-4">
            {submissions.map((sub) => (
              <div key={sub.id} className="rounded-2xl border border-[#EFE7E0] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#1C1917]">{sub.student?.name}</p>
                    <p className="text-xs text-[#6B635E]">{sub.submission_text || sub.file_name || "Submitted"}</p>
                  </div>
                  <StatusBadge status={sub.status} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    placeholder="Score"
                    className="w-24 rounded-xl border border-[#E7DDD5] px-3 py-1.5 text-sm"
                    value={gradeInputs[sub.id]?.score ?? ""}
                    onChange={(e) =>
                      setGradeInputs({
                        ...gradeInputs,
                        [sub.id]: { ...gradeInputs[sub.id], score: e.target.value },
                      })
                    }
                  />
                  <input
                    placeholder="Feedback..."
                    className="min-w-[200px] flex-1 rounded-xl border border-[#E7DDD5] px-3 py-1.5 text-sm"
                    value={gradeInputs[sub.id]?.feedback ?? ""}
                    onChange={(e) =>
                      setGradeInputs({
                        ...gradeInputs,
                        [sub.id]: { ...gradeInputs[sub.id], feedback: e.target.value },
                      })
                    }
                  />
                  <Button size="sm" onClick={() => void handleGrade(sub.id)}>
                    Save Grade
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
