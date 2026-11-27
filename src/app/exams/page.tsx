"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Course, Exam, PaginatedResponse, QuestionBankItem, User } from "@/types/lms";

export default function ExamsPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<Exam[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [instructors, setInstructors] = useState<User[]>([]);
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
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
    duration_minutes: "60",
    total_marks: "100",
    passing_marks: "50",
    max_attempts: "1",
    status: "published" as "draft" | "published" | "archived",
    question_ids: [] as number[],
  });

  const loadLookups = useCallback(async () => {
    try {
      const [cRes, iRes, qRes] = await Promise.all([
        apiFetch<PaginatedResponse<Course>>("/admin/courses", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<User>>("/admin/instructors", { params: { per_page: 50 } }),
        apiFetch<PaginatedResponse<QuestionBankItem>>("/admin/question-bank", { params: { per_page: 50 } }),
      ]);
      setCourses(cRes.data || []);
      setInstructors(iRes.data || []);
      setQuestions(qRes.data || []);
    } catch {
      // Ignore
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<Exam>>("/admin/exams", {
        params: { page, per_page: 15, search: search.trim() },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load exams.");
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
      await apiFetch("/admin/exams", {
        method: "POST",
        body: JSON.stringify({
          course_id: Number(form.course_id),
          instructor_id: Number(form.instructor_id),
          title: form.title,
          duration_minutes: Number(form.duration_minutes) || 60,
          total_marks: Number(form.total_marks) || 100,
          passing_marks: Number(form.passing_marks) || 50,
          max_attempts: Number(form.max_attempts) || 1,
          status: form.status,
          question_ids: form.question_ids,
        }),
      });
      notify("success", "Exam created");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Create failed", err instanceof ApiError ? err.message : "Unable to create exam.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (exam: Exam) => {
    if (!window.confirm(`Delete exam "${exam.title}"?`)) return;
    try {
      await apiFetch(`/admin/exams/${exam.id}`, { method: "DELETE" });
      notify("success", "Exam deleted");
      await loadData();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to delete exam.");
    }
  };

  const toggleQuestion = (id: number) => {
    setForm((prev) => ({
      ...prev,
      question_ids: prev.question_ids.includes(id)
        ? prev.question_ids.filter((q) => q !== id)
        : [...prev.question_ids, id],
    }));
  };

  const columns: ColumnDef<Exam>[] = [
    {
      key: "title",
      header: "Exam",
      render: (ex) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{ex.title}</p>
          <p className="text-xs text-[#6B635E]">
            {ex.course?.title} · {ex.instructor?.name}
          </p>
        </div>
      ),
    },
    {
      key: "marks",
      header: "Marks / Duration",
      render: (ex) => (
        <span className="text-xs">
          Pass {ex.passing_marks}/{ex.total_marks} · {ex.duration_minutes}m
        </span>
      ),
    },
    {
      key: "counts",
      header: "Questions / Attempts",
      render: (ex) => (
        <span className="text-xs">
          {ex.questions_count ?? 0} Qs · {ex.attempts_count ?? 0} attempts
        </span>
      ),
    },
    { key: "status", header: "Status", render: (ex) => <StatusBadge status={ex.status} /> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (ex) => (
        <Button size="sm" variant="ghost" onClick={() => void handleDelete(ex)}>
          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Exams">
      <PageHeader
        title="Exams & Assessments"
        subtitle="Create timed exams, attach question bank items, and publish to learners."
        actions={
          <Button
            onClick={() => {
              setForm({
                course_id: courses[0] ? String(courses[0].id) : "",
                instructor_id: instructors[0] ? String(instructors[0].id) : "",
                title: "",
                duration_minutes: "60",
                total_marks: "100",
                passing_marks: "50",
                max_attempts: "1",
                status: "published",
                question_ids: [],
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Create Exam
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
        searchPlaceholder="Search exams..."
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Exam" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Exam Title">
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
          <div className="grid gap-4 sm:grid-cols-4">
            <FormField label="Duration (min)">
              <input
                type="number"
                min={5}
                className={inputCls}
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
              />
            </FormField>
            <FormField label="Total Marks">
              <input
                type="number"
                className={inputCls}
                value={form.total_marks}
                onChange={(e) => setForm({ ...form, total_marks: e.target.value })}
              />
            </FormField>
            <FormField label="Passing Marks">
              <input
                type="number"
                className={inputCls}
                value={form.passing_marks}
                onChange={(e) => setForm({ ...form, passing_marks: e.target.value })}
              />
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as "draft" | "published" | "archived" })}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </FormField>
          </div>
          {questions.length > 0 && (
            <FormField label="Attach Questions (optional)">
              <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-[#E7DDD5] bg-[#FCF9F6] p-3 text-xs">
                {questions.map((q) => (
                  <label key={q.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.question_ids.includes(q.id)}
                      onChange={() => toggleQuestion(q.id)}
                    />
                    <span className="truncate">{q.question_text}</span>
                  </label>
                ))}
              </div>
            </FormField>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Create Exam"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
