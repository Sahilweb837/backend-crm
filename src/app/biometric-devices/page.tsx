"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Play,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Wifi,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import {
  Button,
  Card,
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

interface BiometricDeviceItem {
  id: number;
  name: string;
  brand: string;
  serial_number: string;
  ip_address?: string | null;
  port: number;
  protocol: string;
  location?: string | null;
  api_key: string;
  is_active: boolean;
  auto_mark_attendance: boolean;
  work_start_time: string;
  late_grace_minutes: number;
  last_heartbeat_at?: string | null;
  last_sync_at?: string | null;
  total_punches: number;
  notes?: string | null;
  mappings_count?: number;
  logs_count?: number;
}

interface BiometricSummary {
  total_devices: number;
  active_devices: number;
  online_devices: number;
  mapped_users: number;
  punches_today: number;
  unmapped_punches: number;
}

interface StaffOption {
  id: number;
  name: string;
  email: string;
  role: string;
  employee_profile?: {
    employee_code?: string | null;
    department?: string | null;
    designation?: string | null;
  } | null;
}

interface BiometricMappingItem {
  id: number;
  user_id: number;
  device_id?: number | null;
  device_user_id: string;
  card_number?: string | null;
  is_active: boolean;
  user?: StaffOption | null;
  device?: { id: number; name: string; serial_number: string } | null;
}

interface BiometricLogItem {
  id: number;
  device_id: number;
  user_id?: number | null;
  device_user_id: string;
  punch_time: string;
  punch_type: string;
  verify_mode: string;
  sync_status: string;
  device?: { id: number; name: string; serial_number: string; brand: string } | null;
  user?: StaffOption | null;
}

type BioTab = "devices" | "mappings" | "logs";

const BRAND_OPTIONS = [
  { value: "zkteco", label: "ZKTeco" },
  { value: "essl", label: "eSSL" },
  { value: "hikvision", label: "Hikvision" },
  { value: "suprema", label: "Suprema" },
  { value: "realtime", label: "Realtime Biometrics" },
  { value: "generic_push", label: "Generic Push / Bridge" },
];

const PROTOCOL_OPTIONS = [
  { value: "adms_push", label: "ADMS Cloud Push" },
  { value: "http_webhook", label: "HTTP JSON Webhook" },
  { value: "tcp_sdk", label: "TCP / IP SDK (4370)" },
];

export default function BiometricDevicesPage() {
  const { notify } = useToast();

  const [tab, setTab] = useState<BioTab>("devices");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [devices, setDevices] = useState<BiometricDeviceItem[]>([]);
  const [summary, setSummary] = useState<BiometricSummary | null>(null);
  const [pushEndpoint, setPushEndpoint] = useState("");
  const [mappings, setMappings] = useState<BiometricMappingItem[]>([]);
  const [staff, setStaff] = useState<StaffOption[]>([]);
  const [logs, setLogs] = useState<BiometricLogItem[]>([]);
  const [revealedKeys, setRevealedKeys] = useState<Record<number, boolean>>({});

  // Log filters
  const [logDeviceId, setLogDeviceId] = useState("");
  const [logStatus, setLogStatus] = useState("");
  const [logDate, setLogDate] = useState("");

  // Device Modal
  const [deviceModal, setDeviceModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState<BiometricDeviceItem | null>(null);
  const [savingDevice, setSavingDevice] = useState(false);
  const [deviceForm, setDeviceForm] = useState({
    name: "",
    brand: "zkteco",
    serial_number: "",
    ip_address: "",
    port: "4370",
    protocol: "adms_push",
    location: "Head Office - Main Entrance",
    work_start_time: "09:30",
    late_grace_minutes: "15",
    is_active: true,
    auto_mark_attendance: true,
    notes: "",
  });

  // Mapping Modal
  const [mappingModal, setMappingModal] = useState(false);
  const [savingMapping, setSavingMapping] = useState(false);
  const [mappingForm, setMappingForm] = useState({
    user_id: "",
    device_id: "",
    device_user_id: "",
    card_number: "",
  });

  // Simulate Punch Modal
  const [simModal, setSimModal] = useState(false);
  const [simBusy, setSimBusy] = useState(false);
  const [simForm, setSimForm] = useState({
    device_id: "",
    device_user_id: "",
    punch_type: "auto",
    verify_mode: "fingerprint",
  });

  // Confirm Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [devRes, mapRes, logRes] = await Promise.all([
        apiFetch<{ data: BiometricDeviceItem[]; summary: BiometricSummary; push_endpoint: string }>(
          "/admin/biometric/devices",
          { noCache: true }
        ),
        apiFetch<{ data: BiometricMappingItem[]; staff: StaffOption[] }>("/admin/biometric/mappings", {
          noCache: true,
        }),
        apiFetch<{ data: BiometricLogItem[] }>("/admin/biometric/logs", {
          params: {
            device_id: logDeviceId || undefined,
            sync_status: logStatus || undefined,
            date: logDate || undefined,
          },
          noCache: true,
        }),
      ]);

      setDevices(devRes.data || []);
      setSummary(devRes.summary || null);
      setPushEndpoint(devRes.push_endpoint || "");
      setMappings(mapRes.data || []);
      setStaff(mapRes.staff || []);
      setLogs(logRes.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load biometric configuration.");
    } finally {
      setLoading(false);
    }
  }, [logDeviceId, logStatus, logDate]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify("success", `${label} copied`);
    } catch {
      notify("error", "Clipboard unavailable");
    }
  };

  const openCreateDevice = () => {
    setEditingDevice(null);
    setDeviceForm({
      name: "",
      brand: "zkteco",
      serial_number: "",
      ip_address: "",
      port: "4370",
      protocol: "adms_push",
      location: "Head Office - Main Entrance",
      work_start_time: "09:30",
      late_grace_minutes: "15",
      is_active: true,
      auto_mark_attendance: true,
      notes: "",
    });
    setDeviceModal(true);
  };

  const openEditDevice = (d: BiometricDeviceItem) => {
    setEditingDevice(d);
    setDeviceForm({
      name: d.name,
      brand: d.brand,
      serial_number: d.serial_number,
      ip_address: d.ip_address || "",
      port: String(d.port || 4370),
      protocol: d.protocol,
      location: d.location || "",
      work_start_time: d.work_start_time || "09:30",
      late_grace_minutes: String(d.late_grace_minutes ?? 15),
      is_active: Boolean(d.is_active),
      auto_mark_attendance: Boolean(d.auto_mark_attendance),
      notes: d.notes || "",
    });
    setDeviceModal(true);
  };

  const handleSaveDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDevice(true);
    try {
      const payload = {
        name: deviceForm.name.trim(),
        brand: deviceForm.brand,
        serial_number: deviceForm.serial_number.trim().toUpperCase(),
        ip_address: deviceForm.ip_address.trim() || null,
        port: Number(deviceForm.port || 4370),
        protocol: deviceForm.protocol,
        location: deviceForm.location.trim() || null,
        work_start_time: deviceForm.work_start_time,
        late_grace_minutes: Number(deviceForm.late_grace_minutes || 15),
        is_active: deviceForm.is_active,
        auto_mark_attendance: deviceForm.auto_mark_attendance,
        notes: deviceForm.notes.trim() || null,
      };

      if (editingDevice) {
        await apiFetch(`/admin/biometric/devices/${editingDevice.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        notify("success", "Biometric device updated");
      } else {
        await apiFetch("/admin/biometric/devices", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("success", "Biometric device configured");
      }
      setDeviceModal(false);
      await loadAll();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Could not save device.");
    } finally {
      setSavingDevice(false);
    }
  };

  const handleTestDevice = async (d: BiometricDeviceItem) => {
    try {
      const res = await apiFetch<{ reachable: boolean; message: string }>(`/admin/biometric/devices/${d.id}/test`, {
        method: "POST",
      });
      notify(res.reachable ? "success" : "info", d.name, res.message);
      await loadAll();
    } catch (err) {
      notify("error", "Connection test failed", err instanceof ApiError ? err.message : "Failed.");
    }
  };

  const handleRotateKey = async (d: BiometricDeviceItem) => {
    try {
      const res = await apiFetch<{ message: string }>(`/admin/biometric/devices/${d.id}/regenerate-key`, {
        method: "POST",
      });
      notify("success", "API Key Rotated", res.message);
      setRevealedKeys((prev) => ({ ...prev, [d.id]: true }));
      await loadAll();
    } catch (err) {
      notify("error", "Key rotation failed", err instanceof ApiError ? err.message : "Failed.");
    }
  };

  const handleSaveMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMapping(true);
    try {
      await apiFetch("/admin/biometric/mappings", {
        method: "POST",
        body: JSON.stringify({
          user_id: Number(mappingForm.user_id),
          device_id: mappingForm.device_id ? Number(mappingForm.device_id) : null,
          device_user_id: mappingForm.device_user_id.trim(),
          card_number: mappingForm.card_number.trim() || null,
          is_active: true,
        }),
      });
      notify("success", "Staff biometric ID mapped");
      setMappingModal(false);
      setMappingForm({ user_id: "", device_id: "", device_user_id: "", card_number: "" });
      await loadAll();
    } catch (err) {
      notify("error", "Mapping failed", err instanceof ApiError ? err.message : "Could not save mapping.");
    } finally {
      setSavingMapping(false);
    }
  };

  const handleSimulatePunch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimBusy(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/biometric/logs/simulate", {
        method: "POST",
        body: JSON.stringify({
          device_id: Number(simForm.device_id),
          device_user_id: simForm.device_user_id.trim(),
          punch_type: simForm.punch_type,
          verify_mode: simForm.verify_mode,
        }),
      });
      notify("success", "Punch Processed", res.message);
      setSimModal(false);
      setTab("logs");
      await loadAll();
    } catch (err) {
      notify("error", "Simulation failed", err instanceof ApiError ? err.message : "Failed.");
    } finally {
      setSimBusy(false);
    }
  };

  return (
    <AdminShell title="Biometric Devices">
      <PageHeader
        title="Biometric Device Configuration"
        subtitle="Connect ZKTeco, eSSL, Hikvision or webhook attendance machines, map employee IDs & auto-sync daily attendance."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {devices.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSimForm({
                    device_id: String(devices[0].id),
                    device_user_id: mappings[0]?.device_user_id || "101",
                    punch_type: "auto",
                    verify_mode: "fingerprint",
                  });
                  setSimModal(true);
                }}
              >
                <Play className="h-3.5 w-3.5 text-[#FF5830]" /> Simulate Punch
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setMappingModal(true)}>
              <UserPlus className="h-3.5 w-3.5" /> Map Staff ID
            </Button>
            <Button size="sm" onClick={openCreateDevice}>
              <Plus className="h-3.5 w-3.5" /> Add Biometric Device
            </Button>
            <Button variant="outline" size="sm" onClick={() => void loadAll()} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

      {/* Summary KPIs */}
      {summary && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B7E87]">Configured Devices</p>
              <p className="mt-1 text-2xl font-extrabold text-[#101010]">
                {summary.active_devices} <span className="text-xs font-normal text-[#6B7280]">/ {summary.total_devices} total</span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0EC] text-[#FF5830]">
              <Fingerprint className="h-5 w-5" />
            </span>
          </Card>

          <Card className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B7E87]">Online (15m Heartbeat)</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">{summary.online_devices}</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Wifi className="h-5 w-5" />
            </span>
          </Card>

          <Card className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B7E87]">Mapped Staff IDs</p>
              <p className="mt-1 text-2xl font-extrabold text-[#101010]">{summary.mapped_users}</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F2F4] text-[#101010]">
              <Users className="h-5 w-5" />
            </span>
          </Card>

          <Card className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B7E87]">Punches Today</p>
              <p className="mt-1 text-2xl font-extrabold text-[#101010]">
                {summary.punches_today}
                {summary.unmapped_punches > 0 && (
                  <span className="ml-2 text-xs font-bold text-[#FF5830]">({summary.unmapped_punches} unmapped)</span>
                )}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0EC] text-[#FF5830]">
              <Activity className="h-5 w-5" />
            </span>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-3">
        {(
          [
            { key: "devices", label: `Devices & Keys (${devices.length})`, icon: Server },
            { key: "mappings", label: `Staff ID Mappings (${mappings.length})`, icon: Users },
            { key: "logs", label: `Live Punch Logs (${logs.length})`, icon: Activity },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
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

      {loading && devices.length === 0 ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <>
          {/* Tab 1: Devices & Webhook Configuration */}
          {tab === "devices" && (
            <div className="space-y-5">
              {/* Push Webhook Integration Guide */}
              {pushEndpoint && (
                <Card className="border-[#FFE1D7] bg-[#FFF8F5]">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FF5830]">
                        <ShieldCheck className="h-4 w-4" /> Secure Biometric Push Endpoint
                      </p>
                      <p className="mt-1 text-xs text-[#52545A]">
                        Point your ADMS / local office biometric bridge script to this HTTPS endpoint with{" "}
                        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#101010]">
                          X-Device-Key
                        </code>{" "}
                        and{" "}
                        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#101010]">
                          serial_number
                        </code>
                        .
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="rounded-lg border border-[#FFD2C6] bg-white px-3 py-1.5 font-mono text-xs text-[#101010]">
                        POST {pushEndpoint}
                      </code>
                      <Button size="sm" variant="outline" onClick={() => void copyText(pushEndpoint, "Webhook URL")}>
                        <Copy className="h-3.5 w-3.5" /> Copy URL
                      </Button>
                    </div>
                  </div>
                </Card>
              )}

              {devices.length === 0 ? (
                <Card>
                  <EmptyState
                    title="No biometric devices configured"
                    description="Add your ZKTeco, eSSL, Hikvision, or webhook attendance device to start syncing employee punches."
                    action={
                      <Button size="sm" onClick={openCreateDevice}>
                        <Plus className="h-3.5 w-3.5" /> Add First Device
                      </Button>
                    }
                  />
                </Card>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {devices.map((d) => {
                    const keyShown = Boolean(revealedKeys[d.id]);
                    return (
                      <Card key={d.id} className="flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-extrabold text-[#101010]">{d.name}</h3>
                                <StatusBadge status={d.is_active ? "active" : "paused"} />
                                <span className="rounded bg-[#F1F2F4] px-2 py-0.5 text-[10px] font-bold uppercase text-[#52545A]">
                                  {d.brand}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-[#6B7280]">
                                S/N: <span className="font-mono font-semibold text-[#101010]">{d.serial_number}</span>
                                {d.location ? ` · ${d.location}` : ""}
                              </p>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditDevice(d)}
                                className="rounded-lg border border-[#E5E7EB] p-1.5 text-[#52545A] hover:border-[#101010] hover:text-[#101010]"
                                title="Edit device"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    title: `Delete ${d.name}?`,
                                    message: "This removes the biometric device and its punch logs permanently.",
                                    onConfirm: async () => {
                                      await apiFetch(`/admin/biometric/devices/${d.id}`, { method: "DELETE" });
                                      notify("success", `Device ${d.name} deleted`);
                                      await loadAll();
                                    },
                                  })
                                }
                                className="rounded-lg border border-[#E5E7EB] p-1.5 text-rose-500 hover:border-rose-300 hover:bg-rose-50"
                                title="Delete device"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3 text-xs">
                            <div>
                              <p className="text-[10px] font-semibold uppercase text-[#7B7E87]">Network / Protocol</p>
                              <p className="mt-0.5 font-semibold text-[#101010]">
                                {d.ip_address ? `${d.ip_address}:${d.port}` : "Cloud Push Only"} ({d.protocol})
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-semibold uppercase text-[#7B7E87]">Shift &amp; Late Grace</p>
                              <p className="mt-0.5 font-semibold text-[#101010]">
                                {d.work_start_time} (+{d.late_grace_minutes}m)
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-semibold uppercase text-[#7B7E87]">Auto Attendance</p>
                              <p className="mt-0.5 font-semibold text-[#101010]">
                                {d.auto_mark_attendance ? "Enabled" : "Log Only"} · {d.total_punches} punches
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-semibold uppercase text-[#7B7E87]">Last Sync</p>
                              <p className="mt-0.5 font-semibold text-[#101010]">
                                {d.last_sync_at ? new Date(d.last_sync_at).toLocaleString() : "Never"}
                              </p>
                            </div>
                          </div>

                          {/* Device API Key Row */}
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs">
                            <div className="flex min-w-0 items-center gap-2">
                              <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#FF5830]" />
                              <span className="truncate font-mono text-[11px] text-[#101010]">
                                {keyShown ? d.api_key : `${d.api_key.slice(0, 8)}••••••••••••••••••••`}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setRevealedKeys((p) => ({ ...p, [d.id]: !p[d.id] }))}
                                className="rounded p-1 text-[#52545A] hover:bg-[#F3F4F6]"
                                title={keyShown ? "Hide key" : "Show key"}
                              >
                                {keyShown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => void copyText(d.api_key, "Device API Key")}
                                className="rounded p-1 text-[#52545A] hover:bg-[#F3F4F6]"
                                title="Copy API Key"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRotateKey(d)}
                                className="rounded px-2 py-1 text-[10px] font-bold text-[#FF5830] hover:bg-[#FFF0EC]"
                              >
                                Rotate
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F1F3] pt-3">
                          <Button size="sm" variant="outline" onClick={() => void handleTestDevice(d)}>
                            <Wifi className="h-3.5 w-3.5" /> Test Connection
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              setSimForm({
                                device_id: String(d.id),
                                device_user_id: mappings[0]?.device_user_id || "101",
                                punch_type: "auto",
                                verify_mode: "fingerprint",
                              });
                              setSimModal(true);
                            }}
                          >
                            <Play className="h-3.5 w-3.5" /> Simulate Punch
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Staff ID Mappings */}
          {tab === "mappings" && (
            <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                <div>
                  <h2 className="text-sm font-bold text-[#101010]">Employee &amp; Faculty Biometric Mappings</h2>
                  <p className="text-[11px] text-[#6B7280]">
                    Link each staff member to their biometric machine User ID (or RFID card). Employee Codes like{" "}
                    <span className="font-mono text-[#FF5830]">NC-EMP-001</span> also auto-match if unmapped.
                  </p>
                </div>
                <Button size="sm" onClick={() => setMappingModal(true)}>
                  <UserPlus className="h-3.5 w-3.5" /> Add Mapping
                </Button>
              </div>
              {mappings.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No biometric ID mappings yet"
                    description="Map your employees' biometric terminal IDs (e.g. 101, 102) so punches mark attendance automatically."
                    action={
                      <Button size="sm" onClick={() => setMappingModal(true)}>
                        <UserPlus className="h-3.5 w-3.5" /> Map Staff Member
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                        <th className="px-4 py-2.5">Staff Member</th>
                        <th className="px-4 py-2.5">Employee Code</th>
                        <th className="px-4 py-2.5">Device</th>
                        <th className="px-4 py-2.5">Biometric User ID</th>
                        <th className="px-4 py-2.5">RFID Card</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F1F3]">
                      {mappings.map((m) => (
                        <tr key={m.id} className="hover:bg-[#FAFAFA]">
                          <td className="px-4 py-2.5">
                            <p className="font-bold text-[#101010]">{m.user?.name || `User #${m.user_id}`}</p>
                            <p className="text-[11px] text-[#6B7280]">{m.user?.email}</p>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-[#FF5830]">
                            {m.user?.employee_profile?.employee_code || "—"}
                          </td>
                          <td className="px-4 py-2.5 text-[#52545A]">{m.device?.name || "All Devices"}</td>
                          <td className="px-4 py-2.5 font-mono font-bold text-[#101010]">{m.device_user_id}</td>
                          <td className="px-4 py-2.5 font-mono text-[#6B7280]">{m.card_number || "—"}</td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  title: "Remove Mapping?",
                                  message: `Unlink biometric ID ${m.device_user_id} from ${m.user?.name || "this staff member"}?`,
                                  onConfirm: async () => {
                                    await apiFetch(`/admin/biometric/mappings/${m.id}`, { method: "DELETE" });
                                    notify("success", "Mapping removed");
                                    await loadAll();
                                  },
                                })
                              }
                              className="rounded p-1 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Live Punch Logs */}
          {tab === "logs" && (
            <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                <div>
                  <h2 className="text-sm font-bold text-[#101010]">Biometric Punch Logs</h2>
                  <p className="text-[11px] text-[#6B7280]">Latest 150 hardware &amp; test attendance punches</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={logDeviceId}
                    onChange={(e) => setLogDeviceId(e.target.value)}
                    className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="">All Devices</option>
                    {devices.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={logStatus}
                    onChange={(e) => setLogStatus(e.target.value)}
                    className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="">All Statuses</option>
                    <option value="synced">Synced</option>
                    <option value="unmapped">Unmapped</option>
                  </select>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>

              {logs.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No biometric punches recorded yet"
                    description="Configure a device and send a real punch or run Simulate Punch to verify attendance sync."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                        <th className="px-4 py-2.5">Punch Time</th>
                        <th className="px-4 py-2.5">Staff Member</th>
                        <th className="px-4 py-2.5">Device</th>
                        <th className="px-4 py-2.5">Verify Mode</th>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Sync Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F1F3]">
                      {logs.map((log) => (
                        <tr key={log.id} className="hover:bg-[#FAFAFA]">
                          <td className="px-4 py-2.5 font-mono text-[11px] text-[#101010]">
                            {new Date(log.punch_time).toLocaleString()}
                          </td>
                          <td className="px-4 py-2.5">
                            {log.user ? (
                              <div>
                                <p className="font-bold text-[#101010]">{log.user.name}</p>
                                <p className="font-mono text-[10px] text-[#6B7280]">
                                  ID: {log.device_user_id}
                                  {log.user.employee_profile?.employee_code
                                    ? ` · ${log.user.employee_profile.employee_code}`
                                    : ""}
                                </p>
                              </div>
                            ) : (
                              <span className="font-mono font-semibold text-amber-700">
                                Unmapped ID: {log.device_user_id}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-[#52545A]">{log.device?.name || `#${log.device_id}`}</td>
                          <td className="px-4 py-2.5 uppercase text-[#52545A]">{log.verify_mode}</td>
                          <td className="px-4 py-2.5 capitalize text-[#52545A]">{log.punch_type.replace(/_/g, " ")}</td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                log.sync_status === "synced"
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-amber-200 bg-amber-50 text-amber-800"
                              }`}
                            >
                              {log.sync_status === "synced" && <CheckCircle2 className="h-3 w-3" />}
                              {log.sync_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Add / Edit Biometric Device Modal */}
      <Modal
        open={deviceModal}
        onClose={() => setDeviceModal(false)}
        title={editingDevice ? `Edit Device: ${editingDevice.name}` : "Add Biometric Device"}
        size="lg"
      >
        <form onSubmit={handleSaveDevice} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Device Name *">
              <input
                required
                className={inputCls}
                value={deviceForm.name}
                onChange={(e) => setDeviceForm({ ...deviceForm, name: e.target.value })}
                placeholder="Main Gate ZKTeco K40"
              />
            </FormField>
            <FormField label="Hardware Brand">
              <select
                className={inputCls}
                value={deviceForm.brand}
                onChange={(e) => setDeviceForm({ ...deviceForm, brand: e.target.value })}
              >
                {BRAND_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Serial Number *">
              <input
                required
                className={inputCls}
                value={deviceForm.serial_number}
                onChange={(e) => setDeviceForm({ ...deviceForm, serial_number: e.target.value })}
                placeholder="ZK-2026-001"
              />
            </FormField>
            <FormField label="Sync Protocol">
              <select
                className={inputCls}
                value={deviceForm.protocol}
                onChange={(e) => setDeviceForm({ ...deviceForm, protocol: e.target.value })}
              >
                {PROTOCOL_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="Device IP Address (Optional)">
              <input
                className={inputCls}
                value={deviceForm.ip_address}
                onChange={(e) => setDeviceForm({ ...deviceForm, ip_address: e.target.value })}
                placeholder="192.168.1.201"
              />
            </FormField>
            <FormField label="Port">
              <input
                type="number"
                className={inputCls}
                value={deviceForm.port}
                onChange={(e) => setDeviceForm({ ...deviceForm, port: e.target.value })}
              />
            </FormField>
            <FormField label="Location">
              <input
                className={inputCls}
                value={deviceForm.location}
                onChange={(e) => setDeviceForm({ ...deviceForm, location: e.target.value })}
                placeholder="Reception Desk"
              />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Shift Start Time (24h)">
              <input
                type="time"
                className={inputCls}
                value={deviceForm.work_start_time}
                onChange={(e) => setDeviceForm({ ...deviceForm, work_start_time: e.target.value })}
              />
            </FormField>
            <FormField label="Late Grace Period (Minutes)">
              <input
                type="number"
                min={0}
                max={180}
                className={inputCls}
                value={deviceForm.late_grace_minutes}
                onChange={(e) => setDeviceForm({ ...deviceForm, late_grace_minutes: e.target.value })}
              />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs">
              <span className="font-semibold text-[#101010]">Device Active</span>
              <input
                type="checkbox"
                checked={deviceForm.is_active}
                onChange={(e) => setDeviceForm({ ...deviceForm, is_active: e.target.checked })}
                className="h-4 w-4 accent-[#FF5830]"
              />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs">
              <span className="font-semibold text-[#101010]">Auto-Mark Employee Attendance</span>
              <input
                type="checkbox"
                checked={deviceForm.auto_mark_attendance}
                onChange={(e) => setDeviceForm({ ...deviceForm, auto_mark_attendance: e.target.checked })}
                className="h-4 w-4 accent-[#FF5830]"
              />
            </label>
          </div>

          <FormField label="Notes">
            <input
              className={inputCls}
              value={deviceForm.notes}
              onChange={(e) => setDeviceForm({ ...deviceForm, notes: e.target.value })}
              placeholder="Optional installation or network notes"
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDeviceModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingDevice}>
              {savingDevice ? "Saving..." : editingDevice ? "Update Device" : "Save Device"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Map Staff ID Modal */}
      <Modal open={mappingModal} onClose={() => setMappingModal(false)} title="Map Staff Member to Biometric ID">
        <form onSubmit={handleSaveMapping} className="space-y-4">
          <FormField label="Staff / Faculty Member *">
            <select
              required
              className={inputCls}
              value={mappingForm.user_id}
              onChange={(e) => setMappingForm({ ...mappingForm, user_id: e.target.value })}
            >
              <option value="">Select staff member...</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.employee_profile?.employee_code || s.role})
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Biometric Device Scope">
            <select
              className={inputCls}
              value={mappingForm.device_id}
              onChange={(e) => setMappingForm({ ...mappingForm, device_id: e.target.value })}
            >
              <option value="">All Devices (Global Mapping)</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.serial_number})
                </option>
              ))}
            </select>
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Device User ID *">
              <input
                required
                className={inputCls}
                value={mappingForm.device_user_id}
                onChange={(e) => setMappingForm({ ...mappingForm, device_user_id: e.target.value })}
                placeholder="101"
              />
            </FormField>
            <FormField label="RFID Card Number (Optional)">
              <input
                className={inputCls}
                value={mappingForm.card_number}
                onChange={(e) => setMappingForm({ ...mappingForm, card_number: e.target.value })}
                placeholder="0008452190"
              />
            </FormField>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setMappingModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingMapping}>
              {savingMapping ? "Saving..." : "Save Mapping"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Simulate Punch Modal */}
      <Modal open={simModal} onClose={() => setSimModal(false)} title="Simulate Biometric Punch">
        <form onSubmit={handleSimulatePunch} className="space-y-4">
          <FormField label="Biometric Device *">
            <select
              required
              className={inputCls}
              value={simForm.device_id}
              onChange={(e) => setSimForm({ ...simForm, device_id: e.target.value })}
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.serial_number})
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Device User ID / Employee Code *">
            <input
              required
              className={inputCls}
              value={simForm.device_user_id}
              onChange={(e) => setSimForm({ ...simForm, device_user_id: e.target.value })}
              placeholder="101 or NC-EMP-001"
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Verify Mode">
              <select
                className={inputCls}
                value={simForm.verify_mode}
                onChange={(e) => setSimForm({ ...simForm, verify_mode: e.target.value })}
              >
                <option value="fingerprint">Fingerprint</option>
                <option value="face">Face Recognition</option>
                <option value="rfid">RFID Card</option>
                <option value="pin">PIN</option>
              </select>
            </FormField>
            <FormField label="Punch Type">
              <select
                className={inputCls}
                value={simForm.punch_type}
                onChange={(e) => setSimForm({ ...simForm, punch_type: e.target.value })}
              >
                <option value="auto">Auto (Check-In / Check-Out)</option>
                <option value="check_in">Check In</option>
                <option value="check_out">Check Out</option>
              </select>
            </FormField>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSimModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={simBusy}>
              <Play className="h-3.5 w-3.5" /> {simBusy ? "Processing..." : "Send Test Punch"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title={deleteTarget?.title || "Confirm"}
        size="md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>{deleteTarget.message}</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await deleteTarget.onConfirm();
                    setDeleteTarget(null);
                  } catch (err) {
                    notify("error", "Delete failed", err instanceof ApiError ? err.message : "Failed.");
                  } finally {
                    setDeleting(false);
                  }
                }}
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
