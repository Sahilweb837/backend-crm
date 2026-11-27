"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, ErrorBanner, LoadingSkeleton, PageHeader } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { PermissionRecord, RoleRecord } from "@/types/lms";

export default function RolesPermissionsPage() {
  const { notify } = useToast();
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [permissions, setPermissions] = useState<PermissionRecord[]>([]);
  const [selected, setSelected] = useState<Record<number, number[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ data: { roles: RoleRecord[]; permissions: PermissionRecord[] } }>("/admin/roles");
      setRoles(res.data.roles || []);
      setPermissions(res.data.permissions || []);
      const map: Record<number, number[]> = {};
      (res.data.roles || []).forEach((r) => {
        map[r.id] = r.permissions.map((p) => p.id);
      });
      setSelected(map);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load roles & permissions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const togglePerm = (roleId: number, permId: number) => {
    setSelected((prev) => {
      const current = prev[roleId] || [];
      return {
        ...prev,
        [roleId]: current.includes(permId) ? current.filter((id) => id !== permId) : [...current, permId],
      };
    });
  };

  const saveRole = async (role: RoleRecord) => {
    try {
      await apiFetch(`/admin/roles/${role.id}/permissions`, {
        method: "PUT",
        body: JSON.stringify({ permission_ids: selected[role.id] || [] }),
      });
      notify("success", "Permissions saved", `${role.name} updated.`);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Super Admin required to modify roles.");
    }
  };

  return (
    <AdminShell title="Roles & Permissions">
      <PageHeader
        title="Roles & RBAC Permissions"
        subtitle="Manage role capabilities across Netcoder LMS modules."
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadData()} />}

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <div className="space-y-6">
          {roles.map((role) => (
            <Card key={role.id}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[#FF6A2B]" />
                  <div>
                    <h2 className="text-base font-bold text-[#1C1917]">{role.name}</h2>
                    <p className="text-xs text-[#6B635E]">{role.description || role.slug}</p>
                  </div>
                </div>
                <Button size="sm" onClick={() => void saveRole(role)}>
                  Save Permissions
                </Button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {permissions.map((perm) => (
                  <label
                    key={perm.id}
                    className="flex items-center gap-2 rounded-xl border border-[#EFE7E0] bg-[#FCF9F6] px-3 py-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={(selected[role.id] || []).includes(perm.id)}
                      onChange={() => togglePerm(role.id, perm.id)}
                    />
                    <span className="font-medium text-[#1C1917]">{perm.name}</span>
                    <span className="ml-auto font-mono text-[10px] text-[#8C827C]">{perm.slug}</span>
                  </label>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
