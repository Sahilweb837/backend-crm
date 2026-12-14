"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  IndianRupee,
  Layers,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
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
import type {
  InstituteOverviewData,
  InstituteStudentItem,
  PaginatedResponse,
  StudentFeeTransactionItem,
} from "@/types/lms";

type SmsTab = "directory" | "overview" | "fees" | "batches";

export default function StudentsInstitutePage() {
  const { notify } = useToast();

  const [tab, setTab] = useState<SmsTab>("directory");
  const [overview, setOverview] = useState<InstituteOverviewData | null>(null);
  const [students, setStudents] = useState<InstituteStudentItem[]>([]);
  const [feeLedger, setFeeLedger] = useState<StudentFeeTransactionItem[]>([]);

  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [feeFilter, setFeeFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Student Admission / Edit Modal
  const [admissionModalOpen, setAdmissionModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<InstituteStudentItem | null>(null);
  const [savingStudent, setSavingStudent] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    status: "active" as "active" | "suspended" | "pending",
    roll_number: "",
    guardian_name: "",
    guardian_phone: "",
    city: "",
    address: "",
    course_id: "",
    batch_id: "",
    admission_date: new Date().toISOString().slice(0, 10),
    fee_total: "25000",
    fee_discount: "0",
    initial_paid: "0",
    payment_mode: "upi" as "upi" | "cash" | "bank_transfer" | "card",
    installment_plan: "two_part",
    next_fee_due_date: "",
    academic_status: "active" as "active" | "completed" | "dropped" | "on_hold",
    remarks: "",
  });

  // Collect Fee Modal
  const [feeTarget, setFeeTarget] = useState<InstituteStudentItem | null>(null);
  const [feeForm, setFeeForm] = useState({
    amount: "",
    payment_mode: "upi" as "upi" | "cash" | "bank_transfer" | "card",
    payment_date: new Date().toISOString().slice(0, 10),
    fee_type: "installment",
    next_fee_due_date: "",
    notes: "",
  });
  const [collectingFee, setCollectingFee] = useState(false);

  // Student 360 Detail Modal
  const [detailStudent, setDetailStudent] = useState<InstituteStudentItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Archive Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<InstituteStudentItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovRes, stuRes, ledgerRes] = await Promise.all([
        apiFetch<{ data: InstituteOverviewData }>("/admin/institute/overview", { noCache: true }),
        apiFetch<PaginatedResponse<InstituteStudentItem>>("/admin/institute/students", {
          params: {
            page,
            per_page: 15,
            search: search.trim(),
            status: statusFilter,
            fee_status: feeFilter,
            batch_id: batchFilter,
          },
          noCache: true,
        }),
        apiFetch<PaginatedResponse<StudentFeeTransactionItem>>("/admin/institute/fee-ledger", {
          params: { per_page: 30, search: search.trim() },
          noCache: true,
        }),
      ]);
      setOverview(ovRes.data);
      setStudents(stuRes.data || []);
      setLastPage(stuRes.last_page);
      setTotal(stuRes.total);
      setFeeLedger(ledgerRes.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load Institute Student Management System.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, feeFilter, batchFilter]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openNewAdmission = () => {
    setEditingStudent(null);
    const defaultCourse = overview?.courses?.[0];
    setForm({
      name: "",
      email: "",
      password: "123",
      phone: "",
      status: "active",
      roll_number: "",
      guardian_name: "",
      guardian_phone: "",
      city: "",
      address: "",
      course_id: defaultCourse ? String(defaultCourse.id) : "",
      batch_id: overview?.batches?.[0] ? String(overview.batches[0].id) : "",
      admission_date: new Date().toISOString().slice(0, 10),
      fee_total: defaultCourse ? String(defaultCourse.price || 25000) : "25000",
      fee_discount: "0",
      initial_paid: "5000",
      payment_mode: "upi",
      installment_plan: "two_part",
      next_fee_due_date: "",
      academic_status: "active",
      remarks: "",
    });
    setAdmissionModalOpen(true);
  };

  const openEditStudent = (s: InstituteStudentItem) => {
    setEditingStudent(s);
    const adm = s.student_admission;
    setForm({
      name: s.name,
      email: s.email,
      password: "",
      phone: s.phone || "",
      status: s.status,
      roll_number: adm?.roll_number || "",
      guardian_name: adm?.guardian_name || "",
      guardian_phone: adm?.guardian_phone || "",
      city: adm?.city || "",
      address: adm?.address || "",
      course_id: adm?.course_id ? String(adm.course_id) : "",
      batch_id: adm?.batch_id ? String(adm.batch_id) : "",
      admission_date: adm?.admission_date || new Date().toISOString().slice(0, 10),
      fee_total: String(adm?.fee_total ?? "25000"),
      fee_discount: String(adm?.fee_discount ?? "0"),
      initial_paid: "0",
      payment_mode: "upi",
      installment_plan: adm?.installment_plan || "two_part",
      next_fee_due_date: adm?.next_fee_due_date || "",
      academic_status: adm?.academic_status || "active",
      remarks: adm?.remarks || "",
    });
    setAdmissionModalOpen(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStudent(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        status: form.status,
        roll_number: form.roll_number.trim() || null,
        guardian_name: form.guardian_name.trim() || null,
        guardian_phone: form.guardian_phone.trim() || null,
        city: form.city.trim() || null,
        address: form.address.trim() || null,
        course_id: form.course_id ? Number(form.course_id) : null,
        batch_id: form.batch_id ? Number(form.batch_id) : null,
        admission_date: form.admission_date || null,
        fee_total: Number(form.fee_total || 0),
        fee_discount: Number(form.fee_discount || 0),
        installment_plan: form.installment_plan,
        next_fee_due_date: form.next_fee_due_date || null,
        academic_status: form.academic_status,
        remarks: form.remarks.trim() || null,
      };
      if (form.password.trim()) {
        payload.password = form.password.trim();
      }

      if (editingStudent) {
        await apiFetch(`/admin/institute/students/${editingStudent.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        notify("success", "Student Record Updated", `${form.name} saved.`);
      } else {
        payload.initial_paid = Number(form.initial_paid || 0);
        payload.payment_mode = form.payment_mode;
        await apiFetch("/admin/institute/students", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("success", "New Admission Recorded", `${form.name} admitted & enrolled.`);
      }
      setAdmissionModalOpen(false);
      await loadAll();
    } catch (err) {
      notify("error", "Save Failed", err instanceof ApiError ? err.message : "Unable to save student.");
    } finally {
      setSavingStudent(false);
    }
  };

  const openFeeModal = (s: InstituteStudentItem) => {
    const adm = s.student_admission;
    const net = Math.max(0, Number(adm?.fee_total ?? 0) - Number(adm?.fee_discount ?? 0));
    const due = Math.max(0, net - Number(adm?.fee_paid ?? 0));
    setFeeTarget(s);
    setFeeForm({
      amount: due > 0 ? String(due) : "5000",
      payment_mode: "upi",
      payment_date: new Date().toISOString().slice(0, 10),
      fee_type: "installment",
      next_fee_due_date: adm?.next_fee_due_date || "",
      notes: "",
    });
  };

  const handleCollectFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feeTarget) return;
    setCollectingFee(true);
    try {
      const res = await apiFetch<{ message: string }>(`/admin/institute/students/${feeTarget.id}/collect-fee`, {
        method: "POST",
        body: JSON.stringify({
          amount: Number(feeForm.amount),
          payment_mode: feeForm.payment_mode,
          payment_date: feeForm.payment_date,
          fee_type: feeForm.fee_type,
          next_fee_due_date: feeForm.next_fee_due_date || null,
          notes: feeForm.notes.trim() || null,
        }),
      });
      notify("success", "Fee Collected", res.message);
      setFeeTarget(null);
      await loadAll();
    } catch (err) {
      notify("error", "Collection Failed", err instanceof ApiError ? err.message : "Unable to collect fee.");
    } finally {
      setCollectingFee(false);
    }
  };

  const openStudent360 = async (s: InstituteStudentItem) => {
    setDetailStudent(s);
    setDetailLoading(true);
    try {
      const res = await apiFetch<{ data: InstituteStudentItem }>(`/admin/institute/students/${s.id}`, {
        noCache: true,
      });
      setDetailStudent(res.data);
    } catch {
      // Keep base row
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/admin/users/${deleteTarget.id}`, { method: "DELETE" });
      notify("success", "Student Archived", `${deleteTarget.name} moved to archive.`);
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      notify("error", "Archive Failed", err instanceof ApiError ? err.message : "Unable to archive.");
    } finally {
      setDeleting(false);
    }
  };

  const kpis = overview?.kpis;

  return (
    <AdminShell title="Student & Institute Management">
      <PageHeader
        title="Student & Institute Management System"
        subtitle="Complete admissions, roll numbers, guardian contacts, batch allocations, fee collection receipts, and academic tracking."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/attendance"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] hover:bg-[#FAFAFA]"
            >
              <CalendarCheck className="h-3.5 w-3.5 text-[#FF5830]" /> Attendance
            </Link>
            <Link
              href="/certificates"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] hover:bg-[#FAFAFA]"
            >
              <Award className="h-3.5 w-3.5 text-emerald-600" /> Certificates
            </Link>
            <Button variant="outline" size="sm" onClick={() => void loadAll()} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Sync
            </Button>
            <Button size="sm" onClick={openNewAdmission}>
              <UserPlus className="h-3.5 w-3.5" /> New Student Admission
            </Button>
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

      {/* Institute KPI Strip */}
      {kpis && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase text-[#7B7E87]">Total Students</p>
            <p className="mt-1 text-2xl font-extrabold text-[#101010]">{kpis.total_students}</p>
            <p className="text-[11px] text-[#6B7280]">{kpis.active_students} active learners</p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase text-[#7B7E87]">Fee Collected</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">₹{kpis.total_collected.toLocaleString()}</p>
            <p className="text-[11px] text-[#6B7280]">{kpis.fully_paid_count} fully paid students</p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase text-[#7B7E87]">Pending Fee Dues</p>
            <p className="mt-1 text-2xl font-extrabold text-[#FF5830]">₹{kpis.pending_fee_amount.toLocaleString()}</p>
            <p className="text-[11px] text-[#6B7280]">{kpis.pending_fee_students} student(s) with balance</p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase text-[#7B7E87]">Institute Batches</p>
            <p className="mt-1 text-2xl font-extrabold text-[#101010]">{kpis.active_batches}</p>
            <p className="text-[11px] text-[#6B7280]">{kpis.attendance_rate}% daily attendance</p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase text-[#7B7E87]">Certificates Issued</p>
            <p className="mt-1 text-2xl font-extrabold text-[#101010]">{kpis.certificates_issued}</p>
            <p className="text-[11px] text-[#6B7280]">Verified digital credentials</p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-[#E5E7EB] pb-3">
        {(
          [
            { key: "directory", label: `Student Admissions & Fees (${total})`, icon: Users },
            { key: "fees", label: `Fee Receipts Ledger (${feeLedger.length})`, icon: Receipt },
            { key: "batches", label: "Batch Capacity & Faculty", icon: Layers },
            { key: "overview", label: "Institute Summary", icon: GraduationCap },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? "border-[#101010] bg-[#101010] text-white"
                  : "border-[#E5E7EB] bg-white text-[#52545A] hover:bg-[#FAFAFA]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: STUDENT ADMISSIONS & FEE DIRECTORY */}
      {tab === "directory" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B7E87]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search by Roll No, Student Name, Guardian, Phone, Email..."
                className="w-full rounded-lg border border-[#D1D5DB] bg-[#FAFAFA] py-1.5 pl-9 pr-3 text-xs outline-none focus:border-[#FF5830]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={batchFilter}
                onChange={(e) => {
                  setPage(1);
                  setBatchFilter(e.target.value);
                }}
                className="rounded-lg border border-[#D1D5DB] bg-[#FAFAFA] px-2.5 py-1.5 text-xs"
              >
                <option value="">All Batches</option>
                {overview?.batches?.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>

              <select
                value={feeFilter}
                onChange={(e) => {
                  setPage(1);
                  setFeeFilter(e.target.value);
                }}
                className="rounded-lg border border-[#D1D5DB] bg-[#FAFAFA] px-2.5 py-1.5 text-xs"
              >
                <option value="">All Fee Status</option>
                <option value="due">Fee Balance Due</option>
                <option value="paid">Fully Paid</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setPage(1);
                  setStatusFilter(e.target.value);
                }}
                className="rounded-lg border border-[#D1D5DB] bg-[#FAFAFA] px-2.5 py-1.5 text-xs"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingSkeleton rows={6} />
          ) : students.length === 0 ? (
            <EmptyState
              title="No student records match"
              description="Click 'New Student Admission' to admit a student with roll number, batch, and fee plan."
              action={
                <Button size="sm" onClick={openNewAdmission}>
                  <UserPlus className="h-3.5 w-3.5" /> New Admission
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-bold uppercase text-[#7B7E87]">
                  <tr>
                    <th className="px-4 py-3">Roll No &amp; Student</th>
                    <th className="px-4 py-3">Guardian &amp; Contact</th>
                    <th className="px-4 py-3">Course &amp; Batch</th>
                    <th className="px-4 py-3">Fee Progress</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F1F3]">
                  {students.map((s) => {
                    const adm = s.student_admission;
                    const netFee = Math.max(0, Number(adm?.fee_total ?? 0) - Number(adm?.fee_discount ?? 0));
                    const paid = Number(adm?.fee_paid ?? 0);
                    const due = Math.max(0, netFee - paid);
                    const pct = netFee > 0 ? Math.min(100, Math.round((paid / netFee) * 100)) : 100;

                    return (
                      <tr key={s.id} className="hover:bg-[#FAFAFA]">
                        <td className="px-4 py-3">
                          <span className="inline-block rounded bg-[#FFF0EC] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FF5830]">
                            {adm?.roll_number || `NC-STU-${s.id}`}
                          </span>
                          <p className="mt-1 font-bold text-[#101010]">{s.name}</p>
                          <p className="text-[11px] text-[#6B7280]">{s.email}</p>
                        </td>
                        <td className="px-4 py-3 text-[#52545A]">
                          <p className="font-semibold">{s.phone || "No phone"}</p>
                          <p className="text-[11px] text-[#7B7E87]">
                            Guardian: {adm?.guardian_name || "—"} {adm?.guardian_phone ? `(${adm.guardian_phone})` : ""}
                          </p>
                          {adm?.city && <p className="text-[10px] text-[#7B7E87]">{adm.city}</p>}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#101010]">{adm?.course?.title || "General Enrollment"}</p>
                          <p className="text-[11px] text-[#6B7280]">
                            Batch: {adm?.batch ? `${adm.batch.name} (${adm.batch.code})` : "Unassigned"}
                          </p>
                          <p className="text-[10px] text-[#7B7E87]">
                            {s.enrollments_count ?? 0} LMS courses · {s.attendances_count ?? 0} att records
                          </p>
                        </td>
                        <td className="px-4 py-3 min-w-[160px]">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-emerald-700">₹{paid.toLocaleString()}</span>
                            <span className={due > 0 ? "font-bold text-[#FF5830]" : "text-[#7B7E87]"}>
                              {due > 0 ? `Due: ₹${due.toLocaleString()}` : "Cleared"}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                            <div
                              className={`h-full rounded-full ${due === 0 ? "bg-emerald-600" : "bg-[#FF5830]"}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="mt-0.5 text-[10px] text-[#7B7E87]">Net Package: ₹{netFee.toLocaleString()}</p>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={s.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex flex-wrap justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => void openStudent360(s)}
                              className="rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-semibold hover:bg-[#F3F4F6]"
                              title="View 360 Profile"
                            >
                              <Eye className="inline h-3 w-3" /> Profile
                            </button>
                            <button
                              type="button"
                              onClick={() => openFeeModal(s)}
                              className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              ₹ Fee
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditStudent(s)}
                              className="rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-semibold hover:bg-[#F3F4F6]"
                            >
                              <Edit3 className="inline h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(s)}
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

          {/* Pagination */}
          {lastPage > 1 && (
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span>
                Page {page} of {lastPage} ({total} total students)
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button size="sm" variant="outline" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FEE RECEIPTS LEDGER */}
      {tab === "fees" && (
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-bold uppercase text-[#7B7E87]">
              <tr>
                <th className="px-4 py-3">Receipt No</th>
                <th className="px-4 py-3">Student &amp; Roll No</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Type &amp; Mode</th>
                <th className="px-4 py-3">Payment Date</th>
                <th className="px-4 py-3">Collected By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F1F3]">
              {feeLedger.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#7B7E87]">
                    No fee receipts recorded yet. Collect fee from the Student Admissions tab to issue receipts.
                  </td>
                </tr>
              ) : (
                feeLedger.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3 font-mono font-bold text-[#FF5830]">{tx.receipt_number}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#101010]">{tx.student?.name || "Student"}</p>
                      <p className="text-[11px] text-[#7B7E87]">{tx.admission?.roll_number || tx.student?.email}</p>
                    </td>
                    <td className="px-4 py-3 font-extrabold text-emerald-700">₹{Number(tx.amount).toLocaleString()}</td>
                    <td className="px-4 py-3 uppercase">
                      <span className="rounded bg-[#F3F4F6] px-2 py-0.5 text-[10px] font-semibold">
                        {tx.fee_type} · {tx.payment_mode}
                      </span>
                    </td>
                    <td className="px-4 py-3">{tx.payment_date}</td>
                    <td className="px-4 py-3 text-[#6B7280]">{tx.collector?.name || "Admin"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: BATCH CAPACITY & FACULTY */}
      {tab === "batches" && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {overview?.batches_summary?.map((b) => (
            <div key={b.id} className="rounded-xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="rounded bg-[#FFF0EC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF5830]">
                  {b.code}
                </span>
                <StatusBadge status={b.status} />
              </div>
              <h3 className="mt-2.5 text-sm font-bold text-[#101010]">{b.name}</h3>
              <p className="text-xs text-[#6B7280]">{b.course?.title || "Program"}</p>
              <div className="mt-4 flex items-center justify-between border-t border-[#F0F1F3] pt-3 text-xs">
                <span className="text-[#52545A]">Faculty: {b.instructor?.name || "Assigned"}</span>
                <span className="font-bold text-[#101010]">
                  {b.enrollments_count ?? 0} / {b.max_students} seats
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: INSTITUTE SUMMARY */}
      {tab === "overview" && overview && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h3 className="text-sm font-bold text-[#101010]">Quick Institute Modules</h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 text-xs">
              <Link href="/courses" className="rounded-lg border border-[#E5E7EB] p-3 hover:border-[#FF5830]">
                <p className="font-bold text-[#101010]">Course Catalog</p>
                <p className="text-[#6B7280]">{overview.courses.length} active programs</p>
              </Link>
              <Link href="/batches" className="rounded-lg border border-[#E5E7EB] p-3 hover:border-[#FF5830]">
                <p className="font-bold text-[#101010]">Batches &amp; Timetables</p>
                <p className="text-[#6B7280]">{overview.batches.length} total batches</p>
              </Link>
              <Link href="/attendance" className="rounded-lg border border-[#E5E7EB] p-3 hover:border-[#FF5830]">
                <p className="font-bold text-[#101010]">Student Attendance</p>
                <p className="text-[#6B7280]">{overview.kpis.attendance_rate}% present rate</p>
              </Link>
              <Link href="/exams" className="rounded-lg border border-[#E5E7EB] p-3 hover:border-[#FF5830]">
                <p className="font-bold text-[#101010]">Exams &amp; Certificates</p>
                <p className="text-[#6B7280]">{overview.kpis.certificates_issued} certificates issued</p>
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h3 className="text-sm font-bold text-[#101010]">Recent Fee Collections</h3>
            <div className="mt-3 space-y-2">
              {overview.recent_receipts.slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-lg border border-[#F0F1F3] px-3 py-2 text-xs">
                  <div>
                    <p className="font-bold text-[#101010]">{r.student?.name}</p>
                    <p className="text-[11px] text-[#7B7E87]">
                      {r.receipt_number} · {r.payment_mode.toUpperCase()}
                    </p>
                  </div>
                  <span className="font-extrabold text-emerald-700">₹{Number(r.amount).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: New Student Admission / Edit Profile */}
      <Modal
        open={admissionModalOpen}
        onClose={() => setAdmissionModalOpen(false)}
        title={editingStudent ? `Edit Student: ${editingStudent.name}` : "New Institute Student Admission"}
      >
        <form onSubmit={handleSaveStudent} className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Student Full Name *">
              <input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </FormField>
            <FormField label="Email Address *">
              <input required type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </FormField>
            <FormField label="Mobile Number">
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </FormField>
            <FormField label={editingStudent ? "Reset Password (optional)" : "Portal Password *"}>
              <input
                required={!editingStudent}
                type="password"
                className={inputCls}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </FormField>
            <FormField label="Roll Number (auto if blank)">
              <input className={inputCls} value={form.roll_number} onChange={(e) => setForm({ ...form, roll_number: e.target.value })} placeholder="NC-STU-0001" />
            </FormField>
            <FormField label="City">
              <input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </FormField>
            <FormField label="Guardian / Father Name">
              <input className={inputCls} value={form.guardian_name} onChange={(e) => setForm({ ...form, guardian_name: e.target.value })} />
            </FormField>
            <FormField label="Guardian Phone">
              <input className={inputCls} value={form.guardian_phone} onChange={(e) => setForm({ ...form, guardian_phone: e.target.value })} />
            </FormField>
            <FormField label="Course / Program">
              <select
                className={inputCls}
                value={form.course_id}
                onChange={(e) => {
                  const cid = e.target.value;
                  const c = overview?.courses?.find((x) => String(x.id) === cid);
                  setForm({
                    ...form,
                    course_id: cid,
                    fee_total: !editingStudent && c ? String(c.price || form.fee_total) : form.fee_total,
                  });
                }}
              >
                <option value="">Select Course...</option>
                {overview?.courses?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Batch Allocation">
              <select className={inputCls} value={form.batch_id} onChange={(e) => setForm({ ...form, batch_id: e.target.value })}>
                <option value="">Select Batch...</option>
                {overview?.batches?.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Total Course Fee (₹)">
              <input type="number" min="0" className={inputCls} value={form.fee_total} onChange={(e) => setForm({ ...form, fee_total: e.target.value })} />
            </FormField>
            <FormField label="Scholarship / Discount (₹)">
              <input type="number" min="0" className={inputCls} value={form.fee_discount} onChange={(e) => setForm({ ...form, fee_discount: e.target.value })} />
            </FormField>

            {!editingStudent && (
              <>
                <FormField label="Initial Fee Paid Now (₹)">
                  <input type="number" min="0" className={inputCls} value={form.initial_paid} onChange={(e) => setForm({ ...form, initial_paid: e.target.value })} />
                </FormField>
                <FormField label="Payment Mode">
                  <select className={inputCls} value={form.payment_mode} onChange={(e) => setForm({ ...form, payment_mode: e.target.value as "upi" | "cash" | "bank_transfer" | "card" })}>
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="card">Card</option>
                  </select>
                </FormField>
              </>
            )}

            <FormField label="Next Installment Due Date">
              <input type="date" className={inputCls} value={form.next_fee_due_date} onChange={(e) => setForm({ ...form, next_fee_due_date: e.target.value })} />
            </FormField>
            <FormField label="Account Status">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as "active" | "suspended" | "pending" })}>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="suspended">Suspended</option>
              </select>
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAdmissionModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingStudent}>
              {savingStudent ? "Saving..." : editingStudent ? "Save Changes" : "Confirm Admission"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Collect Fee Payment */}
      <Modal
        open={Boolean(feeTarget)}
        onClose={() => setFeeTarget(null)}
        title={`Collect Fee: ${feeTarget?.name ?? ""}`}
        subtitle={`Roll No: ${feeTarget?.student_admission?.roll_number || "Student"}`}
      >
        <form onSubmit={handleCollectFee} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Amount (₹) *">
              <input required type="number" min="1" className={inputCls} value={feeForm.amount} onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })} />
            </FormField>
            <FormField label="Payment Mode">
              <select className={inputCls} value={feeForm.payment_mode} onChange={(e) => setFeeForm({ ...feeForm, payment_mode: e.target.value as "upi" | "cash" | "bank_transfer" | "card" })}>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Card</option>
              </select>
            </FormField>
            <FormField label="Fee Type">
              <select className={inputCls} value={feeForm.fee_type} onChange={(e) => setFeeForm({ ...feeForm, fee_type: e.target.value })}>
                <option value="installment">Installment</option>
                <option value="tuition">Tuition Fee</option>
                <option value="admission">Admission Fee</option>
                <option value="exam">Exam Fee</option>
                <option value="certificate">Certificate Fee</option>
              </select>
            </FormField>
            <FormField label="Receipt Date">
              <input required type="date" className={inputCls} value={feeForm.payment_date} onChange={(e) => setFeeForm({ ...feeForm, payment_date: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Notes">
            <input className={inputCls} value={feeForm.notes} onChange={(e) => setFeeForm({ ...feeForm, notes: e.target.value })} placeholder="UPI ref / remarks" />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setFeeTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={collectingFee}>
              {collectingFee ? "Generating..." : "Record Fee & Issue Receipt"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Student 360 Profile */}
      <Modal
        open={Boolean(detailStudent)}
        onClose={() => setDetailStudent(null)}
        title={`Student 360° Profile: ${detailStudent?.name ?? ""}`}
        subtitle={detailStudent?.student_admission?.roll_number || detailStudent?.email}
      >
        {detailLoading ? (
          <LoadingSkeleton rows={4} />
        ) : detailStudent ? (
          <div className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pr-1">
            <div className="grid gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 sm:grid-cols-2">
              <div>
                <p className="text-[#7B7E87]">Roll Number</p>
                <p className="font-mono font-bold text-[#FF5830]">
                  {detailStudent.student_admission?.roll_number || "Not assigned"}
                </p>
              </div>
              <div>
                <p className="text-[#7B7E87]">Course &amp; Batch</p>
                <p className="font-bold text-[#101010]">
                  {detailStudent.student_admission?.course?.title || "—"} ({detailStudent.student_admission?.batch?.name || "—"})
                </p>
              </div>
              <div>
                <p className="text-[#7B7E87]">Guardian</p>
                <p className="font-semibold text-[#101010]">
                  {detailStudent.student_admission?.guardian_name || "—"} {detailStudent.student_admission?.guardian_phone || ""}
                </p>
              </div>
              <div>
                <p className="text-[#7B7E87]">Fee Summary</p>
                <p className="font-bold text-emerald-700">
                  Paid ₹{Number(detailStudent.student_admission?.fee_paid ?? 0).toLocaleString()} / ₹
                  {Math.max(
                    0,
                    Number(detailStudent.student_admission?.fee_total ?? 0) -
                      Number(detailStudent.student_admission?.fee_discount ?? 0)
                  ).toLocaleString()}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 font-bold uppercase tracking-wider text-[#7B7E87]">Fee Receipts History</p>
              {detailStudent.student_fee_transactions?.length ? (
                <div className="space-y-1.5">
                  {detailStudent.student_fee_transactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between rounded-lg border border-[#E5E7EB] px-3 py-2">
                      <div>
                        <span className="font-mono font-bold text-[#FF5830]">{tx.receipt_number}</span>
                        <span className="ml-2 text-[#6B7280]">{tx.payment_date} · {tx.payment_mode.toUpperCase()}</span>
                      </div>
                      <span className="font-bold text-emerald-700">₹{Number(tx.amount).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#7B7E87]">No receipts recorded yet.</p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Modal: Archive Confirmation */}
      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Confirm Student Archive">
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <p>
              Archive student <strong>{deleteTarget?.name}</strong>? Their academic records and receipts remain safely stored.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button onClick={() => void handleDeleteStudent()} disabled={deleting} className="bg-rose-600 hover:bg-rose-700">
              {deleting ? "Archiving..." : "Archive Student"}
            </Button>
          </div>
        </div>
      </Modal>
    </AdminShell>
  );
}
