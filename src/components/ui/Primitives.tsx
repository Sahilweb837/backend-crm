"use client";

import React from "react";
import { AlertTriangle, Inbox, RefreshCw, X } from "lucide-react";

const STATUS_STYLES: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  issued: "bg-emerald-50 text-emerald-700 border-emerald-200",
  present: "bg-emerald-50 text-emerald-700 border-emerald-200",
  graded: "bg-emerald-50 text-emerald-700 border-emerald-200",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-blue-50 text-blue-700 border-blue-200",
  live: "bg-[#FFF0EC] text-[#FF5830] border-[#FFD2C6]",
  scheduled: "bg-[#FFF0EC] text-[#FF5830] border-[#FFD2C6]",
  upcoming: "bg-[#FFF0EC] text-[#FF5830] border-[#FFD2C6]",
  interested: "bg-emerald-50 text-emerald-700 border-emerald-200",
  converted: "bg-indigo-50 text-indigo-700 border-indigo-200",
  follow_up: "bg-[#FFF0EC] text-[#FF5830] border-[#FFD2C6]",
  called: "bg-sky-50 text-sky-700 border-sky-200",
  new: "bg-slate-100 text-slate-700 border-slate-200",
  no_answer: "bg-amber-50 text-amber-700 border-amber-200",
  not_interested: "bg-rose-50 text-rose-700 border-rose-200",
  in_progress: "bg-amber-50 text-amber-700 border-amber-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  late: "bg-amber-50 text-amber-700 border-amber-200",
  rescheduled: "bg-amber-50 text-amber-700 border-amber-200",
  submitted: "bg-amber-50 text-amber-700 border-amber-200",
  draft: "bg-stone-100 text-stone-600 border-stone-200",
  paused: "bg-stone-100 text-stone-600 border-stone-200",
  closed: "bg-stone-100 text-stone-600 border-stone-200",
  archived: "bg-stone-100 text-stone-600 border-stone-200",
  suspended: "bg-rose-50 text-rose-700 border-rose-200",
  cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  revoked: "bg-rose-50 text-rose-700 border-rose-200",
  refunded: "bg-rose-50 text-rose-700 border-rose-200",
  failed: "bg-rose-50 text-rose-700 border-rose-200",
  absent: "bg-rose-50 text-rose-700 border-rose-200",
  open: "bg-rose-50 text-rose-700 border-rose-200",
  high: "bg-orange-50 text-orange-700 border-orange-200",
  urgent: "bg-rose-50 text-rose-700 border-rose-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  blocked: "bg-rose-50 text-rose-700 border-rose-200",
  review: "bg-indigo-50 text-indigo-700 border-indigo-200",
  wfh: "bg-sky-50 text-sky-700 border-sky-200",
  half_day: "bg-amber-50 text-amber-700 border-amber-200",
  processing: "bg-sky-50 text-sky-700 border-sky-200",
  reimbursed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  on_hold: "bg-amber-50 text-amber-700 border-amber-200",
  lead: "bg-slate-100 text-slate-700 border-slate-200",
  medium: "bg-sky-50 text-sky-700 border-sky-200",
  low: "bg-stone-100 text-stone-600 border-stone-200",
};

export function StatusBadge({ status }: { status?: string | null }) {
  const key = (status || "unknown").toLowerCase();
  const classes = STATUS_STYLES[key] || "bg-stone-100 text-stone-700 border-stone-200";
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${classes}`}>
      {key.replace(/_/g, " ")}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1C1917] sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-[#6B635E]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md";
}) {
  const variants = {
    primary: "bg-[#FF5830] text-white hover:bg-[#E54720] shadow-sm shadow-[#FF5830]/20",
    secondary: "bg-[#FFF0EC] text-[#FF5830] hover:bg-[#FFE1D9]",
    outline: "border border-[#E5E7EB] bg-white text-[#101010] hover:bg-[#F7F7F8]",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
    ghost: "text-[#52545A] hover:bg-[#F3F4F6] hover:text-[#101010]",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs rounded-md",
    md: "px-3.5 py-2 text-sm rounded-lg",
  };

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-lg border border-[#E5E7EB] bg-white p-5 ${className}`}>
      {children}
    </div>
  );
}

export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-14 w-full animate-pulse rounded-2xl bg-[#F5EFEA]" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E7DDD5] bg-[#FCF9F6] px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1EA] text-[#FF6A2B]">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[#1C1917]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[#6B635E]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 shadow-sm hover:bg-rose-100"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: "md" | "lg" | "xl";
}) {
  if (!open) return null;
  const widths = {
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div className={`max-h-[90vh] w-full overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl ${widths[size]}`}>
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <div>
            <h2 className="text-base font-bold text-[#101010]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#52545A]">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7B7E87] hover:bg-[#F3F4F6] hover:text-[#101010]"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-[#374151]">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export const inputCls =
  "w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#101010] placeholder:text-[#9CA3AF] focus:border-[#FF5830] focus:outline-none focus:ring-2 focus:ring-[#FF5830]/15";
