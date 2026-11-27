"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "./Primitives";

export interface ColumnDef<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  search?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  pagination?: {
    currentPage: number;
    lastPage: number;
    total: number;
    onPageChange: (page: number) => void;
  };
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
}

export function DataTable<T extends { id: number | string }>({
  columns,
  data,
  loading,
  error,
  onRetry,
  search,
  onSearchChange,
  searchPlaceholder = "Search records...",
  filters,
  pagination,
  emptyTitle = "No records found",
  emptyDescription = "Adjust your filters or create a new record to get started.",
  emptyAction,
}: DataTableProps<T>) {
  const [draftSearch, setDraftSearch] = useState(search ?? "");

  useEffect(() => {
    setDraftSearch(search ?? "");
  }, [search]);

  useEffect(() => {
    if (!onSearchChange) return;
    if (draftSearch === (search ?? "")) return;
    const timer = setTimeout(() => {
      onSearchChange(draftSearch);
    }, 250);
    return () => clearTimeout(timer);
  }, [draftSearch, search, onSearchChange]);

  return (
    <div className="rounded-2xl border border-[#EFE7E0] bg-white shadow-[0_1px_3px_rgba(28,25,23,0.03)]">
      {(onSearchChange || filters) && (
        <div className="flex flex-col gap-3 border-b border-[#F3ECE6] p-4 sm:flex-row sm:items-center sm:justify-between">
          {onSearchChange ? (
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A918B]" />
              <input
                type="text"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-xl border border-[#E7DDD5] bg-[#FCF9F6] py-2 pl-10 pr-3.5 text-sm text-[#1C1917] placeholder:text-[#9A918B] focus:border-[#FF6A2B] focus:bg-white focus:outline-none"
              />
            </div>
          ) : (
            <div />
          )}
          {filters && <div className="flex flex-wrap items-center gap-2.5">{filters}</div>}
        </div>
      )}

      {error && (
        <div className="p-4">
          <ErrorBanner message={error} onRetry={onRetry} />
        </div>
      )}

      {loading ? (
        <div className="p-5">
          <LoadingSkeleton rows={6} />
        </div>
      ) : data.length === 0 ? (
        <div className="p-6">
          <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#F3ECE6] bg-[#FCF9F6]/70 text-xs font-semibold uppercase tracking-wider text-[#8C827C]">
                {columns.map((col) => (
                  <th key={col.key} className={`px-4 py-3.5 ${col.className || ""}`}>
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFEA]">
              {data.map((row) => (
                <tr key={row.id} className="transition hover:bg-[#FCF9F6]">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 py-3.5 text-[#1C1917] ${col.className || ""}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && pagination.lastPage > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#F3ECE6] px-4 py-3 text-xs text-[#6B635E] sm:flex-row">
          <span>
            Page <strong className="text-[#1C1917]">{pagination.currentPage}</strong> of{" "}
            <strong className="text-[#1C1917]">{pagination.lastPage}</strong> ({pagination.total} total records)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={pagination.currentPage <= 1}
              onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E7DDD5] bg-white px-3 py-1.5 font-semibold text-[#1C1917] hover:bg-[#FAF5F1] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              disabled={pagination.currentPage >= pagination.lastPage}
              onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E7DDD5] bg-white px-3 py-1.5 font-semibold text-[#1C1917] hover:bg-[#FAF5F1] disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
