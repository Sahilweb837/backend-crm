"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { Category, Course, PaginatedResponse, User } from "@/types/lms";

export default function CoursesPage() {
  const { notify } = useToast();
  const [rows, setRows] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [instructors, setInstructors] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    description: "",
    category_id: "",
    instructor_id: "",
    level: "beginner" as "beginner" | "intermediate" | "advanced",
    language: "English",
    price: "0",
    duration_minutes: "60",
    status: "published" as "draft" | "published" | "archived",
    is_featured: false,
  });

  const [curriculumCourse, setCurriculumCourse] = useState<Course | null>(null);
  const [moduleTitle, setModuleTitle] = useState("");
  const [lessonForm, setLessonForm] = useState({ module_id: "", title: "", type: "video", video_url: "", content: "" });

  const loadLookups = useCallback(async () => {
    try {
      const [catRes, instRes] = await Promise.all([
        apiFetch<{ data: Category[] }>("/admin/categories", { params: { all: true } }),
        apiFetch<PaginatedResponse<User>>("/admin/instructors", { params: { per_page: 50 } }),
      ]);
      setCategories(catRes.data || []);
      setInstructors(instRes.data || []);
    } catch {
      // Ignore lookup failures; main table handles error reporting
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<Course>>("/admin/courses", {
        params: { page, per_page: 15, search: search.trim(), status: statusFilter },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load courses.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: "",
      subtitle: "",
      description: "",
      category_id: categories[0] ? String(categories[0].id) : "",
      instructor_id: instructors[0] ? String(instructors[0].id) : "",
      level: "beginner",
      language: "English",
      price: "49.99",
      duration_minutes: "120",
      status: "published",
      is_featured: false,
    });
    setModalOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setForm({
      title: course.title,
      subtitle: course.subtitle || "",
      description: course.description || "",
      category_id: course.category_id ? String(course.category_id) : "",
      instructor_id: String(course.instructor_id),
      level: course.level,
      language: course.language || "English",
      price: String(course.price),
      duration_minutes: String(course.duration_minutes ?? 0),
      status: course.status,
      is_featured: Boolean(course.is_featured),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        subtitle: form.subtitle || null,
        description: form.description || null,
        category_id: form.category_id ? Number(form.category_id) : null,
        instructor_id: Number(form.instructor_id),
        level: form.level,
        language: form.language || "English",
        price: Number(form.price) || 0,
        duration_minutes: Number(form.duration_minutes) || 0,
        status: form.status,
        is_featured: form.is_featured,
      };
      if (editing) {
        await apiFetch(`/admin/courses/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) });
        notify("success", "Course updated", `${form.title} saved.`);
      } else {
        await apiFetch("/admin/courses", { method: "POST", body: JSON.stringify(payload) });
        notify("success", "Course created", `${form.title} created.`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save course.");
    } finally {
      setSaving(false);
    }
  };

  const openCurriculum = async (course: Course) => {
    try {
      const res = await apiFetch<{ data: Course }>(`/admin/courses/${course.id}`);
      setCurriculumCourse(res.data);
      const firstMod = res.data.modules?.[0]?.id;
      setLessonForm({ module_id: firstMod ? String(firstMod) : "", title: "", type: "video", video_url: "", content: "" });
    } catch (err) {
      notify("error", "Load failed", err instanceof ApiError ? err.message : "Unable to load curriculum.");
    }
  };

  const addModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!curriculumCourse || !moduleTitle.trim()) return;
    try {
      await apiFetch(`/admin/courses/${curriculumCourse.id}/modules`, {
        method: "POST",
        body: JSON.stringify({ title: moduleTitle.trim() }),
      });
      setModuleTitle("");
      notify("success", "Module added");
      await openCurriculum(curriculumCourse);
      await loadData();
    } catch (err) {
      notify("error", "Failed", err instanceof ApiError ? err.message : "Unable to add module.");
    }
  };

  const addLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!curriculumCourse || !lessonForm.module_id || !lessonForm.title.trim()) return;
    try {
      await apiFetch(`/admin/courses/${curriculumCourse.id}/lessons`, {
        method: "POST",
        body: JSON.stringify({
          module_id: Number(lessonForm.module_id),
          title: lessonForm.title.trim(),
          type: lessonForm.type,
          video_url: lessonForm.video_url || null,
          content: lessonForm.content || null,
        }),
      });
      notify("success", "Lesson added");
      await openCurriculum(curriculumCourse);
      await loadData();
    } catch (err) {
      notify("error", "Failed", err instanceof ApiError ? err.message : "Unable to add lesson.");
    }
  };

  const handleDelete = async (course: Course) => {
    if (!window.confirm(`Archive course "${course.title}"?`)) return;
    try {
      await apiFetch(`/admin/courses/${course.id}`, { method: "DELETE" });
      notify("success", "Course archived");
      await loadData();
    } catch (err) {
      notify("error", "Delete failed", err instanceof ApiError ? err.message : "Unable to archive course.");
    }
  };

  const columns: ColumnDef<Course>[] = [
    {
      key: "title",
      header: "Course",
      render: (c) => (
        <div>
          <p className="font-semibold text-[#1C1917]">{c.title}</p>
          <p className="text-xs text-[#6B635E]">
            {c.category?.name || "Uncategorized"} · {c.instructor?.name || "Instructor"}
          </p>
        </div>
      ),
    },
    {
      key: "structure",
      header: "Curriculum",
      render: (c) => (
        <span className="text-xs text-[#57504B]">
          {c.modules_count ?? 0} modules · {c.lessons_count ?? 0} lessons
        </span>
      ),
    },
    {
      key: "price",
      header: "Price",
      render: (c) => <span className="font-semibold">${c.price}</span>,
    },
    {
      key: "enrollments",
      header: "Enrollments",
      render: (c) => <span>{c.enrollments_count ?? 0}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (c) => <StatusBadge status={c.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (c) => (
        <div className="flex justify-end gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => void openCurriculum(c)}>
            <Layers className="h-3.5 w-3.5" /> Curriculum
          </Button>
          <Button size="sm" variant="outline" onClick={() => openEdit(c)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void handleDelete(c)}>
            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Courses">
      <PageHeader
        title="Courses Catalog"
        subtitle="Create courses, manage modules and lessons, and publish to students."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Create Course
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
        searchPlaceholder="Search courses..."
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
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        }
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Course" : "Create Course"}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Course Title">
            <input
              className={inputCls}
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </FormField>
          <FormField label="Subtitle">
            <input
              className={inputCls}
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Category">
              <select
                className={inputCls}
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              >
                <option value="">None</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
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
                {instructors.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <FormField label="Price ($)">
              <input
                type="number"
                step="0.01"
                min="0"
                className={inputCls}
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </FormField>
            <FormField label="Duration (min)">
              <input
                type="number"
                min="0"
                className={inputCls}
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
              />
            </FormField>
            <FormField label="Level">
              <select
                className={inputCls}
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value as "beginner" | "intermediate" | "advanced" })}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </FormField>
            <FormField label="Status">
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as "draft" | "published" | "archived" })}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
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
              {saving ? "Saving..." : editing ? "Save Course" : "Create Course"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(curriculumCourse)}
        onClose={() => setCurriculumCourse(null)}
        title={curriculumCourse ? `Curriculum — ${curriculumCourse.title}` : "Curriculum"}
        size="xl"
      >
        {curriculumCourse && (
          <div className="space-y-6">
            <form onSubmit={addModule} className="flex gap-2">
              <input
                className={inputCls}
                placeholder="New module title..."
                value={moduleTitle}
                onChange={(e) => setModuleTitle(e.target.value)}
                required
              />
              <Button type="submit">
                <Plus className="h-4 w-4" /> Add Module
              </Button>
            </form>

            {curriculumCourse.modules && curriculumCourse.modules.length > 0 && (
              <form onSubmit={addLesson} className="space-y-3 rounded-2xl border border-[#EFE7E0] bg-[#FCF9F6] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#8C827C]">Add Lesson</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    className={inputCls}
                    required
                    value={lessonForm.module_id}
                    onChange={(e) => setLessonForm({ ...lessonForm, module_id: e.target.value })}
                  >
                    <option value="">Select module</option>
                    {curriculumCourse.modules.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                  <input
                    className={inputCls}
                    required
                    placeholder="Lesson title"
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                  />
                  <select
                    className={inputCls}
                    value={lessonForm.type}
                    onChange={(e) => setLessonForm({ ...lessonForm, type: e.target.value })}
                  >
                    <option value="video">Video</option>
                    <option value="article">Article</option>
                    <option value="quiz">Quiz</option>
                    <option value="resource">Resource</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    placeholder="Video URL (optional)"
                    value={lessonForm.video_url}
                    onChange={(e) => setLessonForm({ ...lessonForm, video_url: e.target.value })}
                  />
                  <Button type="submit" variant="secondary">
                    Add Lesson
                  </Button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {(curriculumCourse.modules || []).length === 0 ? (
                <p className="py-6 text-center text-sm text-[#8C827C]">No modules added yet.</p>
              ) : (
                curriculumCourse.modules?.map((mod) => (
                  <div key={mod.id} className="rounded-2xl border border-[#EFE7E0] p-4">
                    <div className="flex items-center gap-2 font-bold text-[#1C1917]">
                      <BookOpen className="h-4 w-4 text-[#FF6A2B]" />
                      {mod.title}
                    </div>
                    <ul className="mt-2 space-y-1.5 pl-6 text-xs text-[#57504B]">
                      {(mod.lessons || []).length === 0 ? (
                        <li className="text-[#9A918B]">No lessons in this module.</li>
                      ) : (
                        mod.lessons?.map((l) => (
                          <li key={l.id} className="flex items-center justify-between">
                            <span>{l.title}</span>
                            <span className="rounded-md bg-[#FAF5F1] px-2 py-0.5 font-mono text-[10px] uppercase">
                              {l.type}
                            </span>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
