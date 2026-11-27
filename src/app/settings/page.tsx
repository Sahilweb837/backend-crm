"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Save, Send } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, ErrorBanner, FormField, LoadingSkeleton, PageHeader, inputCls } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type { SettingItem } from "@/types/lms";

export default function SettingsPage() {
  const { notify } = useToast();
  const [settings, setSettings] = useState<SettingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ data: SettingItem[] }>("/admin/settings");
      setSettings(res.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const updateValue = (key: string, value: string) => {
    setSettings((prev) => prev.map((s) => (s.key === key ? { ...s, value } : s)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = settings.map((s) => ({
        key: s.key,
        value: s.value ?? "",
        group: s.group || "general",
        type: (["string", "boolean", "integer", "json"].includes(s.type) ? s.type : "integer") as
          | "string"
          | "boolean"
          | "integer"
          | "json",
        is_public: Boolean(s.is_public),
      }));
      await apiFetch("/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ settings: payload }),
      });
      notify("success", "Settings saved", "Platform settings updated in MySQL.");
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title="Settings">
      <PageHeader
        title="Platform Settings"
        subtitle="Configure Netcoder LMS branding, billing, and system defaults."
        actions={
          <Link
            href="/campaigns"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] hover:bg-[#FAFAFA]"
          >
            <Send className="h-3.5 w-3.5 text-[#FF5830]" />
            Netcoder Campaigns &amp; Email/WhatsApp Setup →
          </Link>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadData()} />}

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <Card>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {settings.map((item) => (
                <FormField key={item.key} label={`${item.group} · ${item.key}`}>
                  <input
                    className={inputCls}
                    value={item.value ?? ""}
                    onChange={(e) => updateValue(item.key, e.target.value)}
                  />
                </FormField>
              ))}
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving || settings.length === 0}>
                <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </AdminShell>
  );
}
