"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Mail,
  MessageCircle,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Settings2,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import {
  Button,
  EmptyState,
  ErrorBanner,
  FormField,
  LoadingSkeleton,
  Modal,
  StatusBadge,
  inputCls,
} from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, ApiError } from "@/lib/api";
import type {
  CampaignOverviewData,
  CampaignRecipientLog,
  CampaignRecord,
  EmailProviderId,
  WhatsAppProviderId,
} from "@/types/lms";

type CampaignsTab = "campaigns" | "automation" | "settings";

const EMAIL_PROVIDERS: Array<{ id: EmailProviderId; title: string; subtitle: string; badge: string }> = [
  { id: "smtp", title: "SMTP / Gmail App Password", subtitle: "Use Gmail, Zoho, cPanel, or custom SMTP host", badge: "SMTP" },
  { id: "resend", title: "Resend API", subtitle: "Fast transactional + bulk API with clean deliverability", badge: "API" },
  { id: "brevo", title: "Brevo (Sendinblue)", subtitle: "High-volume marketing & CRM campaign API", badge: "API" },
  { id: "mailgun", title: "Mailgun", subtitle: "Scalable domain-verified email delivery (US/EU)", badge: "API" },
  { id: "log", title: "Local Log Sandbox", subtitle: "Writes emails to Laravel logs without external creds", badge: "TEST" },
];

const WHATSAPP_PROVIDERS: Array<{ id: WhatsAppProviderId; title: string; subtitle: string; badge: string }> = [
  { id: "wa_me", title: "CRM 1-Click wa.me", subtitle: "Free instant WhatsApp launch links per lead", badge: "FREE" },
  { id: "meta_cloud", title: "Meta WhatsApp Cloud API", subtitle: "Official automated Photo + Caption sending", badge: "AUTO" },
  { id: "webhook", title: "BSP Webhook (AiSensy / WATI / Twilio)", subtitle: "Connect any WhatsApp API webhook + Bearer token", badge: "WEBHOOK" },
];

export default function NetcoderCampaignsPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<CampaignsTab>("campaigns");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<CampaignOverviewData | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);

  // Composer Modal
  const [composerOpen, setComposerOpen] = useState(false);
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingBrochure, setUploadingBrochure] = useState(false);
  const [form, setForm] = useState({
    name: "",
    channel: "both" as "email" | "whatsapp" | "both",
    audience: "crm_all" as CampaignRecord["audience"],
    audience_filter: "interested",
    custom_recipients: "",
    subject: "",
    body: "Hi {{name}},\n\nGreetings from Netcoder Technology! Explore our upcoming {{course}} batch and download the attached brochure.\n\nReply here or call us to book a demo session.",
    image_path: "",
    image_url: "",
    brochure_path: "",
    brochure_url: "",
    trigger_type: "manual" as CampaignRecord["trigger_type"],
    scheduled_at: "",
    send_now: true,
  });

  // Logs Drawer/Modal
  const [logsCampaign, setLogsCampaign] = useState<CampaignRecord | null>(null);
  const [logs, setLogs] = useState<CampaignRecipientLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // Settings Selection & Per-Option Config State
  const [selectedEmailProvider, setSelectedEmailProvider] = useState<EmailProviderId>("smtp");
  const [selectedWaProvider, setSelectedWaProvider] = useState<WhatsAppProviderId>("wa_me");
  const [emailConfig, setEmailConfig] = useState<Record<string, string>>({
    host: "smtp.gmail.com",
    port: "587",
    encryption: "tls",
    username: "",
    password: "",
    from_email: "hello@netcoder.in",
    from_name: "Netcoder Technology",
    api_key: "",
    domain: "",
    region: "us",
  });
  const [waConfig, setWaConfig] = useState<Record<string, string>>({
    country_code: "91",
    signature: "Netcoder Technology",
    phone_number_id: "",
    access_token: "",
    api_version: "v21.0",
    webhook_url: "",
    token: "",
    template_name: "netcoder_brochure",
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [testPhone, setTestPhone] = useState("");
  const [testingEmail, setTestingEmail] = useState(false);
  const [testingWa, setTestingWa] = useState(false);
  const [testWaLink, setTestWaLink] = useState<string | null>(null);

  // Custom Confirm Popup
  const [deleteTarget, setDeleteTarget] = useState<CampaignRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovRes, listRes] = await Promise.all([
        apiFetch<{ data: CampaignOverviewData }>("/admin/campaigns/overview", { noCache: true }),
        apiFetch<{ data: CampaignRecord[] }>("/admin/campaigns", { noCache: true }),
      ]);
      setOverview(ovRes.data);
      setCampaigns(listRes.data || []);

      const settings = ovRes.data.settings;
      if (settings) {
        setSelectedEmailProvider(settings.active_email_provider || "log");
        setSelectedWaProvider(settings.active_whatsapp_provider || "wa_me");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load Netcoder Campaigns.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Populate config panel cleanly when switching selected provider card
  useEffect(() => {
    const saved = overview?.settings?.email?.[selectedEmailProvider];
    let fromEmail = String(saved?.from_email ?? (selectedEmailProvider === "resend" ? "onboarding@resend.dev" : "hello@netcoder.in"));
    if (selectedEmailProvider === "resend" && (fromEmail.includes(".local") || fromEmail.includes("focotech") || !fromEmail)) {
      fromEmail = "onboarding@resend.dev";
    }
    setEmailConfig((prev) => ({
      ...prev,
      host: String(saved?.host ?? (selectedEmailProvider === "smtp" ? "smtp.gmail.com" : "")),
      port: String(saved?.port ?? "587"),
      encryption: String(saved?.encryption ?? "tls"),
      username: String(saved?.username ?? ""),
      password: "",
      from_email: fromEmail,
      from_name: String(saved?.from_name ?? "Netcoder Technology"),
      api_key: "",
      domain: String(saved?.domain ?? ""),
      region: String(saved?.region ?? "us"),
    }));
  }, [selectedEmailProvider, overview]);

  useEffect(() => {
    const saved = overview?.settings?.whatsapp?.[selectedWaProvider];
    if (saved) {
      setWaConfig((prev) => ({
        ...prev,
        country_code: String(saved.country_code ?? "91"),
        signature: String(saved.signature ?? "Netcoder Technology"),
        phone_number_id: String(saved.phone_number_id ?? ""),
        access_token: "",
        api_version: String(saved.api_version ?? "v21.0"),
        webhook_url: String(saved.webhook_url ?? ""),
        token: "",
        template_name: String(saved.template_name ?? "netcoder_brochure"),
      }));
    }
  }, [selectedWaProvider, overview]);

  const handleUploadAsset = async (file: File, kind: "image" | "brochure") => {
    if (kind === "image") setUploadingImage(true);
    else setUploadingBrochure(true);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      const res = await apiFetch<{ data: { path: string; url: string; name: string } }>("/admin/campaigns/upload", {
        method: "POST",
        body: fd,
      });
      if (kind === "image") {
        setForm((p) => ({ ...p, image_path: res.data.path, image_url: res.data.url }));
        notify("success", "Photo uploaded", res.data.name);
      } else {
        setForm((p) => ({ ...p, brochure_path: res.data.path, brochure_url: res.data.url }));
        notify("success", "Brochure uploaded", res.data.name);
      }
    } catch (err) {
      notify("error", "Upload failed", err instanceof ApiError ? err.message : "Unable to upload file.");
    } finally {
      if (kind === "image") setUploadingImage(false);
      else setUploadingBrochure(false);
    }
  };

  const openComposer = (mode: "manual" | "automation") => {
    setForm({
      name: mode === "automation" ? "New Lead Auto Brochure" : "",
      channel: "both",
      audience: "crm_all",
      audience_filter: "interested",
      custom_recipients: "",
      subject: mode === "automation" ? "Welcome to Netcoder Technology — Course Brochure" : "",
      body:
        mode === "automation"
          ? "Hi {{name}},\n\nThank you for your interest in {{course}} at Netcoder Technology. We have attached our program poster & brochure.\n\nOur counselor will connect with you shortly!"
          : "Hi {{name}},\n\nExplore our upcoming {{course}} batch at Netcoder Technology. View the uploaded photo & brochure for complete curriculum details.",
      image_path: "",
      image_url: "",
      brochure_path: "",
      brochure_url: "",
      trigger_type: mode === "automation" ? "auto_lead_created" : "manual",
      scheduled_at: "",
      send_now: mode === "manual",
    });
    setComposerOpen(true);
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCampaign(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/campaigns", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          scheduled_at: form.trigger_type === "scheduled" && form.scheduled_at ? form.scheduled_at : null,
        }),
      });
      notify("success", "Campaign saved", res.message);
      setComposerOpen(false);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save campaign.");
    } finally {
      setSavingCampaign(false);
    }
  };

  const handleSendExisting = async (c: CampaignRecord) => {
    try {
      const res = await apiFetch<{ message: string }>(`/admin/campaigns/${c.id}/send`, { method: "POST" });
      notify("success", "Campaign dispatched", res.message);
      await loadData();
    } catch (err) {
      notify("error", "Dispatch failed", err instanceof ApiError ? err.message : "Unable to send campaign.");
    }
  };

  const handleToggleAutomation = async (c: CampaignRecord) => {
    try {
      const res = await apiFetch<{ message: string }>(`/admin/campaigns/${c.id}/toggle`, { method: "POST" });
      notify("success", res.message);
      await loadData();
    } catch (err) {
      notify("error", "Toggle failed", err instanceof ApiError ? err.message : "Unable to update automation.");
    }
  };

  const openLogs = async (c: CampaignRecord) => {
    setLogsCampaign(c);
    setLogsLoading(true);
    try {
      const res = await apiFetch<{ data: CampaignRecipientLog[] }>(`/admin/campaigns/${c.id}/recipients`, { noCache: true });
      setLogs(res.data || []);
    } catch {
      setLogs([]);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleSaveEmailProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/campaigns/settings", {
        method: "POST",
        body: JSON.stringify({
          channel: "email",
          provider: selectedEmailProvider,
          activate: true,
          config: emailConfig,
        }),
      });
      notify("success", "Email settings saved", res.message);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save email settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveWaProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/campaigns/settings", {
        method: "POST",
        body: JSON.stringify({
          channel: "whatsapp",
          provider: selectedWaProvider,
          activate: true,
          config: waConfig,
        }),
      });
      notify("success", "WhatsApp settings saved", res.message);
      await loadData();
    } catch (err) {
      notify("error", "Save failed", err instanceof ApiError ? err.message : "Unable to save WhatsApp settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmailAddress.trim()) {
      notify("error", "Enter a test email address first");
      return;
    }
    setTestingEmail(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/campaigns/test-email", {
        method: "POST",
        body: JSON.stringify({ to_email: testEmailAddress.trim() }),
      });
      notify("success", "Test email dispatched", res.message);
    } catch (err) {
      notify("error", "Test email failed", err instanceof ApiError ? err.message : "Check your Email settings.");
    } finally {
      setTestingEmail(false);
    }
  };

  const handleTestWhatsApp = async () => {
    if (!testPhone.trim()) {
      notify("error", "Enter a phone number first");
      return;
    }
    setTestingWa(true);
    setTestWaLink(null);
    try {
      const res = await apiFetch<{ message: string; data?: { wa_link?: string } }>("/admin/campaigns/test-whatsapp", {
        method: "POST",
        body: JSON.stringify({ phone: testPhone.trim() }),
      });
      notify("success", "WhatsApp test ready", res.message);
      if (res.data?.wa_link) setTestWaLink(res.data.wa_link);
    } catch (err) {
      notify("error", "WhatsApp test failed", err instanceof ApiError ? err.message : "Check WhatsApp settings.");
    } finally {
      setTestingWa(false);
    }
  };

  const manualCampaigns = campaigns.filter((c) => !c.is_automation_enabled && c.trigger_type !== "auto_lead_created" && c.trigger_type !== "auto_lead_interested");
  const automationRules = campaigns.filter((c) => c.trigger_type === "auto_lead_created" || c.trigger_type === "auto_lead_interested");
  const kpis = overview?.kpis;
  const activeEmail = overview?.settings?.active_email_provider || "log";
  const activeWa = overview?.settings?.active_whatsapp_provider || "wa_me";

  return (
    <AdminShell title="Netcoder Campaigns">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#101010] sm:text-2xl">Netcoder Campaigns</h1>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Send bulk Email &amp; WhatsApp broadcasts with uploaded photos &amp; brochures, automate CRM lead welcome messages, and configure providers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setTab("settings")}>
            <Settings2 className="h-3.5 w-3.5" /> Provider Settings
          </Button>
          <Button variant="outline" size="sm" onClick={() => openComposer("automation")}>
            <Zap className="h-3.5 w-3.5 text-[#FF5830]" /> New Automation Rule
          </Button>
          <Button size="sm" onClick={() => openComposer("manual")}>
            <Send className="h-3.5 w-3.5" /> Create &amp; Send All
          </Button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void loadData()} />}

      {/* Summary Bar */}
      {kpis && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Active Email Channel</p>
            <p className="mt-1 flex items-center gap-1.5 text-base font-bold uppercase text-[#101010]">
              <Mail className="h-4 w-4 text-[#FF5830]" /> {activeEmail}
            </p>
            <p className="mt-0.5 text-[11px] text-[#6B7280]">Click Settings to switch SMTP / API</p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Active WhatsApp Channel</p>
            <p className="mt-1 flex items-center gap-1.5 text-base font-bold uppercase text-[#101010]">
              <MessageCircle className="h-4 w-4 text-emerald-600" /> {activeWa.replace("_", " ")}
            </p>
            <p className="mt-0.5 text-[11px] text-[#6B7280]">Supports Photo, Brochure &amp; Templates</p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Lead Automations</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#101010]">{kpis.active_automations} active</p>
            <p className="mt-0.5 text-[11px] text-[#6B7280]">Auto-triggers on new CRM leads</p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Messages Sent / Reach</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#101010]">
              {kpis.sent_messages} <span className="text-xs font-normal text-rose-600">({kpis.failed_messages} failed)</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#6B7280]">
              {kpis.crm_leads_count} CRM leads · {kpis.students_count} students
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "campaigns", label: `Campaigns & Send All (${manualCampaigns.length})`, icon: Send },
              { key: "automation", label: `Lead Automation (${automationRules.length})`, icon: Zap },
              { key: "settings", label: "Channel & API Settings", icon: Settings2 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-[#101010] bg-[#101010] text-white"
                    : "border-[#E5E7EB] bg-white text-[#4B4D54] hover:bg-[#FAFAFA]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {loading && !overview ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <>
          {/* Tab 1: Campaigns & Send All */}
          {tab === "campaigns" && (
            <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                <div>
                  <h2 className="text-sm font-bold text-[#101010]">Broadcast Campaigns (Email + WhatsApp + Photo/Brochure)</h2>
                  <p className="text-[11px] text-[#6B7280]">Send immediately to all CRM leads / students or schedule for later.</p>
                </div>
                <Button size="sm" onClick={() => openComposer("manual")}>
                  <Plus className="h-3.5 w-3.5" /> New Campaign
                </Button>
              </div>
              {manualCampaigns.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No campaigns created yet"
                    description="Upload a poster photo or PDF brochure, type your message, and send to all CRM leads or students in one click."
                    action={
                      <Button size="sm" onClick={() => openComposer("manual")}>
                        <Send className="h-3.5 w-3.5" /> Create Campaign
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                        <th className="px-4 py-2.5">Campaign</th>
                        <th className="px-4 py-2.5">Channel</th>
                        <th className="px-4 py-2.5">Audience</th>
                        <th className="px-4 py-2.5">Assets</th>
                        <th className="px-4 py-2.5">Delivery</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {manualCampaigns.map((c) => (
                        <tr key={c.id} className="hover:bg-[#FAFAFA]">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#101010]">{c.name}</p>
                            {c.subject && <p className="text-[11px] text-[#6B7280]">{c.subject}</p>}
                          </td>
                          <td className="px-4 py-3 uppercase font-mono text-[11px]">{c.channel}</td>
                          <td className="px-4 py-3 text-[#374151]">
                            {c.audience === "crm_status" ? `CRM (${c.audience_filter})` : c.audience.replace(/_/g, " ")}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {c.image_url && (
                                <a
                                  href={c.image_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-[#FAFAFA] px-1.5 py-0.5 text-[10px] font-medium"
                                >
                                  <ImageIcon className="h-3 w-3 text-[#FF5830]" /> Photo
                                </a>
                              )}
                              {c.brochure_url && (
                                <a
                                  href={c.brochure_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-[#FAFAFA] px-1.5 py-0.5 text-[10px] font-medium"
                                >
                                  <FileText className="h-3 w-3 text-sky-600" /> Brochure
                                </a>
                              )}
                              {!c.image_url && !c.brochure_url && <span className="text-[#9CA3AF]">Text only</span>}
                            </div>
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            <span className="font-semibold text-emerald-700">{c.sent_count}</span> / {c.total_recipients}
                            {c.failed_count > 0 && <span className="ml-1 text-rose-600">({c.failed_count} fail)</span>}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={c.status} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Button size="sm" variant="outline" onClick={() => void openLogs(c)}>
                                Logs
                              </Button>
                              <Button size="sm" onClick={() => void handleSendExisting(c)}>
                                <Send className="h-3 w-3" /> Send All
                              </Button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(c)}
                                className="rounded p-1 text-[#6B7280] hover:bg-rose-50 hover:text-rose-600"
                                title="Delete campaign"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Lead Automation */}
          {tab === "automation" && (
            <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                <div>
                  <h2 className="text-sm font-bold text-[#101010]">CRM Lead Auto-Send Rules</h2>
                  <p className="text-[11px] text-[#6B7280]">
                    Automatically send uploaded photos, brochures, and welcome text whenever new CRM leads arrive or turn Interested.
                  </p>
                </div>
                <Button size="sm" onClick={() => openComposer("automation")}>
                  <Zap className="h-3.5 w-3.5" /> Create Automation Rule
                </Button>
              </div>
              {automationRules.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No lead automation rules active"
                    description="Create a rule to automatically email or WhatsApp your uploaded photo & brochure whenever a new lead enters CRM."
                    action={
                      <Button size="sm" onClick={() => openComposer("automation")}>
                        <Zap className="h-3.5 w-3.5" /> Create Auto-Send Rule
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className="divide-y divide-[#E5E7EB]">
                  {automationRules.map((rule) => (
                    <div key={rule.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs hover:bg-[#FAFAFA]">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#101010]">{rule.name}</span>
                          <span className="rounded border border-[#FFD2C6] bg-[#FFF0EC] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#FF5830]">
                            {rule.trigger_type === "auto_lead_created" ? "On New CRM Lead / CSV" : "On Lead Interested"}
                          </span>
                          <span className="rounded border border-[#E5E7EB] bg-[#FAFAFA] px-2 py-0.5 font-mono text-[10px] uppercase">
                            {rule.channel}
                          </span>
                        </div>
                        <p className="mt-1 text-[#4B4D54]">{rule.subject || rule.body.slice(0, 90)}</p>
                        <p className="mt-1 text-[11px] text-[#6B7280]">
                          Triggered {rule.sent_count} times · {rule.image_url ? "Photo attached" : "No photo"} ·{" "}
                          {rule.brochure_url ? "Brochure attached" : "No brochure"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={rule.is_automation_enabled ? "active" : "paused"} />
                        <Button size="sm" variant="outline" onClick={() => void openLogs(rule)}>
                          Logs
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void handleToggleAutomation(rule)}>
                          {rule.is_automation_enabled ? (
                            <>
                              <Pause className="h-3 w-3" /> Pause
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3" /> Activate
                            </>
                          )}
                        </Button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rule)}
                          className="rounded p-1 text-[#6B7280] hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Clickable Provider Settings Mode */}
          {tab === "settings" && (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Email Provider Picker + Dynamic Form */}
              <div className="rounded-lg border border-[#E5E7EB] bg-white lg:col-span-6">
                <div className="border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-[#101010]">
                    <Mail className="h-4 w-4 text-[#FF5830]" /> Email Provider Selection &amp; Config
                  </h2>
                  <p className="text-[11px] text-[#6B7280]">Click any email option below to open and save its configuration.</p>
                </div>

                <div className="p-4 space-y-4">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {EMAIL_PROVIDERS.map((p) => {
                      const selected = selectedEmailProvider === p.id;
                      const isLive = activeEmail === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedEmailProvider(p.id)}
                          className={`rounded-lg border p-3 text-left transition ${
                            selected
                              ? "border-[#FF5830] bg-[#FFF0EC]/60"
                              : "border-[#E5E7EB] bg-white hover:border-[#101010]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#101010]">{p.title}</span>
                            {isLive ? (
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" /> Active
                              </span>
                            ) : (
                              <span className="rounded border border-[#E5E7EB] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B7280]">
                                {p.badge}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#6B7280]">{p.subtitle}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Dynamic Form for Selected Email Provider */}
                  <form onSubmit={handleSaveEmailProvider} className="space-y-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#101010]">
                        Configure: {EMAIL_PROVIDERS.find((x) => x.id === selectedEmailProvider)?.title}
                      </p>
                      {selectedEmailProvider === "smtp" && (
                        <button
                          type="button"
                          onClick={() =>
                            setEmailConfig((p) => ({
                              ...p,
                              host: "smtp.gmail.com",
                              port: "587",
                              encryption: "tls",
                            }))
                          }
                          className="text-[11px] font-semibold text-[#FF5830] hover:underline"
                        >
                          Apply Gmail Preset
                        </button>
                      )}
                      {selectedEmailProvider === "resend" && (
                        <button
                          type="button"
                          onClick={() =>
                            setEmailConfig((p) => ({
                              ...p,
                              from_email: "onboarding@resend.dev",
                            }))
                          }
                          className="text-[11px] font-semibold text-[#FF5830] hover:underline"
                        >
                          Use Resend Sandbox (onboarding@resend.dev)
                        </button>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField label="From Email">
                        <input
                          required
                          type="email"
                          className={inputCls}
                          value={emailConfig.from_email}
                          onChange={(e) => setEmailConfig({ ...emailConfig, from_email: e.target.value })}
                        />
                      </FormField>
                      <FormField label="From Name">
                        <input
                          required
                          className={inputCls}
                          value={emailConfig.from_name}
                          onChange={(e) => setEmailConfig({ ...emailConfig, from_name: e.target.value })}
                        />
                      </FormField>
                    </div>

                    {selectedEmailProvider === "smtp" && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <FormField label="SMTP Host">
                          <input
                            required
                            className={inputCls}
                            value={emailConfig.host}
                            onChange={(e) => setEmailConfig({ ...emailConfig, host: e.target.value })}
                          />
                        </FormField>
                        <FormField label="Port & Encryption">
                          <div className="flex gap-2">
                            <input
                              required
                              className={inputCls}
                              value={emailConfig.port}
                              onChange={(e) => setEmailConfig({ ...emailConfig, port: e.target.value })}
                            />
                            <select
                              className={inputCls}
                              value={emailConfig.encryption}
                              onChange={(e) => setEmailConfig({ ...emailConfig, encryption: e.target.value })}
                            >
                              <option value="tls">TLS</option>
                              <option value="ssl">SSL</option>
                            </select>
                          </div>
                        </FormField>
                        <FormField label="SMTP Username / Gmail">
                          <input
                            className={inputCls}
                            value={emailConfig.username}
                            onChange={(e) => setEmailConfig({ ...emailConfig, username: e.target.value })}
                          />
                        </FormField>
                        <FormField
                          label={
                            overview?.settings?.email?.smtp?.has_password
                              ? "App Password (saved — leave blank to keep)"
                              : "App Password"
                          }
                        >
                          <input
                            type="password"
                            className={inputCls}
                            value={emailConfig.password}
                            onChange={(e) => setEmailConfig({ ...emailConfig, password: e.target.value })}
                            placeholder="16-char app password"
                          />
                        </FormField>
                      </div>
                    )}

                    {(selectedEmailProvider === "resend" || selectedEmailProvider === "brevo" || selectedEmailProvider === "mailgun") && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <FormField
                          label={
                            overview?.settings?.email?.[selectedEmailProvider]?.has_api_key
                              ? "API Key (saved — leave blank to keep)"
                              : "API Key *"
                          }
                        >
                          <input
                            type="password"
                            className={inputCls}
                            value={emailConfig.api_key}
                            onChange={(e) => setEmailConfig({ ...emailConfig, api_key: e.target.value })}
                            placeholder="re_... / xkeysib-..."
                          />
                        </FormField>
                        {selectedEmailProvider === "mailgun" && (
                          <>
                            <FormField label="Mailgun Domain *">
                              <input
                                className={inputCls}
                                value={emailConfig.domain}
                                onChange={(e) => setEmailConfig({ ...emailConfig, domain: e.target.value })}
                                placeholder="mg.netcoder.in"
                              />
                            </FormField>
                            <FormField label="Region">
                              <select
                                className={inputCls}
                                value={emailConfig.region}
                                onChange={(e) => setEmailConfig({ ...emailConfig, region: e.target.value })}
                              >
                                <option value="us">US (api.mailgun.net)</option>
                                <option value="eu">EU (api.eu.mailgun.net)</option>
                              </select>
                            </FormField>
                          </>
                        )}
                      </div>
                    )}

                    {selectedEmailProvider === "resend" && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
                          <div className="space-y-1">
                            <p className="font-semibold text-amber-950">Resend Domain Verification Rules:</p>
                            <p>
                              • <strong>Instant Sandbox Mode:</strong> Set From Email to <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] text-amber-900">onboarding@resend.dev</code> to test immediately with 0 DNS setup (delivers directly to your registered Resend account email).
                            </p>
                            <p>
                              • <strong>Broadcast / Production:</strong> Resend rejects unverified domains (e.g. <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] text-amber-900">.local</code> or unverified custom domains). To broadcast to all students &amp; leads, add &amp; verify your custom domain on{" "}
                              <a
                                href="https://resend.com/domains"
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-[#FF5830] underline hover:text-[#e04820]"
                              >
                                resend.com/domains
                              </a>.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <Button type="submit" size="sm" disabled={savingSettings}>
                        {savingSettings ? "Saving..." : "Save & Activate Email Provider"}
                      </Button>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="email"
                          value={testEmailAddress}
                          onChange={(e) => setTestEmailAddress(e.target.value)}
                          placeholder="test@email.com"
                          className="w-40 rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1 text-xs"
                        />
                        <Button type="button" size="sm" variant="outline" onClick={() => void handleTestEmail()} disabled={testingEmail}>
                          {testingEmail ? "Sending..." : "Test Email"}
                        </Button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>

              {/* WhatsApp Provider Picker + Dynamic Form */}
              <div className="rounded-lg border border-[#E5E7EB] bg-white lg:col-span-6">
                <div className="border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-[#101010]">
                    <MessageCircle className="h-4 w-4 text-emerald-600" /> WhatsApp Mode Selection &amp; Config
                  </h2>
                  <p className="text-[11px] text-[#6B7280]">Choose free 1-click wa.me or connect Meta Cloud API / BSP Webhook.</p>
                </div>

                <div className="p-4 space-y-4">
                  <div className="space-y-2">
                    {WHATSAPP_PROVIDERS.map((p) => {
                      const selected = selectedWaProvider === p.id;
                      const isLive = activeWa === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedWaProvider(p.id)}
                          className={`w-full rounded-lg border p-3 text-left transition ${
                            selected
                              ? "border-emerald-600 bg-emerald-50/40"
                              : "border-[#E5E7EB] bg-white hover:border-[#101010]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#101010]">{p.title}</span>
                            {isLive ? (
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" /> Active
                              </span>
                            ) : (
                              <span className="rounded border border-[#E5E7EB] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B7280]">
                                {p.badge}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#6B7280]">{p.subtitle}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Dynamic Form for Selected WhatsApp Provider */}
                  <form onSubmit={handleSaveWaProvider} className="space-y-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#101010]">
                      Configure: {WHATSAPP_PROVIDERS.find((x) => x.id === selectedWaProvider)?.title}
                    </p>

                    <FormField label="Default Country Code">
                      <input
                        className={inputCls}
                        value={waConfig.country_code}
                        onChange={(e) => setWaConfig({ ...waConfig, country_code: e.target.value })}
                        placeholder="91"
                      />
                    </FormField>

                    {selectedWaProvider === "meta_cloud" && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <FormField label="Meta Phone Number ID *">
                          <input
                            className={inputCls}
                            value={waConfig.phone_number_id}
                            onChange={(e) => setWaConfig({ ...waConfig, phone_number_id: e.target.value })}
                          />
                        </FormField>
                        <FormField label="Graph API Version">
                          <input
                            className={inputCls}
                            value={waConfig.api_version}
                            onChange={(e) => setWaConfig({ ...waConfig, api_version: e.target.value })}
                          />
                        </FormField>
                        <div className="sm:col-span-2">
                          <FormField
                            label={
                              overview?.settings?.whatsapp?.meta_cloud?.has_access_token
                                ? "Permanent Access Token (saved — leave blank to keep)"
                                : "Permanent Access Token *"
                            }
                          >
                            <input
                              type="password"
                              className={inputCls}
                              value={waConfig.access_token}
                              onChange={(e) => setWaConfig({ ...waConfig, access_token: e.target.value })}
                              placeholder="EAAG..."
                            />
                          </FormField>
                        </div>
                      </div>
                    )}

                    {selectedWaProvider === "webhook" && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <FormField label="Webhook / BSP Endpoint URL *">
                            <input
                              className={inputCls}
                              value={waConfig.webhook_url}
                              onChange={(e) => setWaConfig({ ...waConfig, webhook_url: e.target.value })}
                              placeholder="https://backend.aisensy.com/campaign/t1/api/v2"
                            />
                          </FormField>
                        </div>
                        <FormField label="Template / Campaign Name">
                          <input
                            className={inputCls}
                            value={waConfig.template_name}
                            onChange={(e) => setWaConfig({ ...waConfig, template_name: e.target.value })}
                          />
                        </FormField>
                        <FormField label="API Key / Bearer Token">
                          <input
                            type="password"
                            className={inputCls}
                            value={waConfig.token}
                            onChange={(e) => setWaConfig({ ...waConfig, token: e.target.value })}
                          />
                        </FormField>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <Button type="submit" size="sm" disabled={savingSettings}>
                        {savingSettings ? "Saving..." : "Save & Activate WhatsApp"}
                      </Button>
                      <div className="flex items-center gap-1.5">
                        <input
                          value={testPhone}
                          onChange={(e) => setTestPhone(e.target.value)}
                          placeholder="+919876543210"
                          className="w-36 rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1 text-xs"
                        />
                        <Button type="button" size="sm" variant="outline" onClick={() => void handleTestWhatsApp()} disabled={testingWa}>
                          {testingWa ? "Testing..." : "Test WA"}
                        </Button>
                      </div>
                    </div>
                    {testWaLink && (
                      <a
                        href={testWaLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Open Generated Test wa.me Link <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </form>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Campaign / Automation Composer Modal */}
      <Modal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        title={form.trigger_type === "manual" || form.trigger_type === "scheduled" ? "Create Netcoder Campaign" : "Create Lead Automation Rule"}
        subtitle="Upload photo & brochure PDF, personalize text, and send to all leads or automate new CRM entries"
        size="lg"
      >
        <form onSubmit={handleSaveCampaign} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Campaign / Rule Name *">
              <input
                required
                className={inputCls}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="November Full-Stack Batch Promo"
              />
            </FormField>
            <FormField label="Channel">
              <select
                className={inputCls}
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value as "email" | "whatsapp" | "both" })}
              >
                <option value="both">Email + WhatsApp</option>
                <option value="email">Email Only</option>
                <option value="whatsapp">WhatsApp Only</option>
              </select>
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Trigger Mode">
              <select
                className={inputCls}
                value={form.trigger_type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    trigger_type: e.target.value as CampaignRecord["trigger_type"],
                    send_now: e.target.value === "manual",
                  })
                }
              >
                <option value="manual">Manual Send All / Draft</option>
                <option value="scheduled">Scheduled Date &amp; Time</option>
                <option value="auto_lead_created">Auto-Send on New CRM Lead / CSV</option>
                <option value="auto_lead_interested">Auto-Send when Lead Marked Interested</option>
              </select>
            </FormField>

            {form.trigger_type === "scheduled" ? (
              <FormField label="Schedule Date & Time *">
                <input
                  type="datetime-local"
                  required
                  className={inputCls}
                  value={form.scheduled_at}
                  onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
                />
              </FormField>
            ) : (
              <FormField label="Target Audience">
                <select
                  className={inputCls}
                  value={form.audience}
                  onChange={(e) => setForm({ ...form, audience: e.target.value as CampaignRecord["audience"] })}
                  disabled={form.trigger_type === "auto_lead_created" || form.trigger_type === "auto_lead_interested"}
                >
                  <option value="crm_all">All CRM Leads</option>
                  <option value="crm_status">CRM Leads by Status</option>
                  <option value="students_all">All LMS Students</option>
                  <option value="all_contacts">All CRM Leads + LMS Students</option>
                  <option value="custom">Custom Emails / Phones</option>
                </select>
              </FormField>
            )}
          </div>

          {form.audience === "crm_status" && form.trigger_type !== "auto_lead_created" && (
            <FormField label="CRM Lead Status">
              <select
                className={inputCls}
                value={form.audience_filter}
                onChange={(e) => setForm({ ...form, audience_filter: e.target.value })}
              >
                <option value="new">New Leads</option>
                <option value="interested">Interested Leads</option>
                <option value="follow_up">Follow Up Leads</option>
                <option value="called">Called Leads</option>
              </select>
            </FormField>
          )}

          {form.audience === "custom" && (
            <FormField label="Custom Emails / Phone Numbers (comma or newline separated)">
              <textarea
                rows={2}
                className={inputCls}
                value={form.custom_recipients}
                onChange={(e) => setForm({ ...form, custom_recipients: e.target.value })}
                placeholder="lead1@gmail.com, +919876543210"
              />
            </FormField>
          )}

          {form.channel !== "whatsapp" && (
            <FormField label="Email Subject *">
              <input
                required
                className={inputCls}
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Start Your Tech Career at Netcoder — {{course}}"
              />
            </FormField>
          )}

          {/* Photo + Brochure Uploads */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#FAFAFA] p-3">
              <p className="text-xs font-semibold text-[#101010]">Upload Poster / Photo</p>
              <p className="text-[11px] text-[#6B7280]">Embedded inside Email &amp; WhatsApp image messages</p>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-semibold hover:bg-[#F3F4F6]">
                <Upload className="h-3.5 w-3.5 text-[#FF5830]" />
                {uploadingImage ? "Uploading..." : form.image_url ? "Replace Photo" : "Choose Photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadAsset(f, "image");
                  }}
                />
              </label>
              {form.image_url && (
                <div className="mt-2 flex items-center justify-between text-[11px] text-emerald-700">
                  <span className="truncate font-medium">Photo attached</span>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, image_path: "", image_url: "" })}
                    className="text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#FAFAFA] p-3">
              <p className="text-xs font-semibold text-[#101010]">Upload Course Brochure (PDF / Doc / Image)</p>
              <p className="text-[11px] text-[#6B7280]">Attached to Email &amp; linked in WhatsApp</p>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-semibold hover:bg-[#F3F4F6]">
                <FileText className="h-3.5 w-3.5 text-sky-600" />
                {uploadingBrochure ? "Uploading..." : form.brochure_url ? "Replace Brochure" : "Choose Brochure"}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadAsset(f, "brochure");
                  }}
                />
              </label>
              {form.brochure_url && (
                <div className="mt-2 flex items-center justify-between text-[11px] text-emerald-700">
                  <span className="truncate font-medium">Brochure attached</span>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, brochure_path: "", brochure_url: "" })}
                    className="text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>

          <FormField label="Message Text (Tokens: {{name}}, {{course}}, {{email}}, {{phone}}) *">
            <textarea
              rows={5}
              required
              className={inputCls}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
            />
          </FormField>

          {form.trigger_type === "manual" && (
            <label className="flex items-center gap-2 text-xs font-medium text-[#101010]">
              <input
                type="checkbox"
                checked={form.send_now}
                onChange={(e) => setForm({ ...form, send_now: e.target.checked })}
                className="rounded border-[#D1D5DB] text-[#FF5830]"
              />
              Send immediately to all selected contacts upon saving
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setComposerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingCampaign || uploadingImage || uploadingBrochure}>
              {savingCampaign
                ? "Processing..."
                : form.trigger_type === "manual" && form.send_now
                  ? "Save & Send All Now"
                  : form.trigger_type === "auto_lead_created" || form.trigger_type === "auto_lead_interested"
                    ? "Activate Lead Automation"
                    : "Save Campaign"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delivery Logs & WhatsApp 1-Click Links Modal */}
      <Modal
        open={Boolean(logsCampaign)}
        onClose={() => setLogsCampaign(null)}
        title={`Delivery Logs — ${logsCampaign?.name || ""}`}
        subtitle="Inspect sent/failed status or open 1-click WhatsApp links"
        size="lg"
      >
        {logsLoading ? (
          <LoadingSkeleton rows={4} />
        ) : logs.length === 0 ? (
          <p className="text-xs text-[#6B7280]">No delivery attempts recorded yet.</p>
        ) : (
          <div className="max-h-96 overflow-y-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase text-[#6B7280]">
                  <th className="px-3 py-2">Recipient</th>
                  <th className="px-3 py-2">Channel</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2 text-right">Details / Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-3 py-2">
                      <p className="font-semibold text-[#101010]">{log.recipient_name}</p>
                      <p className="text-[11px] text-[#6B7280]">{log.email || log.phone || "—"}</p>
                    </td>
                    <td className="px-3 py-2 font-mono uppercase text-[11px]">{log.channel}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={log.status === "manual_link" ? "scheduled" : log.status} />
                    </td>
                    <td className="px-3 py-2 text-right">
                      {log.wa_link ? (
                        <a
                          href={log.wa_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          Send on WhatsApp <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : log.error_message ? (
                        <span className="text-[11px] text-rose-600">{log.error_message}</span>
                      ) : (
                        <span className="text-[11px] text-[#6B7280]">
                          {log.sent_at ? new Date(log.sent_at).toLocaleString() : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      {/* Custom Delete Confirmation Popup */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="Delete Campaign"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <p>Delete campaign &ldquo;{deleteTarget.name}&rdquo; and its delivery logs permanently?</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await apiFetch(`/admin/campaigns/${deleteTarget.id}`, { method: "DELETE" });
                    notify("success", "Campaign deleted");
                    setDeleteTarget(null);
                    await loadData();
                  } finally {
                    setDeleting(false);
                  }
                }}
              >
                {deleting ? "Deleting..." : "Delete Campaign"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
