"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/Primitives";
import { apiFetch, ApiError } from "@/lib/api";
import type { AuditLogItem, PaginatedResponse } from "@/types/lms";

export default function AuditLogsPage() {
  const [rows, setRows] = useState<AuditLogItem[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<AuditLogItem>>("/admin/audit-logs", {
        params: { page, per_page: 25, search: search.trim() },
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const columns: ColumnDef<AuditLogItem>[] = [
    {
      key: "action",
      header: "Action",
      render: (l) => (
        <span className="rounded-lg bg-[#FFF1EA] px-2 py-0.5 font-mono text-xs font-semibold text-[#FF6A2B]">
          {l.action}
        </span>
      ),
    },
    { key: "description", header: "Details", render: (l) => <span className="text-sm">{l.description}</span> },
    {
      key: "user",
      header: "Actor",
      render: (l) => (
        <span className="text-xs text-[#57504B]">
          {l.user ? `${l.user.name} (${l.user.role})` : "System"}
        </span>
      ),
    },
    {
      key: "ip",
      header: "IP / Timestamp",
      render: (l) => (
        <div className="text-xs text-[#6B635E]">
          <p className="font-mono">{l.ip_address || "—"}</p>
          <p>{new Date(l.created_at).toLocaleString()}</p>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Audit Logs">
      <PageHeader title="Audit Logs" subtitle="Immutable trail of authentication, CRUD, billing, and RBAC events." />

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
        searchPlaceholder="Search audit descriptions..."
        pagination={{ currentPage: page, lastPage, total, onPageChange: setPage }}
      />
    </AdminShell>
  );
}
