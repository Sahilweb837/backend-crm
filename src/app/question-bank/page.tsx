"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Course, PaginatedResponse, QuestionBankItem } from "@/types/lms";

export default function QuestionBankPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<QuestionBankItem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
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
    type: "mcq" as "mcq" | "multi_select" | "true_false" | "short_answer" | "essay",
    difficulty: "medium" as "easy" | "medium" | "hard",
    question_text: "",
    options_text: "Option A\nOption B\nOption C\nOption D",
    correct_answer: "Option A",
    marks: "5",
  });

  const loadLookups = useCallback(async () => {
    try {
      const cRes = await apiFetch<PaginatedResponse<Course>>("/admin/courses", { params: { per_page: 50 } });
      setCourses(cRes.data || []);
    } catch {
      // Ignore
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<QuestionBankItem>>("/admin/question-bank", {
        params: { page, per_page: 20, search: search.trim() },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load question bank.");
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
      const options = form.options_text
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const correct = form.correct_answer
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await apiFetch("/admin/question-bank", {
        method: "POST",
        body: JSON.stringify({
          course_id: form.course_id ? Number(form.course_id) : null,
          type: form.type,
          difficulty: form.difficulty,
          question_text: form.question_text,
          options_json: options.length > 0 ? options : null,
          correct_answer_json: correct.length > 0 ? correct : null,
          marks: Number(form.marks) || 1,
        }),
      });
      notify("success", "Question added");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Create failed", err instanceof ApiError ? err.message : "Unable to add question.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (q: QuestionBankItem) => {
    if (!window.confirm("Delete this question?")) return;
    try {
      await apiFetch(`/admin/question-bank/${q.id}`, { method: "DELETE" });
      notify("success", "Question deleted");
      await loadData();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to delete.");
    }
  };

  const columns: ColumnDef<QuestionBankItem>[] = [
    {
      key: "question",
      header: "Question",
      render: (q) => (
        <div className="max-w-lg">
          <p className="font-medium text-[#1C1917]">{q.question_text}</p>
          <p className="text-xs text-[#8C827C]">{q.course?.title || "General"}</p>
        </div>
      ),
    },
    { key: "type", header: "Type", render: (q) => <span className="font-mono text-xs uppercase">{q.type}</span> },
    { key: "difficulty", header: "Difficulty", render: (q) => <StatusBadge status={q.difficulty} /> },
    { key: "marks", header: "Marks", render: (q) => <span>{q.marks}</span> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (q) => (
        <Button size="sm" variant="ghost" onClick={() => void handleDelete(q)}>
          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Question Bank">
      <PageHeader
        title="Question Bank"
        subtitle="Manage reusable MCQ, multi-select, and descriptive exam questions."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add Question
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
        searchPlaceholder="Search questions..."
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Question" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Course (optional)">
              <select
                className={inputCls}
                value={form.course_id}
                onChange={(e) => setForm({ ...form, course_id: e.target.value })}
              >
                <option value="">General</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Type">
              <select
                className={inputCls}
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value as "mcq" | "multi_select" | "true_false" | "short_answer" | "essay",
                  })
                }
              >
                <option value="mcq">MCQ</option>
                <option value="multi_select">Multi Select</option>
                <option value="true_false">True / False</option>
                <option value="short_answer">Short Answer</option>
                <option value="essay">Essay</option>
              </select>
            </FormField>
            <FormField label="Difficulty">
              <select
                className={inputCls}
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value as "easy" | "medium" | "hard" })}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </FormField>
          </div>
          <FormField label="Question Text">
            <textarea
              rows={3}
              required
              className={inputCls}
              value={form.question_text}
              onChange={(e) => setForm({ ...form, question_text: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Options (one per line)">
              <textarea
                rows={4}
                className={inputCls}
                value={form.options_text}
                onChange={(e) => setForm({ ...form, options_text: e.target.value })}
              />
            </FormField>
            <div className="space-y-4">
              <FormField label="Correct Answer(s), comma-separated">
                <input
                  className={inputCls}
                  value={form.correct_answer}
                  onChange={(e) => setForm({ ...form, correct_answer: e.target.value })}
                />
              </FormField>
              <FormField label="Marks">
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  className={inputCls}
                  value={form.marks}
                  onChange={(e) => setForm({ ...form, marks: e.target.value })}
                />
              </FormField>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Question"}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
