"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  ArrowDown,
  AtSign,
  Briefcase,
  Check,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Flame,
  FolderKanban,
  GraduationCap,
  Hash,
  Heart,
  Image as ImageIcon,
  Lock,
  Megaphone,
  Menu,
  MessageSquare,
  MessagesSquare,
  Moon,
  Palette,
  Paperclip,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  ThumbsUp,
  Trash2,
  UploadCloud,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/ToastProvider";
import { Button, FormField, Modal, inputCls } from "@/components/ui/Primitives";
import type {
  NetChatChannelIcon,
  TeamChannelItem,
  TeamChannelMemberItem,
  TeamMessageItem,
  TeamTeammateItem,
} from "@/types/lms";

const LAST_CHANNEL_STORAGE_KEY = "netchat_last_channel_id";
const APPEARANCE_STORAGE_KEY = "netchat_appearance_v1";

export type NetChatThemeMode = "light" | "dark";
export type NetChatWallpaperKey = "clean" | "dots" | "grid" | "doodle" | "gradient";
export type NetChatMessageLayout = "bubbles" | "stream";

export interface NetChatAppearance {
  theme: NetChatThemeMode;
  wallpaper: NetChatWallpaperKey;
  layout: NetChatMessageLayout;
}

const DEFAULT_APPEARANCE: NetChatAppearance = {
  theme: "light",
  wallpaper: "dots",
  layout: "bubbles",
};

const WALLPAPER_OPTIONS: Array<{
  key: NetChatWallpaperKey;
  label: string;
  desc: string;
}> = [
  { key: "clean", label: "Pure Solid", desc: "Clean distraction-free surface" },
  { key: "dots", label: "Minimal Dots", desc: "Subtle architectural dot matrix" },
  { key: "grid", label: "Fine Grid", desc: "Crisp 24px notebook grid" },
  { key: "doodle", label: "Chat Pattern", desc: "Soft geometric chat watermark" },
  { key: "gradient", label: "Soft Aura", desc: "Subtle monochrome & coral glow" },
];

function getWallpaperStyle(wallpaper: NetChatWallpaperKey, isDark: boolean): React.CSSProperties {
  if (wallpaper === "clean") {
    return {
      backgroundColor: isDark ? "#09090B" : "#FFFFFF",
    };
  }
  if (wallpaper === "dots") {
    const dotColor = isDark ? "rgba(255,255,255,0.09)" : "rgba(16,16,16,0.09)";
    return {
      backgroundColor: isDark ? "#09090B" : "#FFFFFF",
      backgroundImage: `radial-gradient(${dotColor} 1px, transparent 1px)`,
      backgroundSize: "18px 18px",
    };
  }
  if (wallpaper === "grid") {
    const lineColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(16,16,16,0.045)";
    return {
      backgroundColor: isDark ? "#09090B" : "#FAFAFA",
      backgroundImage: `linear-gradient(to right, ${lineColor} 1px, transparent 1px), linear-gradient(to bottom, ${lineColor} 1px, transparent 1px)`,
      backgroundSize: "24px 24px",
    };
  }
  if (wallpaper === "doodle") {
    const stroke = isDark ? "%23ffffff" : "%23101010";
    const opacity = isDark ? "0.045" : "0.04";
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'><g fill='none' stroke='${stroke}' stroke-opacity='${opacity}' stroke-width='1.5'><rect x='12' y='14' width='22' height='14' rx='5'/><path d='M18 28l-4 5v-5'/><circle cx='70' cy='22' r='8'/><path d='M56 64h24a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H66l-6 5v-5h-4a4 4 0 0 1-4-4V68a4 4 0 0 1 4-4z'/><path d='M22 64l6 6m0-6l-6 6'/></g></svg>`;
    return {
      backgroundColor: isDark ? "#0B0B0E" : "#FCFCFD",
      backgroundImage: `url("data:image/svg+xml,${svg}")`,
      backgroundSize: "96px 96px",
    };
  }
  // gradient
  return {
    backgroundColor: isDark ? "#09090B" : "#FFFFFF",
    backgroundImage: isDark
      ? "radial-gradient(at 15% 15%, rgba(255,88,48,0.12) 0px, transparent 48%), radial-gradient(at 88% 82%, rgba(255,255,255,0.06) 0px, transparent 50%)"
      : "radial-gradient(at 15% 12%, rgba(255,88,48,0.07) 0px, transparent 48%), radial-gradient(at 85% 88%, rgba(16,16,16,0.04) 0px, transparent 50%)",
  };
}

const CHANNEL_ICON_OPTIONS: Array<{
  key: NetChatChannelIcon;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "hash", label: "General", Icon: Hash },
  { key: "megaphone", label: "Notices", Icon: Megaphone },
  { key: "target", label: "Tasks", Icon: Target },
  { key: "code", label: "Tech", Icon: Code2 },
  { key: "briefcase", label: "Office", Icon: Briefcase },
  { key: "graduation-cap", label: "Faculty", Icon: GraduationCap },
  { key: "users", label: "Team", Icon: Users },
  { key: "shield", label: "Private", Icon: ShieldCheck },
  { key: "sparkles", label: "Events", Icon: Sparkles },
  { key: "folder", label: "Projects", Icon: FolderKanban },
];

const REACTION_OPTIONS: Array<{
  key: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "like", label: "Agree", Icon: ThumbsUp },
  { key: "done", label: "Done", Icon: CheckCircle2 },
  { key: "urgent", label: "Priority", Icon: Flame },
  { key: "heart", label: "Appreciate", Icon: Heart },
  { key: "seen", label: "Seen", Icon: Eye },
];

function renderChannelIcon(iconKey?: string, isPrivate?: boolean, className = "h-3.5 w-3.5") {
  if (isPrivate && (!iconKey || iconKey === "hash")) {
    return <Lock className={className} />;
  }
  const found = CHANNEL_ICON_OPTIONS.find((item) => item.key === iconKey);
  const Icon = found?.Icon || Hash;
  return <Icon className={className} />;
}

function isImageAttachment(url?: string | null, name?: string | null): boolean {
  const target = `${name || ""} ${url || ""}`.toLowerCase();
  return /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(target);
}

function formatDayHeading(dateIso: string): string {
  const d = new Date(dateIso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

function getInitials(name?: string | null): string {
  return (name || "U")
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function getAvatarBg(role?: string, isDark = false): string {
  if (role === "super_admin") return "bg-[#FF5830] text-white";
  if (role === "admin") return isDark ? "bg-white text-[#101010]" : "bg-[#101010] text-white";
  if (role === "instructor") return "bg-indigo-600 text-white";
  return "bg-emerald-600 text-white";
}

function getRoleBadge(role?: string, isDark = false): string {
  if (role === "super_admin") {
    return isDark
      ? "bg-[#FF5830]/20 text-[#FF8A6E] border border-[#FF5830]/40"
      : "bg-[#FFF0EC] text-[#FF5830] border border-[#FFD2C6]";
  }
  if (role === "admin") {
    return isDark ? "bg-white text-[#101010]" : "bg-[#101010] text-white";
  }
  if (role === "instructor") {
    return isDark
      ? "bg-indigo-500/20 text-indigo-300 border border-indigo-400/30"
      : "bg-indigo-50 text-indigo-700 border border-indigo-200";
  }
  return isDark
    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
    : "bg-emerald-50 text-emerald-700 border border-emerald-200";
}

function getRoleLabel(role?: string): string {
  if (role === "super_admin") return "Super Admin";
  if (role === "instructor") return "Faculty";
  if (role === "admin") return "Admin";
  return "Employee";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function RichMessageBody({
  text,
  mentionNames,
  inverted = false,
  isDark = false,
}: {
  text: string;
  mentionNames: string[];
  inverted?: boolean;
  isDark?: boolean;
}) {
  const tokenPattern = useMemo(() => {
    const escapedNames = mentionNames
      .filter((n) => n.trim().length > 0)
      .sort((a, b) => b.length - a.length)
      .map((n) => `@${escapeRegExp(n)}`);
    const parts = ["https?:\\/\\/[^\\s<]+", ...escapedNames];
    return new RegExp(`(${parts.join("|")})`, "gi");
  }, [mentionNames]);

  const segments = text.split(tokenPattern);

  const textCls = inverted
    ? isDark
      ? "text-[#101010]"
      : "text-white"
    : isDark
      ? "text-[#F3F4F6]"
      : "text-[#1F2937]";

  return (
    <p className={`whitespace-pre-wrap break-words text-[13.5px] leading-relaxed ${textCls}`}>
      {segments.map((seg, i) => {
        if (!seg) return null;
        if (/^https?:\/\//i.test(seg)) {
          return (
            <a
              key={i}
              href={seg}
              target="_blank"
              rel="noopener noreferrer"
              className={`font-medium underline underline-offset-2 ${
                inverted
                  ? isDark
                    ? "text-[#E54720]"
                    : "text-[#FF9E85]"
                  : "text-[#FF5830] hover:text-[#E54720]"
              }`}
            >
              {seg}
            </a>
          );
        }
        if (seg.startsWith("@")) {
          return (
            <span
              key={i}
              className={`inline-block rounded px-1.5 py-0.2 font-semibold ${
                inverted
                  ? isDark
                    ? "bg-[#101010]/10 text-[#E54720]"
                    : "bg-white/15 text-[#FFD2C6]"
                  : isDark
                    ? "bg-[#FF5830]/20 text-[#FF8A6E]"
                    : "bg-[#FFF0EC] text-[#FF5830]"
              }`}
            >
              {seg}
            </span>
          );
        }
        return <React.Fragment key={i}>{seg}</React.Fragment>;
      })}
    </p>
  );
}

type RightDrawerMode = "none" | "thread" | "members" | "pinned" | "online" | "appearance";

export function NetChatWorkspace({
  heightClass = "h-[680px]",
  standalone = false,
}: {
  heightClass?: string;
  standalone?: boolean;
}) {
  const { user } = useAuth();
  const { notify } = useToast();

  // Persistent Theme, Wallpaper & Layout Preferences
  const [appearance, setAppearance] = useState<NetChatAppearance>(DEFAULT_APPEARANCE);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<NetChatAppearance>;
        setAppearance({
          theme: parsed.theme === "dark" ? "dark" : "light",
          wallpaper:
            parsed.wallpaper && ["clean", "dots", "grid", "doodle", "gradient"].includes(parsed.wallpaper)
              ? parsed.wallpaper
              : "dots",
          layout: parsed.layout === "stream" ? "stream" : "bubbles",
        });
      }
    } catch {
      // Fallback to default
    }

    const onExternalAppearance = (e: Event) => {
      const detail = (e as CustomEvent<NetChatAppearance>).detail;
      if (detail) {
        setAppearance((prev) => {
          if (
            prev.theme === detail.theme &&
            prev.wallpaper === detail.wallpaper &&
            prev.layout === detail.layout
          ) {
            return prev;
          }
          return detail;
        });
      }
    };
    window.addEventListener("netchat-appearance", onExternalAppearance);
    return () => window.removeEventListener("netchat-appearance", onExternalAppearance);
  }, []);

  const updateAppearance = useCallback((patch: Partial<NetChatAppearance>) => {
    setAppearance((prev) => {
      const next = { ...prev, ...patch };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent("netchat-appearance", { detail: next }));
      }
      return next;
    });
  }, []);

  const isDark = appearance.theme === "dark";

  const [channels, setChannels] = useState<TeamChannelItem[]>([]);
  const [dmChannels, setDmChannels] = useState<TeamChannelItem[]>([]);
  const [teammates, setTeammates] = useState<TeamTeammateItem[]>([]);
  const [totalUnread, setTotalUnread] = useState(0);
  const [activeChannel, setActiveChannel] = useState<TeamChannelItem | null>(null);
  const [bootstrapped, setBootstrapped] = useState(false);

  const [messages, setMessages] = useState<TeamMessageItem[]>([]);
  const [pinned, setPinned] = useState<TeamMessageItem[]>([]);
  const [channelMembers, setChannelMembers] = useState<TeamChannelMemberItem[]>([]);
  const [rightDrawer, setRightDrawer] = useState<RightDrawerMode>("none");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Sidebar filtering & collapsible groups
  const [sidebarFilter, setSidebarFilter] = useState("");
  const [groupsExpanded, setGroupsExpanded] = useState(true);
  const [dmsExpanded, setDmsExpanded] = useState(true);

  // Debounced message search
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Scroll & highlight state
  const streamRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const prevChannelIdRef = useRef<number | null>(null);
  const prevLastMsgIdRef = useRef<number | null>(null);
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);
  const [highlightedMsgId, setHighlightedMsgId] = useState<number | null>(null);

  // Composer state
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  // @Mention autocomplete state
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);

  // Inline message editing state
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const [editingBody, setEditingBody] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Thread Drawer State
  const [threadParent, setThreadParent] = useState<TeamMessageItem | null>(null);
  const [threadReplies, setThreadReplies] = useState<TeamMessageItem[]>([]);
  const [threadBody, setThreadBody] = useState("");
  const [sendingThread, setSendingThread] = useState(false);

  // Image Lightbox State
  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null);

  // Create / Update Group Modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<TeamChannelItem | null>(null);
  const [groupMemberSearch, setGroupMemberSearch] = useState("");
  const [groupForm, setGroupForm] = useState({
    name: "",
    description: "",
    type: "public" as "public" | "private",
    icon: "hash" as NetChatChannelIcon,
    is_archived: false,
    member_ids: [] as number[],
  });
  const [savingGroup, setSavingGroup] = useState(false);

  // Add Member Picker inside Members Drawer
  const [selectedAddMemberId, setSelectedAddMemberId] = useState("");
  const [updatingMember, setUpdatingMember] = useState(false);

  // Custom Confirm Dialog (Delete message or Delete group)
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Convert message to task state
  const [taskModalMsg, setTaskModalMsg] = useState<TeamMessageItem | null>(null);
  const [quickTaskForm, setQuickTaskForm] = useState({
    title: "",
    employee_id: "",
    priority: "medium" as "low" | "medium" | "high" | "urgent",
    due_date: "",
  });
  const [creatingTask, setCreatingTask] = useState(false);

  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 260);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Image preview URL lifecycle
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setFilePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setFilePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 136)}px`;
  }, [body]);

  const persistActiveChannelId = useCallback(
    (ch: TeamChannelItem | null) => {
      if (typeof window === "undefined" || !ch) return;
      window.localStorage.setItem(LAST_CHANNEL_STORAGE_KEY, String(ch.id));
      if (standalone) {
        const url = new URL(window.location.href);
        url.searchParams.set("channel", String(ch.id));
        window.history.replaceState(null, "", url.toString());
      }
    },
    [standalone]
  );

  const selectChannel = useCallback(
    (ch: TeamChannelItem) => {
      setActiveChannel(ch);
      setThreadParent(null);
      if (rightDrawer === "thread" || rightDrawer === "members" || rightDrawer === "pinned") {
        setRightDrawer("none");
      }
      setMobileNavOpen(false);
      setSearchInput("");
      setDebouncedSearch("");
      setChannels((prev) => prev.map((c) => (c.id === ch.id ? { ...c, unread_count: 0 } : c)));
      setDmChannels((prev) => prev.map((c) => (c.id === ch.id ? { ...c, unread_count: 0 } : c)));
      persistActiveChannelId(ch);
    },
    [persistActiveChannelId, rightDrawer]
  );

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await apiFetch<{
        data: {
          channels: TeamChannelItem[];
          dm_channels: TeamChannelItem[];
          teammates: TeamTeammateItem[];
          total_unread?: number;
        };
      }>("/team-chat/bootstrap", { noCache: true });

      const fetchedChannels = res.data.channels || [];
      const fetchedDms = res.data.dm_channels || [];
      setChannels(fetchedChannels);
      setDmChannels(fetchedDms);
      setTeammates(res.data.teammates || []);
      setTotalUnread(res.data.total_unread || 0);
      setBootstrapped(true);

      setActiveChannel((prev) => {
        const allAvailable = [...fetchedChannels, ...fetchedDms];
        if (prev) {
          return allAvailable.find((c) => c.id === prev.id) || fetchedChannels[0] || fetchedDms[0] || null;
        }
        if (typeof window !== "undefined") {
          const urlChannel = new URLSearchParams(window.location.search).get("channel");
          const savedId = Number(urlChannel || window.localStorage.getItem(LAST_CHANNEL_STORAGE_KEY) || 0);
          if (savedId) {
            const found = allAvailable.find((c) => c.id === savedId);
            if (found) return found;
          }
        }
        return fetchedChannels[0] || fetchedDms[0] || null;
      });
    } catch (err) {
      notify("error", "NetChat failed to load", err instanceof ApiError ? err.message : "Could not connect to NetChat.");
    }
  }, [notify]);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  const loadMessages = useCallback(
    async (channelId: number, silent = false) => {
      if (!silent) setLoadingMessages(true);
      try {
        const res = await apiFetch<{
          data: {
            channel: TeamChannelItem;
            messages: TeamMessageItem[];
            pinned: TeamMessageItem[];
            members?: TeamChannelMemberItem[];
          };
        }>(`/team-chat/channels/${channelId}/messages`, {
          params: debouncedSearch ? { q: debouncedSearch } : undefined,
          noCache: true,
        });
        setMessages(res.data.messages || []);
        setPinned(res.data.pinned || []);
        setChannelMembers(res.data.members || []);
        setChannels((prev) => prev.map((c) => (c.id === channelId ? { ...c, unread_count: 0 } : c)));
        setDmChannels((prev) => prev.map((c) => (c.id === channelId ? { ...c, unread_count: 0 } : c)));
      } catch {
        // Ignore transient polling failures
      } finally {
        if (!silent) setLoadingMessages(false);
      }
    },
    [debouncedSearch]
  );

  const refreshThreadSilent = useCallback(async (messageId: number) => {
    try {
      const res = await apiFetch<{ data: { parent: TeamMessageItem; replies: TeamMessageItem[] } }>(
        `/team-chat/messages/${messageId}/thread`,
        { noCache: true }
      );
      setThreadParent(res.data.parent);
      setThreadReplies(res.data.replies || []);
    } catch {
      // Ignore silent refresh failure
    }
  }, []);

  useEffect(() => {
    if (!activeChannel) return;
    void loadMessages(activeChannel.id, false);
  }, [activeChannel?.id, loadMessages]);

  // Live 5s auto-sync polling
  useEffect(() => {
    if (!activeChannel) return;
    const timer = setInterval(() => {
      void loadMessages(activeChannel.id, true);
      void loadBootstrap();
      if (rightDrawer === "thread" && threadParent) {
        void refreshThreadSilent(threadParent.id);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [activeChannel?.id, loadMessages, loadBootstrap, rightDrawer, threadParent?.id, refreshThreadSilent]);

  // Smart scroll on channel change or new messages
  useEffect(() => {
    const currentChannelId = activeChannel?.id ?? null;
    const lastMsgId = messages.length > 0 ? messages[messages.length - 1].id : null;
    const switchedChannel = currentChannelId !== prevChannelIdRef.current;
    const hasNewMessage = lastMsgId !== null && lastMsgId !== prevLastMsgIdRef.current;

    if (switchedChannel) {
      prevChannelIdRef.current = currentChannelId;
      prevLastMsgIdRef.current = lastMsgId;
      isNearBottomRef.current = true;
      setShowJumpToLatest(false);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "auto" }), 40);
      return;
    }

    if (hasNewMessage) {
      prevLastMsgIdRef.current = lastMsgId;
      if (isNearBottomRef.current) {
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 40);
      } else {
        setShowJumpToLatest(true);
      }
    }
  }, [activeChannel?.id, messages]);

  const handleStreamScroll = () => {
    const el = streamRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 120;
    isNearBottomRef.current = nearBottom;
    if (nearBottom) {
      setShowJumpToLatest(false);
    } else if (distanceFromBottom > 320) {
      setShowJumpToLatest(true);
    }
  };

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
    isNearBottomRef.current = true;
    setShowJumpToLatest(false);
  };

  const jumpToMessage = (messageId: number) => {
    const el = streamRef.current?.querySelector(`[data-msg-id="${messageId}"]`) as HTMLElement | null;
    if (!el) {
      notify("info", "Message not in current view", "Clear message search to locate pinned messages.");
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedMsgId(messageId);
    setTimeout(() => {
      setHighlightedMsgId((curr) => (curr === messageId ? null : curr));
    }, 2200);
  };

  const handleOpenDm = async (teammate: TeamTeammateItem) => {
    try {
      const res = await apiFetch<{ data: TeamChannelItem }>("/team-chat/dm", {
        method: "POST",
        body: JSON.stringify({ recipient_id: teammate.id }),
      });
      const opened = { ...res.data, name: teammate.name };
      selectChannel(opened);
      await loadBootstrap();
    } catch (err) {
      notify("error", "Could not open DM", err instanceof ApiError ? err.message : "Failed.");
    }
  };

  const openCreateGroupModal = () => {
    setEditingGroup(null);
    setGroupMemberSearch("");
    setGroupForm({
      name: "",
      description: "",
      type: "public",
      icon: "hash",
      is_archived: false,
      member_ids: user ? [user.id] : [],
    });
    setGroupModalOpen(true);
  };

  const openEditGroupModal = (ch: TeamChannelItem) => {
    setEditingGroup(ch);
    setGroupMemberSearch("");
    setGroupForm({
      name: ch.name,
      description: ch.description || "",
      type: ch.type === "private" ? "private" : "public",
      icon: (ch.icon as NetChatChannelIcon) || "hash",
      is_archived: Boolean(ch.is_archived),
      member_ids: ch.member_ids || (user ? [user.id] : []),
    });
    setGroupModalOpen(true);
  };

  const toggleFormMember = (uid: number) => {
    setGroupForm((prev) => ({
      ...prev,
      member_ids: prev.member_ids.includes(uid)
        ? prev.member_ids.filter((id) => id !== uid)
        : [...prev.member_ids, uid],
    }));
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupForm.name.trim()) return;
    setSavingGroup(true);
    try {
      if (editingGroup) {
        const res = await apiFetch<{ data: TeamChannelItem; message: string }>(
          `/team-chat/channels/${editingGroup.id}`,
          {
            method: "PUT",
            body: JSON.stringify({
              name: groupForm.name.trim(),
              description: groupForm.description.trim(),
              type: groupForm.type,
              icon: groupForm.icon,
              is_archived: groupForm.is_archived,
              member_ids: groupForm.member_ids,
            }),
          }
        );
        notify("success", res.message);
        selectChannel(res.data);
      } else {
        const res = await apiFetch<{ data: TeamChannelItem; message: string }>("/team-chat/channels", {
          method: "POST",
          body: JSON.stringify({
            name: groupForm.name.trim(),
            description: groupForm.description.trim(),
            type: groupForm.type,
            icon: groupForm.icon,
            member_ids: groupForm.member_ids,
          }),
        });
        notify("success", res.message);
        selectChannel(res.data);
      }
      setGroupModalOpen(false);
      await loadBootstrap();
    } catch (err) {
      notify("error", "Group save failed", err instanceof ApiError ? err.message : "Could not save NetChat group.");
    } finally {
      setSavingGroup(false);
    }
  };

  const handleDeleteGroup = (ch: TeamChannelItem) => {
    setConfirmState({
      title: `Delete #${ch.name}?`,
      message: "This removes the group and all messages/attachments inside it permanently.",
      onConfirm: async () => {
        await apiFetch(`/team-chat/channels/${ch.id}`, { method: "DELETE" });
        notify("success", `Group #${ch.name} deleted.`);
        setGroupModalOpen(false);
        setActiveChannel(null);
        await loadBootstrap();
      },
    });
  };

  const handleAddMemberToGroup = async () => {
    if (!activeChannel || !selectedAddMemberId) return;
    setUpdatingMember(true);
    try {
      await apiFetch(`/team-chat/channels/${activeChannel.id}/members`, {
        method: "POST",
        body: JSON.stringify({ user_id: Number(selectedAddMemberId), role: "member" }),
      });
      notify("success", "Member added to group");
      setSelectedAddMemberId("");
      await loadMessages(activeChannel.id, true);
      await loadBootstrap();
    } catch (err) {
      notify("error", "Add member failed", err instanceof ApiError ? err.message : "Could not add member.");
    } finally {
      setUpdatingMember(false);
    }
  };

  const handleRemoveMemberFromGroup = async (memberUserId: number) => {
    if (!activeChannel) return;
    setUpdatingMember(true);
    try {
      await apiFetch(`/team-chat/channels/${activeChannel.id}/members/${memberUserId}`, {
        method: "DELETE",
      });
      notify("success", "Member removed");
      await loadMessages(activeChannel.id, true);
      await loadBootstrap();
    } catch (err) {
      notify("error", "Remove failed", err instanceof ApiError ? err.message : "Cannot remove member.");
    } finally {
      setUpdatingMember(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeChannel || (!body.trim() && !file)) return;
    setSending(true);
    try {
      const fd = new FormData();
      if (body.trim()) fd.append("body", body.trim());
      if (file) fd.append("file", file);

      await apiFetch(`/team-chat/channels/${activeChannel.id}/messages`, {
        method: "POST",
        body: fd,
      });
      setBody("");
      setFile(null);
      setMentionQuery(null);
      isNearBottomRef.current = true;
      await loadMessages(activeChannel.id, true);
      setTimeout(() => scrollToBottom("smooth"), 60);
    } catch (err) {
      notify("error", "Send failed", err instanceof ApiError ? err.message : "Could not post message.");
    } finally {
      setSending(false);
    }
  };

  const handleSaveEditMessage = async (messageId: number) => {
    if (!editingBody.trim()) return;
    setSavingEdit(true);
    try {
      await apiFetch(`/team-chat/messages/${messageId}`, {
        method: "PUT",
        body: JSON.stringify({ body: editingBody.trim() }),
      });
      setEditingMessageId(null);
      setEditingBody("");
      if (activeChannel) await loadMessages(activeChannel.id, true);
    } catch (err) {
      notify("error", "Edit failed", err instanceof ApiError ? err.message : "Could not update message.");
    } finally {
      setSavingEdit(false);
    }
  };

  const openThread = async (msg: TeamMessageItem) => {
    setThreadParent(msg);
    setRightDrawer("thread");
    try {
      const res = await apiFetch<{ data: { parent: TeamMessageItem; replies: TeamMessageItem[] } }>(
        `/team-chat/messages/${msg.id}/thread`,
        { noCache: true }
      );
      setThreadParent(res.data.parent);
      setThreadReplies(res.data.replies || []);
    } catch {
      setThreadReplies([]);
    }
  };

  const handleSendThreadReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChannel || !threadParent || !threadBody.trim()) return;
    setSendingThread(true);
    try {
      await apiFetch(`/team-chat/channels/${activeChannel.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: threadBody.trim(), parent_id: threadParent.id }),
      });
      setThreadBody("");
      await openThread(threadParent);
      await loadMessages(activeChannel.id, true);
    } catch (err) {
      notify("error", "Reply failed", err instanceof ApiError ? err.message : "Could not post reply.");
    } finally {
      setSendingThread(false);
    }
  };

  const handleToggleReaction = async (messageId: number, reactionKey: string) => {
    try {
      await apiFetch(`/team-chat/messages/${messageId}/react`, {
        method: "POST",
        body: JSON.stringify({ emoji: reactionKey }),
      });
      if (activeChannel) await loadMessages(activeChannel.id, true);
    } catch {
      // Ignore
    }
  };

  const handleTogglePin = async (messageId: number) => {
    try {
      const res = await apiFetch<{ message: string }>(`/team-chat/messages/${messageId}/pin`, { method: "POST" });
      notify("success", res.message);
      if (activeChannel) await loadMessages(activeChannel.id, true);
    } catch {
      // Ignore
    }
  };

  const handleDeleteMessage = (messageId: number) => {
    setConfirmState({
      title: "Delete Message?",
      message: "This message and any thread replies under it will be deleted permanently.",
      onConfirm: async () => {
        await apiFetch(`/team-chat/messages/${messageId}`, { method: "DELETE" });
        if (activeChannel) await loadMessages(activeChannel.id, true);
        if (threadParent?.id === messageId) {
          setThreadParent(null);
          setRightDrawer("none");
        }
      },
    });
  };

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify("success", "Message copied");
    } catch {
      notify("error", "Copy failed", "Clipboard access is unavailable.");
    }
  };

  const openCreateTaskFromMessage = (msg: TeamMessageItem) => {
    setTaskModalMsg(msg);
    setQuickTaskForm({
      title: msg.body.slice(0, 120),
      employee_id: String(msg.user_id || user?.id || ""),
      priority: "medium",
      due_date: "",
    });
  };

  const handleCreateTaskFromMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskForm.title.trim()) return;
    setCreatingTask(true);
    try {
      if (isAdmin) {
        await apiFetch("/admin/office/tasks", {
          method: "POST",
          body: JSON.stringify({
            employee_id: Number(quickTaskForm.employee_id || user?.id),
            title: quickTaskForm.title.trim(),
            description: taskModalMsg ? `Created from NetChat (#${activeChannel?.name}): "${taskModalMsg.body}"` : "",
            priority: quickTaskForm.priority,
            due_date: quickTaskForm.due_date || null,
            category: "netchat",
          }),
        });
      } else {
        await apiFetch("/employee/tasks", {
          method: "POST",
          body: JSON.stringify({
            title: quickTaskForm.title.trim(),
            description: taskModalMsg ? `From NetChat (#${activeChannel?.name}): "${taskModalMsg.body}"` : "",
            priority: quickTaskForm.priority,
            due_date: quickTaskForm.due_date || null,
            category: "netchat",
          }),
        });
      }
      notify("success", "Task added to Task Management");
      setTaskModalMsg(null);
    } catch (err) {
      notify("error", "Could not create task", err instanceof ApiError ? err.message : "Failed.");
    } finally {
      setCreatingTask(false);
    }
  };

  // Composer @mention handling
  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return teammates
      .filter((t) => t.id !== user?.id)
      .filter((t) => t.name.toLowerCase().includes(q) || t.email.toLowerCase().includes(q))
      .slice(0, 6);
  }, [mentionQuery, teammates, user?.id]);

  const handleBodyChange = (val: string) => {
    setBody(val);
    const cursorPos = composerRef.current?.selectionStart ?? val.length;
    const beforeCursor = val.slice(0, cursorPos);
    const match = beforeCursor.match(/(?:^|\s)@([^\s@]*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  const insertMention = (teammate: TeamTeammateItem) => {
    const el = composerRef.current;
    const cursorPos = el?.selectionStart ?? body.length;
    const before = body.slice(0, cursorPos);
    const after = body.slice(cursorPos);
    const replacedBefore = before.replace(/@([^\s@]*)$/, `@${teammate.name} `);
    const next = `${replacedBefore}${after}`;
    setBody(next);
    setMentionQuery(null);
    setTimeout(() => {
      el?.focus();
      const pos = replacedBefore.length;
      el?.setSelectionRange(pos, pos);
    }, 10);
  };

  const handleComposerPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const pastedFile = items[i].getAsFile();
        if (pastedFile) {
          e.preventDefault();
          const ext = pastedFile.type.split("/")[1] || "png";
          const named = new File([pastedFile], `screenshot-${Date.now()}.${ext}`, { type: pastedFile.type });
          setFile(named);
          notify("info", "Screenshot attached", "Ready to send in NetChat.");
          return;
        }
      }
    }
  };

  const handleDropFile = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (activeChannel?.is_archived) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      setFile(dropped);
    }
  };

  const dmTeammateFor = (ch: TeamChannelItem | null): TeamTeammateItem | undefined => {
    if (!ch || ch.type !== "dm") return undefined;
    const otherId = ch.dm_user_a === user?.id ? ch.dm_user_b : ch.dm_user_a;
    return teammates.find((t) => t.id === otherId);
  };

  const dmDisplayName = (ch: TeamChannelItem) => {
    if (ch.type !== "dm") return ch.name;
    return dmTeammateFor(ch)?.name || ch.name;
  };

  const nonMemberTeammates = useMemo(() => {
    const memberSet = new Set(channelMembers.map((m) => m.user_id));
    return teammates.filter((t) => !memberSet.has(t.id));
  }, [channelMembers, teammates]);

  const onlineTeammates = useMemo(() => teammates.filter((t) => t.is_online), [teammates]);
  const offlineTeammates = useMemo(() => teammates.filter((t) => !t.is_online), [teammates]);
  const onlineIdSet = useMemo(() => new Set(onlineTeammates.map((t) => t.id)), [onlineTeammates]);

  const filteredChannels = useMemo(() => {
    const q = sidebarFilter.trim().toLowerCase();
    if (!q) return channels;
    return channels.filter(
      (c) => c.name.toLowerCase().includes(q) || (c.description || "").toLowerCase().includes(q)
    );
  }, [channels, sidebarFilter]);

  const filteredTeammates = useMemo(() => {
    const q = sidebarFilter.trim().toLowerCase();
    const others = teammates
      .filter((t) => t.id !== user?.id)
      .sort((a, b) => Number(b.is_online) - Number(a.is_online));
    if (!q) return others;
    return others.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        getRoleLabel(t.role).toLowerCase().includes(q)
    );
  }, [teammates, user?.id, sidebarFilter]);

  const mentionNames = useMemo(() => teammates.map((t) => t.name), [teammates]);

  const filteredModalTeammates = useMemo(() => {
    const q = groupMemberSearch.trim().toLowerCase();
    if (!q) return teammates;
    return teammates.filter(
      (t) => t.name.toLowerCase().includes(q) || getRoleLabel(t.role).toLowerCase().includes(q)
    );
  }, [teammates, groupMemberSearch]);

  const activeDmMate = dmTeammateFor(activeChannel);

  // Adaptive Theme Tokens (Light White vs Black & White Dark)
  const sidebarCls = isDark
    ? "bg-[#0E0F12] text-white border-r border-white/10"
    : "bg-[#FAFAFA] text-[#101010] border-r border-[#E5E7EB]";
  const headerCls = isDark
    ? "border-b border-white/10 bg-[#0E0F12]/95 text-white"
    : "border-b border-[#E5E7EB] bg-white text-[#101010]";
  const composerBarCls = isDark
    ? "border-t border-white/10 bg-[#0E0F12]"
    : "border-t border-[#E5E7EB] bg-[#FAFAFA]";
  const composerBoxCls = isDark
    ? "border-white/15 bg-[#16171C] text-white focus-within:border-white focus-within:ring-2 focus-within:ring-white/15"
    : "border-[#D1D5DB] bg-white text-[#101010] focus-within:border-[#101010] focus-within:ring-2 focus-within:ring-[#101010]/10";
  const drawerAsideCls = isDark
    ? "border-l border-white/10 bg-[#0E0F12] text-white"
    : "border-l border-[#E5E7EB] bg-[#FAFAFA] text-[#101010]";
  const drawerHeaderCls = isDark
    ? "border-b border-white/10 bg-[#14151A]"
    : "border-b border-[#E5E7EB] bg-white";

  const renderChannelSidebar = (isMobile = false) => (
    <div className={`flex h-full flex-col select-none ${sidebarCls}`}>
      {/* Branded Netcoder + NetChat Header */}
      <div className={`flex items-center justify-between border-b px-3.5 py-3 ${isDark ? "border-white/10" : "border-[#E5E7EB] bg-white"}`}>
        <div className="flex min-w-0 items-center gap-2.5">
          {!standalone ? (
            <div className={`rounded-lg px-2 py-1 ${isDark ? "bg-white" : "bg-transparent"}`}>
              <img src="/images/logo.png" alt="Netcoder" className="h-6 w-auto object-contain" />
            </div>
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FF5830] text-white shadow-sm shadow-[#FF5830]/25">
              <MessagesSquare className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className={`text-sm font-extrabold tracking-tight ${isDark ? "text-white" : "text-[#101010]"}`}>
                NetChat
              </p>
              {totalUnread > 0 && (
                <span className="rounded-full bg-[#FF5830] px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {totalUnread}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setRightDrawer("online");
                if (isMobile) setMobileNavOpen(false);
              }}
              className={`flex items-center gap-1.5 text-[11px] font-semibold transition ${
                isDark ? "text-emerald-400 hover:text-emerald-300" : "text-emerald-700 hover:text-emerald-800"
              }`}
              title="View online users"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>{onlineTeammates.length} online</span>
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              openCreateGroupModal();
              if (isMobile) setMobileNavOpen(false);
            }}
            className={`rounded-lg p-1.5 transition ${
              isDark
                ? "bg-white/10 text-white hover:bg-white hover:text-[#101010]"
                : "bg-[#101010] text-white hover:bg-[#FF5830]"
            }`}
            title="Create New NetChat Group"
          >
            <Plus className="h-4 w-4" />
          </button>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className={`rounded-lg p-1.5 ${
                isDark ? "text-neutral-400 hover:bg-white/10 hover:text-white" : "text-[#52545A] hover:bg-[#F3F4F6]"
              }`}
              aria-label="Close NetChat menu"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Jump Filter */}
      <div className={`border-b px-3 py-2.5 ${isDark ? "border-white/10" : "border-[#E5E7EB]"}`}>
        <div className="relative">
          <Search
            className={`pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${
              isDark ? "text-neutral-500" : "text-[#7B7E87]"
            }`}
          />
          <input
            type="text"
            value={sidebarFilter}
            onChange={(e) => setSidebarFilter(e.target.value)}
            placeholder="Jump to group or person..."
            className={`w-full rounded-lg border py-1.5 pl-8 pr-7 text-xs outline-none transition ${
              isDark
                ? "border-white/10 bg-white/5 text-white placeholder:text-neutral-500 focus:border-white/40 focus:bg-white/10"
                : "border-[#E5E7EB] bg-white text-[#101010] placeholder:text-[#9CA3AF] focus:border-[#101010]"
            }`}
          />
          {sidebarFilter && (
            <button
              type="button"
              onClick={() => setSidebarFilter("")}
              className={`absolute right-2 top-1/2 -translate-y-1/2 ${
                isDark ? "text-neutral-400 hover:text-white" : "text-[#7B7E87] hover:text-[#101010]"
              }`}
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
        {/* Groups & Channels */}
        <div>
          <div
            className={`mb-1 flex items-center justify-between px-1.5 text-[10px] font-bold uppercase tracking-wider ${
              isDark ? "text-neutral-400" : "text-[#6B7280]"
            }`}
          >
            <button
              type="button"
              onClick={() => setGroupsExpanded((g) => !g)}
              className={`flex items-center gap-1 ${isDark ? "hover:text-white" : "hover:text-[#101010]"}`}
            >
              {groupsExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
              <span>Groups ({filteredChannels.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                openCreateGroupModal();
                if (isMobile) setMobileNavOpen(false);
              }}
              className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 transition ${
                isDark ? "text-neutral-300 hover:bg-white/10 hover:text-white" : "text-[#52545A] hover:bg-white hover:text-[#101010]"
              }`}
            >
              <Plus className="h-3 w-3" /> New
            </button>
          </div>

          {groupsExpanded && (
            <div className="space-y-0.5">
              {filteredChannels.length === 0 ? (
                <p className="px-2.5 py-2 text-[11px] text-[#7B7E87]">No groups match filter.</p>
              ) : (
                filteredChannels.map((ch) => {
                  const active = activeChannel?.id === ch.id;
                  const unread = ch.unread_count ?? 0;
                  return (
                    <div
                      key={ch.id}
                      className={`group flex items-center justify-between rounded-lg transition ${
                        active
                          ? isDark
                            ? "bg-white text-[#101010] shadow-xs"
                            : "bg-[#101010] text-white shadow-xs"
                          : unread > 0
                            ? isDark
                              ? "bg-white/10 text-white hover:bg-white/15"
                              : "bg-white text-[#101010] shadow-2xs hover:bg-[#F3F4F6]"
                            : isDark
                              ? "text-neutral-300 hover:bg-white/10 hover:text-white"
                              : "text-[#4B4D54] hover:bg-white hover:text-[#101010]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectChannel(ch)}
                        className="flex min-w-0 flex-1 items-center justify-between px-2.5 py-2 text-left text-xs font-medium md:py-1.5"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span className={`shrink-0 ${active ? "text-[#FF5830]" : "opacity-85"}`}>
                            {renderChannelIcon(ch.icon, ch.type === "private", "h-3.5 w-3.5")}
                          </span>
                          <span className={`truncate ${active || unread > 0 ? "font-bold" : ""}`}>{ch.name}</span>
                          {ch.is_archived && <Archive className="h-3 w-3 shrink-0 opacity-65" />}
                        </span>
                        {unread > 0 && !active ? (
                          <span className="ml-1 rounded-full bg-[#FF5830] px-1.5 py-0.2 text-[10px] font-bold text-white">
                            {unread}
                          </span>
                        ) : (
                          ch.messages_count !== undefined &&
                          ch.messages_count > 0 && (
                            <span
                              className={`ml-1 text-[10px] ${
                                active ? (isDark ? "text-neutral-600" : "text-neutral-300") : "text-[#9CA3AF]"
                              }`}
                            >
                              {ch.messages_count}
                            </span>
                          )
                        )}
                      </button>
                      {ch.can_manage && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditGroupModal(ch);
                            if (isMobile) setMobileNavOpen(false);
                          }}
                          className={`mr-1 rounded p-1 md:hidden md:group-hover:inline-flex ${
                            active
                              ? isDark
                                ? "text-[#101010]/70 hover:bg-black/10"
                                : "text-white/80 hover:bg-white/15"
                              : isDark
                                ? "text-neutral-400 hover:text-white"
                                : "text-[#6B7280] hover:text-[#101010]"
                          }`}
                          title="Update group settings"
                        >
                          <Settings2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Direct Messages Section */}
        <div>
          <div
            className={`mb-1 flex items-center justify-between px-1.5 text-[10px] font-bold uppercase tracking-wider ${
              isDark ? "text-neutral-400" : "text-[#6B7280]"
            }`}
          >
            <button
              type="button"
              onClick={() => setDmsExpanded((d) => !d)}
              className={`flex items-center gap-1 ${isDark ? "hover:text-white" : "hover:text-[#101010]"}`}
            >
              {dmsExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
              <span>Direct Messages ({filteredTeammates.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRightDrawer("online");
                if (isMobile) setMobileNavOpen(false);
              }}
              className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                isDark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {onlineTeammates.length} live
            </button>
          </div>

          {dmsExpanded && (
            <div className="space-y-0.5">
              {filteredTeammates.length === 0 ? (
                <p className="px-2.5 py-2 text-[11px] text-[#7B7E87]">No teammates match filter.</p>
              ) : (
                filteredTeammates.map((mate) => {
                  const matchedDm = dmChannels.find(
                    (d) =>
                      (d.dm_user_a === mate.id && d.dm_user_b === user?.id) ||
                      (d.dm_user_b === mate.id && d.dm_user_a === user?.id)
                  );
                  const active = Boolean(matchedDm && activeChannel?.id === matchedDm.id);
                  const dmUnread = matchedDm?.unread_count ?? 0;
                  return (
                    <button
                      key={mate.id}
                      type="button"
                      onClick={() => void handleOpenDm(mate)}
                      className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition ${
                        active
                          ? isDark
                            ? "bg-white font-bold text-[#101010] shadow-xs"
                            : "bg-[#101010] font-bold text-white shadow-xs"
                          : dmUnread > 0
                            ? isDark
                              ? "bg-white/10 text-white hover:bg-white/15"
                              : "bg-white text-[#101010] shadow-2xs hover:bg-[#F3F4F6]"
                            : isDark
                              ? "text-neutral-300 hover:bg-white/10 hover:text-white"
                              : "text-[#4B4D54] hover:bg-white hover:text-[#101010]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                            active
                              ? isDark
                                ? "bg-[#101010] text-white"
                                : "bg-white/15 text-white"
                              : isDark
                                ? "bg-white/10 text-white"
                                : "bg-[#E5E7EB] text-[#101010]"
                          }`}
                        >
                          {getInitials(mate.name)}
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ${
                              active
                                ? isDark
                                  ? "ring-white"
                                  : "ring-[#101010]"
                                : isDark
                                  ? "ring-[#0E0F12]"
                                  : "ring-[#FAFAFA]"
                            } ${mate.is_online ? "bg-emerald-500" : "bg-neutral-400"}`}
                          />
                        </span>
                        <span className={`truncate ${dmUnread > 0 ? "font-bold" : ""}`}>{mate.name}</span>
                      </span>
                      {dmUnread > 0 && !active ? (
                        <span className="ml-1 rounded-full bg-[#FF5830] px-1.5 py-0.2 text-[10px] font-bold text-white">
                          {dmUnread}
                        </span>
                      ) : (
                        <span
                          className={`ml-1 shrink-0 rounded px-1 py-0.2 text-[9px] font-bold uppercase ${
                            active
                              ? isDark
                                ? "bg-black/10 text-[#101010]"
                                : "bg-white/15 text-white"
                              : isDark
                                ? "bg-white/5 text-neutral-400"
                                : "bg-[#EFEFF2] text-[#6B7280]"
                          }`}
                        >
                          {mate.role === "instructor" ? "FAC" : mate.role === "super_admin" ? "SA" : mate.role.slice(0, 3)}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Current User & Quick Theme Strip */}
      {user && (
        <div
          className={`border-t px-3 py-2.5 ${
            isDark ? "border-white/10 bg-black/30" : "border-[#E5E7EB] bg-white"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FF5830] text-[10px] font-bold text-white">
                {getInitials(user.name)}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ${
                    isDark ? "ring-[#0E0F12]" : "ring-white"
                  }`}
                />
              </div>
              <div className="min-w-0">
                <p className={`truncate text-xs font-bold ${isDark ? "text-white" : "text-[#101010]"}`}>{user.name}</p>
                <p className={`truncate text-[10px] ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>
                  Online · {getRoleLabel(user.role)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => updateAppearance({ theme: isDark ? "light" : "dark" })}
              className={`rounded-lg border p-1.5 transition ${
                isDark
                  ? "border-white/15 bg-white/5 text-amber-300 hover:bg-white/15"
                  : "border-[#E5E7EB] bg-[#FAFAFA] text-[#101010] hover:bg-[#F3F4F6]"
              }`}
              title={isDark ? "Switch to Light White Theme" : "Switch to Black & White Dark Theme"}
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!activeChannel?.is_archived) setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDraggingFile(false);
        }
      }}
      onDrop={handleDropFile}
      className={`relative flex overflow-hidden border shadow-sm transition-colors ${
        isDark ? "border-white/10 bg-[#09090B] text-white" : "border-[#E5E7EB] bg-white text-[#101010]"
      } ${standalone ? "rounded-none sm:rounded-2xl" : "rounded-xl"} ${heightClass}`}
    >
      {/* Drag & Drop File Overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#FF5830]/10 backdrop-blur-[2px]">
          <div
            className={`flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#FF5830] px-8 py-6 text-center shadow-xl ${
              isDark ? "bg-[#14151A] text-white" : "bg-white text-[#101010]"
            }`}
          >
            <UploadCloud className="h-9 w-9 text-[#FF5830]" />
            <p className="text-sm font-bold">
              Drop file to share in {activeChannel ? dmDisplayName(activeChannel) : "NetChat"}
            </p>
            <p className={`text-xs ${isDark ? "text-neutral-400" : "text-[#6B7280]"}`}>
              Images, PDFs &amp; documents up to 10 MB
            </p>
          </div>
        </div>
      )}

      {/* Desktop NetChat Navigation Rail */}
      <aside className="hidden w-[272px] shrink-0 flex-col md:flex">{renderChannelSidebar(false)}</aside>

      {/* Mobile NetChat Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">{renderChannelSidebar(true)}</div>
        </div>
      )}

      {/* Main NetChat Message Workspace */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Top Channel Header */}
        <div className={`flex flex-col gap-2 px-3 py-2.5 sm:px-5 md:flex-row md:items-center md:justify-between ${headerCls}`}>
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border md:hidden ${
                isDark
                  ? "border-white/15 bg-white/5 text-white"
                  : "border-[#E5E7EB] bg-[#FAFAFA] text-[#101010]"
              }`}
              title="Open NetChat groups & messages"
              aria-label="Open NetChat menu"
            >
              <Menu className="h-4 w-4" />
              {totalUnread > 0 && (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#FF5830]" />
              )}
            </button>

            {activeChannel?.type === "dm" ? (
              <div
                className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                  isDark ? "bg-white text-[#101010]" : "bg-[#101010] text-white"
                }`}
              >
                {getInitials(dmDisplayName(activeChannel))}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ${
                    isDark ? "ring-[#0E0F12]" : "ring-white"
                  } ${activeDmMate?.is_online ? "bg-emerald-500" : "bg-neutral-400"}`}
                />
              </div>
            ) : (
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isDark ? "bg-[#FF5830]/20 text-[#FF8A6E]" : "bg-[#FFF0EC] text-[#FF5830]"
                }`}
              >
                {renderChannelIcon(activeChannel?.icon, activeChannel?.type === "private", "h-4.5 w-4.5")}
              </span>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-sm font-extrabold sm:text-[15px]">
                  {activeChannel ? dmDisplayName(activeChannel) : "Select a NetChat group"}
                </h2>
                {activeChannel && activeChannel.type === "dm" && activeDmMate && (
                  <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${getRoleBadge(activeDmMate.role, isDark)}`}>
                    {getRoleLabel(activeDmMate.role)}
                  </span>
                )}
                {activeChannel && activeChannel.type !== "dm" && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                      activeChannel.type === "private"
                        ? isDark
                          ? "border border-amber-400/30 bg-amber-500/15 text-amber-300"
                          : "border border-amber-200 bg-amber-50 text-amber-800"
                        : isDark
                          ? "bg-white/10 text-neutral-300"
                          : "bg-[#F3F4F6] text-[#52545A]"
                    }`}
                  >
                    {activeChannel.type === "private" ? <Lock className="h-2.5 w-2.5" /> : <Hash className="h-2.5 w-2.5" />}
                    {activeChannel.type === "private" ? "Private" : "Public"}
                  </span>
                )}
                {activeChannel?.is_archived && (
                  <span className="inline-flex items-center gap-1 rounded bg-neutral-500/20 px-1.5 py-0.5 text-[10px] font-semibold">
                    <Archive className="h-2.5 w-2.5" /> Archived
                  </span>
                )}
              </div>
              <p className={`truncate text-[11px] ${isDark ? "text-neutral-400" : "text-[#6B7280]"}`}>
                {activeChannel?.type === "dm" && activeDmMate
                  ? `${activeDmMate.is_online ? "Online now" : "Offline"} · ${activeDmMate.headline || activeDmMate.email}`
                  : activeChannel?.description || "Netcoder real-time team messaging & task collaboration"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Debounced Search Box */}
            <div className="relative min-w-[130px] flex-1 sm:flex-initial">
              <Search
                className={`pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${
                  isDark ? "text-neutral-500" : "text-[#7B7E87]"
                }`}
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search in chat..."
                className={`w-full rounded-lg border py-1.5 pl-8 pr-7 text-xs outline-none transition sm:w-40 ${
                  isDark
                    ? "border-white/10 bg-white/5 text-white placeholder:text-neutral-500 focus:border-white/40"
                    : "border-[#E5E7EB] bg-[#FAFAFA] text-[#101010] placeholder:text-[#9CA3AF] focus:border-[#101010] focus:bg-white"
                }`}
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 opacity-70 hover:opacity-100"
                  title="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Online Users Directory Trigger */}
            <button
              type="button"
              onClick={() => setRightDrawer((d) => (d === "online" ? "none" : "online"))}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                rightDrawer === "online"
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-500"
                  : isDark
                    ? "border-white/15 bg-white/5 text-emerald-400 hover:bg-white/10"
                    : "border-[#E5E7EB] bg-white text-emerald-700 hover:border-emerald-400 hover:bg-emerald-50"
              }`}
              title="See Online Users & Team Directory"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{onlineTeammates.length} Online</span>
            </button>

            {activeChannel && activeChannel.type !== "dm" && (
              <button
                type="button"
                onClick={() => setRightDrawer((d) => (d === "members" ? "none" : "members"))}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  rightDrawer === "members"
                    ? "border-[#FF5830] bg-[#FFF0EC] text-[#FF5830]"
                    : isDark
                      ? "border-white/15 text-neutral-300 hover:bg-white/10"
                      : "border-[#E5E7EB] text-[#52545A] hover:bg-[#FAFAFA]"
                }`}
                title="View & manage group members"
              >
                <Users className="h-3.5 w-3.5" />
                <span>{channelMembers.length || activeChannel.members_count || 0}</span>
              </button>
            )}

            {activeChannel && activeChannel.type !== "dm" && activeChannel.can_manage && (
              <button
                type="button"
                onClick={() => openEditGroupModal(activeChannel)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  isDark
                    ? "border-white/15 text-neutral-300 hover:border-white/40 hover:text-white"
                    : "border-[#E5E7EB] text-[#52545A] hover:border-[#101010] hover:text-[#101010]"
                }`}
                title="Edit group name, icon & members"
              >
                <Settings2 className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setRightDrawer((d) => (d === "pinned" ? "none" : "pinned"))}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                rightDrawer === "pinned"
                  ? "border-amber-400 bg-amber-500/15 text-amber-500"
                  : isDark
                    ? "border-white/15 text-neutral-300 hover:bg-white/10"
                    : "border-[#E5E7EB] text-[#52545A] hover:bg-[#FAFAFA]"
              }`}
              title="Pinned messages"
            >
              <Pin className="h-3.5 w-3.5" />
              <span>{pinned.length}</span>
            </button>

            {/* Theme & Wallpaper Customizer Trigger */}
            <button
              type="button"
              onClick={() => setRightDrawer((d) => (d === "appearance" ? "none" : "appearance"))}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                rightDrawer === "appearance"
                  ? "border-[#FF5830] bg-[#FFF0EC] text-[#FF5830]"
                  : isDark
                    ? "border-white/15 bg-white/5 text-white hover:bg-white/10"
                    : "border-[#E5E7EB] bg-white text-[#101010] hover:border-[#101010]"
              }`}
              title="Theme (Light White / Black & White) & Chat Wallpaper"
            >
              <Palette className="h-3.5 w-3.5 text-[#FF5830]" />
              <span className="hidden lg:inline">Theme</span>
            </button>

            <button
              type="button"
              onClick={() => activeChannel && void loadMessages(activeChannel.id, false)}
              className={`rounded-lg border p-1.5 transition ${
                isDark
                  ? "border-white/15 text-neutral-300 hover:bg-white/10 hover:text-white"
                  : "border-[#E5E7EB] text-[#52545A] hover:bg-[#FAFAFA] hover:text-[#101010]"
              }`}
              title="Refresh messages"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingMessages ? "animate-spin text-[#FF5830]" : ""}`} />
            </button>
          </div>
        </div>

        {/* Message Stream with Dynamic Wallpaper */}
        <div
          ref={streamRef}
          onScroll={handleStreamScroll}
          style={getWallpaperStyle(appearance.wallpaper, isDark)}
          className="relative flex-1 overflow-y-auto px-3 py-4 transition-colors sm:px-6"
        >
          {!bootstrapped || (loadingMessages && messages.length === 0) ? (
            <div className="space-y-4 py-4">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="flex animate-pulse items-start gap-3">
                  <div className={`h-9 w-9 shrink-0 rounded-xl ${isDark ? "bg-white/10" : "bg-[#E5E7EB]"}`} />
                  <div className="flex-1 space-y-2">
                    <div className={`h-3 w-36 rounded ${isDark ? "bg-white/10" : "bg-[#E5E7EB]"}`} />
                    <div className={`h-10 w-2/3 rounded-2xl ${isDark ? "bg-white/5" : "bg-[#F3F4F6]"}`} />
                  </div>
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <div
                className={`mb-3 flex h-12 w-12 items-center justify-center rounded-2xl ${
                  isDark ? "bg-white/10 text-[#FF5830]" : "bg-[#FFF0EC] text-[#FF5830]"
                }`}
              >
                <MessagesSquare className="h-6 w-6" />
              </div>
              <p className={`text-sm font-bold ${isDark ? "text-white" : "text-[#101010]"}`}>
                {debouncedSearch
                  ? `No messages matching "${debouncedSearch}"`
                  : activeChannel
                    ? `Start the conversation in ${dmDisplayName(activeChannel)}`
                    : "Select a NetChat group"}
              </p>
              <p className={`mt-1 max-w-sm text-xs ${isDark ? "text-neutral-400" : "text-[#6B7280]"}`}>
                {debouncedSearch
                  ? "Try another search keyword or clear the filter."
                  : "Send a message, drag & drop files, paste screenshots, or @mention a teammate."}
              </p>
              {debouncedSearch && (
                <Button size="sm" variant="outline" className="mt-3" onClick={() => setSearchInput("")}>
                  Clear Search
                </Button>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-4xl space-y-1">
              {messages.map((msg, idx) => {
                const reactions = msg.reactions_json || {};
                const canManageMsg = msg.user_id === user?.id || isAdmin;
                const isMine = msg.user_id === user?.id;
                const isBubbleMode = appearance.layout === "bubbles";

                const prevMsg = idx > 0 ? messages[idx - 1] : null;
                const prevDay = prevMsg ? formatDayHeading(prevMsg.created_at) : null;
                const currDay = formatDayHeading(msg.created_at);
                const showDayDivider = idx === 0 || prevDay !== currDay;

                const timeDiffMs = prevMsg
                  ? new Date(msg.created_at).getTime() - new Date(prevMsg.created_at).getTime()
                  : Infinity;
                const isGrouped =
                  !showDayDivider &&
                  !msg.is_pinned &&
                  prevMsg?.user_id === msg.user_id &&
                  timeDiffMs < 5 * 60 * 1000;

                const isHighlighted = highlightedMsgId === msg.id;
                const senderOnline = msg.user_id ? onlineIdSet.has(msg.user_id) : false;
                const timeStr = new Date(msg.created_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                });

                // Render Clean Modern Chat Bubbles OR Classic Stream Rows
                if (isBubbleMode) {
                  const bubbleSurface = isMine
                    ? isDark
                      ? "bg-white text-[#101010] shadow-md shadow-black/20"
                      : "bg-[#101010] text-white shadow-sm"
                    : isDark
                      ? "border border-white/10 bg-[#17181D] text-white shadow-sm"
                      : "border border-[#E5E7EB] bg-white text-[#101010] shadow-2xs";

                  return (
                    <React.Fragment key={msg.id}>
                      {showDayDivider && (
                        <div className="my-4 flex items-center gap-3">
                          <div className={`h-px flex-1 ${isDark ? "bg-white/10" : "bg-[#E5E7EB]"}`} />
                          <span
                            className={`rounded-full border px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              isDark
                                ? "border-white/15 bg-[#14151A] text-neutral-300"
                                : "border-[#E5E7EB] bg-white text-[#6B7280]"
                            }`}
                          >
                            {currDay}
                          </span>
                          <div className={`h-px flex-1 ${isDark ? "bg-white/10" : "bg-[#E5E7EB]"}`} />
                        </div>
                      )}

                      <div
                        data-msg-id={msg.id}
                        className={`group relative flex ${isMine ? "justify-end" : "justify-start"} ${
                          isGrouped ? "pt-0.5" : "pt-3"
                        } ${isHighlighted ? "rounded-2xl ring-2 ring-[#FF5830] ring-offset-2" : ""}`}
                      >
                        <div
                          className={`relative flex max-w-[88%] items-end gap-2.5 sm:max-w-[76%] ${
                            isMine ? "flex-row-reverse" : "flex-row"
                          }`}
                        >
                          {/* Sender Avatar (left side for teammates, omitted when grouped) */}
                          {!isMine && (
                            <div className="w-8 shrink-0">
                              {!isGrouped && (
                                <div
                                  className={`relative flex h-8 w-8 items-center justify-center rounded-xl text-[11px] font-bold shadow-2xs ${getAvatarBg(
                                    msg.user?.role,
                                    isDark
                                  )}`}
                                >
                                  {getInitials(msg.user?.name)}
                                  <span
                                    className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ${
                                      isDark ? "ring-[#09090B]" : "ring-white"
                                    } ${senderOnline ? "bg-emerald-500" : "bg-neutral-400"}`}
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          <div className={`min-w-0 ${isMine ? "items-end" : "items-start"} flex flex-col`}>
                            {/* Sender Name & Role Header */}
                            {!isGrouped && (
                              <div
                                className={`mb-1 flex flex-wrap items-center gap-1.5 px-1 ${
                                  isMine ? "justify-end" : "justify-start"
                                }`}
                              >
                                <span className={`text-[11px] font-bold ${isDark ? "text-neutral-200" : "text-[#101010]"}`}>
                                  {isMine ? "You" : msg.user?.name || "Team Member"}
                                </span>
                                {!isMine && (
                                  <span
                                    className={`rounded px-1.5 py-0.2 text-[9px] font-bold uppercase ${getRoleBadge(
                                      msg.user?.role,
                                      isDark
                                    )}`}
                                  >
                                    {getRoleLabel(msg.user?.role)}
                                  </span>
                                )}
                                {msg.is_pinned && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.2 text-[9px] font-bold text-amber-500">
                                    <Pin className="h-2.5 w-2.5" /> Pinned
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Bubble Container + Hover Quick Actions */}
                            <div className="relative">
                              <div
                                className={`absolute -top-8 z-10 hidden items-center gap-0.5 rounded-xl border px-1.5 py-0.5 shadow-lg group-hover:flex ${
                                  isMine ? "right-0" : "left-0"
                                } ${
                                  isDark
                                    ? "border-white/15 bg-[#1B1C22] text-white"
                                    : "border-[#E5E7EB] bg-white text-[#52545A]"
                                }`}
                              >
                                {REACTION_OPTIONS.map((opt) => {
                                  const Icon = opt.Icon;
                                  return (
                                    <button
                                      key={opt.key}
                                      type="button"
                                      onClick={() => void handleToggleReaction(msg.id, opt.key)}
                                      className="rounded p-1 transition hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                                      title={opt.label}
                                    >
                                      <Icon className="h-3.5 w-3.5" />
                                    </button>
                                  );
                                })}
                                <div className={`mx-0.5 h-3.5 w-px ${isDark ? "bg-white/15" : "bg-[#E5E7EB]"}`} />
                                <button
                                  type="button"
                                  onClick={() => void openThread(msg)}
                                  className="rounded p-1 hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                                  title="Reply in Thread"
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openCreateTaskFromMessage(msg)}
                                  className="rounded p-1 hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                                  title="Convert to Task"
                                >
                                  <CheckSquare className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyMessage(msg.body)}
                                  className="rounded p-1 hover:bg-black/10"
                                  title="Copy message"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleTogglePin(msg.id)}
                                  className="rounded p-1 hover:bg-amber-500/20 hover:text-amber-500"
                                  title={msg.is_pinned ? "Unpin message" : "Pin message"}
                                >
                                  <Pin className="h-3.5 w-3.5" />
                                </button>
                                {canManageMsg && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMessageId(msg.id);
                                      setEditingBody(msg.body);
                                    }}
                                    className="rounded p-1 hover:bg-black/10"
                                    title="Edit message"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {canManageMsg && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMessage(msg.id)}
                                    className="rounded p-1 text-rose-500 hover:bg-rose-500/15"
                                    title="Delete message"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>

                              <div
                                className={`rounded-2xl px-3.5 py-2.5 ${bubbleSurface} ${
                                  isMine ? "rounded-br-sm" : "rounded-bl-sm"
                                } ${msg.is_pinned ? "ring-1 ring-amber-400/70" : ""}`}
                              >
                                {editingMessageId === msg.id ? (
                                  <div className="min-w-[220px] space-y-2">
                                    <textarea
                                      rows={2}
                                      value={editingBody}
                                      onChange={(e) => setEditingBody(e.target.value)}
                                      className="w-full rounded-lg border border-[#FF5830] bg-white px-3 py-2 text-xs text-[#101010] outline-none"
                                    />
                                    <div className="flex items-center gap-2">
                                      <Button
                                        type="button"
                                        size="sm"
                                        disabled={savingEdit}
                                        onClick={() => void handleSaveEditMessage(msg.id)}
                                      >
                                        <Check className="h-3.5 w-3.5" /> {savingEdit ? "Saving..." : "Save"}
                                      </Button>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                          setEditingMessageId(null);
                                          setEditingBody("");
                                        }}
                                      >
                                        Cancel
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <RichMessageBody
                                    text={msg.body}
                                    mentionNames={mentionNames}
                                    inverted={isMine}
                                    isDark={isDark}
                                  />
                                )}

                                {msg.attachment_url && (
                                  <div className="mt-2">
                                    {isImageAttachment(msg.attachment_url, msg.attachment_name) ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLightboxImage({
                                            url: msg.attachment_url!,
                                            name: msg.attachment_name || "Shared Image",
                                          })
                                        }
                                        className="block overflow-hidden rounded-xl border border-black/10 bg-white text-left"
                                      >
                                        <img
                                          src={msg.attachment_url}
                                          alt={msg.attachment_name || "Attachment"}
                                          className="max-h-56 w-auto object-contain bg-[#FAFAFA]"
                                        />
                                        <div className="flex items-center justify-between gap-2 border-t border-[#E5E7EB] px-2.5 py-1 text-[11px] font-semibold text-[#52545A]">
                                          <span className="flex items-center gap-1 truncate">
                                            <ImageIcon className="h-3 w-3 shrink-0 text-[#FF5830]" />
                                            <span className="truncate">{msg.attachment_name || "Image"}</span>
                                          </span>
                                          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                                        </div>
                                      </button>
                                    ) : (
                                      <a
                                        href={msg.attachment_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#101010] hover:border-[#FF5830]"
                                      >
                                        <FileText className="h-4 w-4 text-[#FF5830]" />
                                        <span className="max-w-[200px] truncate">{msg.attachment_name || "Download"}</span>
                                        <Download className="h-3.5 w-3.5 text-[#7B7E87]" />
                                      </a>
                                    )}
                                  </div>
                                )}

                                {/* Bottom Bubble Meta: Time + Edited + Checkmarks */}
                                <div
                                  className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] tabular-nums ${
                                    isMine
                                      ? isDark
                                        ? "text-neutral-500"
                                        : "text-neutral-300"
                                      : isDark
                                        ? "text-neutral-400"
                                        : "text-[#7B7E87]"
                                  }`}
                                >
                                  {msg.is_edited && <span className="italic">edited</span>}
                                  <span>{timeStr}</span>
                                  {isMine && <CheckCheck className="h-3 w-3 text-[#FF5830]" />}
                                </div>
                              </div>
                            </div>

                            {/* Reactions & Thread Reply Footer */}
                            {(Object.keys(reactions).length > 0 || (msg.replies_count ?? 0) > 0) && (
                              <div
                                className={`mt-1.5 flex flex-wrap items-center gap-1.5 ${
                                  isMine ? "justify-end" : "justify-start"
                                }`}
                              >
                                {Object.entries(reactions).map(([key, userIds]) => {
                                  const iReacted = user ? userIds.includes(user.id) : false;
                                  const mapped = REACTION_OPTIONS.find((r) => r.key === key);
                                  const ReactionIcon = mapped?.Icon;
                                  return (
                                    <button
                                      key={key}
                                      type="button"
                                      onClick={() => void handleToggleReaction(msg.id, key)}
                                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                                        iReacted
                                          ? "border-[#FF5830] bg-[#FFF0EC] text-[#FF5830]"
                                          : isDark
                                            ? "border-white/15 bg-[#17181D] text-neutral-300 hover:bg-white/10"
                                            : "border-[#E5E7EB] bg-white text-[#52545A] hover:bg-[#F3F4F6]"
                                      }`}
                                      title={mapped?.label || key}
                                    >
                                      {ReactionIcon ? <ReactionIcon className="h-3 w-3" /> : <span>{key}</span>}
                                      <span>{userIds.length}</span>
                                    </button>
                                  );
                                })}

                                {(msg.replies_count ?? 0) > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => void openThread(msg)}
                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold text-[#FF5830] transition ${
                                      isDark
                                        ? "border-white/15 bg-[#17181D] hover:border-[#FF5830]"
                                        : "border-[#E5E7EB] bg-white hover:border-[#FF5830] hover:bg-[#FFF0EC]"
                                    }`}
                                  >
                                    <MessageSquare className="h-3 w-3" />
                                    <span>
                                      {msg.replies_count} {msg.replies_count === 1 ? "reply" : "replies"}
                                    </span>
                                  </button>
                                )}
                              </div>
                            )}

                            {/* Mobile Quick Actions */}
                            <div className="mt-1 flex flex-wrap items-center gap-1 sm:hidden">
                              <button
                                type="button"
                                onClick={() => void openThread(msg)}
                                className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                                  isDark ? "border-white/15 bg-white/5 text-neutral-300" : "border-[#E5E7EB] bg-white text-[#52545A]"
                                }`}
                              >
                                Reply
                              </button>
                              <button
                                type="button"
                                onClick={() => openCreateTaskFromMessage(msg)}
                                className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                                  isDark ? "border-white/15 bg-white/5 text-neutral-300" : "border-[#E5E7EB] bg-white text-[#52545A]"
                                }`}
                              >
                                Task
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleTogglePin(msg.id)}
                                className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                                  isDark ? "border-white/15 bg-white/5 text-neutral-300" : "border-[#E5E7EB] bg-white text-[#52545A]"
                                }`}
                              >
                                {msg.is_pinned ? "Unpin" : "Pin"}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                }

                // Classic Stream Layout (Slack / Linear style)
                return (
                  <React.Fragment key={msg.id}>
                    {showDayDivider && (
                      <div className="my-4 flex items-center gap-3">
                        <div className={`h-px flex-1 ${isDark ? "bg-white/10" : "bg-[#E5E7EB]"}`} />
                        <span
                          className={`rounded-full border px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            isDark
                              ? "border-white/15 bg-[#14151A] text-neutral-300"
                              : "border-[#E5E7EB] bg-white text-[#6B7280]"
                          }`}
                        >
                          {currDay}
                        </span>
                        <div className={`h-px flex-1 ${isDark ? "bg-white/10" : "bg-[#E5E7EB]"}`} />
                      </div>
                    )}

                    <div
                      data-msg-id={msg.id}
                      className={`group relative rounded-xl px-2.5 transition-colors ${
                        isGrouped ? "py-1" : "mt-2 py-2"
                      } ${
                        isHighlighted
                          ? "ring-2 ring-[#FF5830]"
                          : msg.is_pinned
                            ? isDark
                              ? "border border-amber-400/30 bg-amber-500/10"
                              : "border border-amber-200/80 bg-amber-50/50"
                            : isDark
                              ? "hover:bg-white/5"
                              : "hover:bg-white/80"
                      }`}
                    >
                      <div
                        className={`absolute -top-3.5 right-2 z-10 hidden items-center gap-0.5 rounded-lg border px-1.5 py-0.5 shadow-md group-hover:flex ${
                          isDark ? "border-white/15 bg-[#1B1C22] text-white" : "border-[#E5E7EB] bg-white text-[#52545A]"
                        }`}
                      >
                        {REACTION_OPTIONS.map((opt) => {
                          const Icon = opt.Icon;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => void handleToggleReaction(msg.id, opt.key)}
                              className="rounded p-1 transition hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                              title={opt.label}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </button>
                          );
                        })}
                        <div className={`mx-0.5 h-3.5 w-px ${isDark ? "bg-white/15" : "bg-[#E5E7EB]"}`} />
                        <button
                          type="button"
                          onClick={() => void openThread(msg)}
                          className="rounded p-1 hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                          title="Reply in Thread"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openCreateTaskFromMessage(msg)}
                          className="rounded p-1 hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                          title="Convert to Task"
                        >
                          <CheckSquare className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyMessage(msg.body)}
                          className="rounded p-1 hover:bg-black/10"
                          title="Copy message"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleTogglePin(msg.id)}
                          className="rounded p-1 hover:bg-amber-500/20 hover:text-amber-500"
                          title={msg.is_pinned ? "Unpin message" : "Pin message"}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        {canManageMsg && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMessageId(msg.id);
                              setEditingBody(msg.body);
                            }}
                            className="rounded p-1 hover:bg-black/10"
                            title="Edit message"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canManageMsg && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(msg.id)}
                            className="rounded p-1 text-rose-500 hover:bg-rose-500/15"
                            title="Delete message"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-start gap-3">
                        {isGrouped ? (
                          <div className="flex w-9 shrink-0 items-center justify-center pt-0.5">
                            <span className="hidden text-[10px] font-medium tabular-nums text-[#9CA3AF] group-hover:inline">
                              {timeStr}
                            </span>
                          </div>
                        ) : (
                          <div
                            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${getAvatarBg(
                              msg.user?.role,
                              isDark
                            )}`}
                          >
                            {getInitials(msg.user?.name)}
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ${
                                isDark ? "ring-[#09090B]" : "ring-white"
                              } ${senderOnline ? "bg-emerald-500" : "bg-neutral-400"}`}
                            />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          {!isGrouped && (
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[13px] font-bold">{msg.user?.name || "Team Member"}</span>
                              <span
                                className={`rounded px-1.5 py-0.2 text-[9px] font-bold uppercase ${getRoleBadge(
                                  msg.user?.role,
                                  isDark
                                )}`}
                              >
                                {getRoleLabel(msg.user?.role)}
                              </span>
                              <span className="text-[11px] tabular-nums text-[#7B7E87]">{timeStr}</span>
                              {msg.is_edited && <span className="text-[10px] italic text-[#9CA3AF]">(edited)</span>}
                              {msg.is_pinned && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-amber-500">
                                  <Pin className="h-2.5 w-2.5" /> Pinned
                                </span>
                              )}
                            </div>
                          )}

                          {editingMessageId === msg.id ? (
                            <div className="mt-1.5 space-y-2">
                              <textarea
                                rows={2}
                                value={editingBody}
                                onChange={(e) => setEditingBody(e.target.value)}
                                className="w-full rounded-lg border border-[#FF5830] bg-white px-3 py-2 text-xs text-[#101010] outline-none"
                              />
                              <div className="flex items-center gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={savingEdit}
                                  onClick={() => void handleSaveEditMessage(msg.id)}
                                >
                                  <Check className="h-3.5 w-3.5" /> {savingEdit ? "Saving..." : "Save Edit"}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setEditingMessageId(null);
                                    setEditingBody("");
                                  }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <RichMessageBody text={msg.body} mentionNames={mentionNames} isDark={isDark} />
                          )}

                          {msg.attachment_url && (
                            <div className="mt-2">
                              {isImageAttachment(msg.attachment_url, msg.attachment_name) ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLightboxImage({
                                      url: msg.attachment_url!,
                                      name: msg.attachment_name || "Shared Image",
                                    })
                                  }
                                  className="inline-block overflow-hidden rounded-xl border border-[#E5E7EB] bg-white text-left"
                                >
                                  <img
                                    src={msg.attachment_url}
                                    alt={msg.attachment_name || "Attachment"}
                                    className="max-h-56 w-auto object-contain bg-[#FAFAFA]"
                                  />
                                </button>
                              ) : (
                                <a
                                  href={msg.attachment_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#101010]"
                                >
                                  <FileText className="h-4 w-4 text-[#FF5830]" />
                                  <span>{msg.attachment_name || "Download File"}</span>
                                </a>
                              )}
                            </div>
                          )}

                          {(Object.keys(reactions).length > 0 || (msg.replies_count ?? 0) > 0) && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {Object.entries(reactions).map(([key, userIds]) => {
                                const iReacted = user ? userIds.includes(user.id) : false;
                                const mapped = REACTION_OPTIONS.find((r) => r.key === key);
                                const ReactionIcon = mapped?.Icon;
                                return (
                                  <button
                                    key={key}
                                    type="button"
                                    onClick={() => void handleToggleReaction(msg.id, key)}
                                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                                      iReacted
                                        ? "border-[#FF5830] bg-[#FFF0EC] text-[#FF5830]"
                                        : isDark
                                          ? "border-white/15 bg-[#17181D] text-neutral-300"
                                          : "border-[#E5E7EB] bg-white text-[#52545A]"
                                    }`}
                                  >
                                    {ReactionIcon ? <ReactionIcon className="h-3 w-3" /> : <span>{key}</span>}
                                    <span>{userIds.length}</span>
                                  </button>
                                );
                              })}
                              {(msg.replies_count ?? 0) > 0 && (
                                <button
                                  type="button"
                                  onClick={() => void openThread(msg)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#FF5830]"
                                >
                                  <MessageSquare className="h-3 w-3" />
                                  <span>
                                    {msg.replies_count} {msg.replies_count === 1 ? "reply" : "replies"}
                                  </span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Floating Jump to Latest Pill */}
          {showJumpToLatest && messages.length > 0 && (
            <div className="sticky bottom-3 z-20 flex justify-center">
              <button
                type="button"
                onClick={() => scrollToBottom("smooth")}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold shadow-lg transition ${
                  isDark
                    ? "border-white/20 bg-white text-[#101010] hover:bg-[#FF5830] hover:text-white"
                    : "border-[#101010] bg-[#101010] text-white hover:border-[#FF5830] hover:bg-[#FF5830]"
                }`}
              >
                <ArrowDown className="h-3.5 w-3.5" /> Jump to latest
              </button>
            </div>
          )}
        </div>

        {/* Message Composer */}
        <form onSubmit={handleSendMessage} className={`relative p-3 sm:px-5 ${composerBarCls}`}>
          {/* @Mention Autocomplete Popup */}
          {mentionQuery !== null && mentionCandidates.length > 0 && (
            <div
              className={`absolute bottom-full left-3 right-3 z-30 mb-2 max-w-sm overflow-hidden rounded-xl border shadow-xl sm:left-5 ${
                isDark ? "border-white/15 bg-[#16171C] text-white" : "border-[#E5E7EB] bg-white text-[#101010]"
              }`}
            >
              <div
                className={`border-b px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${
                  isDark ? "border-white/10 bg-black/20 text-neutral-400" : "border-[#F0F1F3] bg-[#FAFAFA] text-[#6B7280]"
                }`}
              >
                Mention Teammate
              </div>
              <div className="max-h-52 overflow-y-auto py-1">
                {mentionCandidates.map((mate, idx) => (
                  <button
                    key={mate.id}
                    type="button"
                    onClick={() => insertMention(mate)}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition ${
                      idx === mentionIndex
                        ? "bg-[#FFF0EC] text-[#FF5830]"
                        : isDark
                          ? "hover:bg-white/10"
                          : "hover:bg-[#F7F7F8]"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${getAvatarBg(
                          mate.role,
                          isDark
                        )}`}
                      >
                        {getInitials(mate.name)}
                      </span>
                      <span className="truncate font-semibold">{mate.name}</span>
                    </span>
                    <span className="text-[10px] font-semibold text-[#7B7E87]">{getRoleLabel(mate.role)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Attached File / Image Preview Bar */}
          {file && (
            <div className="mb-2.5 flex items-center justify-between gap-3 rounded-xl border border-[#FFD2C6] bg-[#FFF0EC] p-2.5 text-xs">
              <div className="flex min-w-0 items-center gap-2.5">
                {filePreviewUrl ? (
                  <img
                    src={filePreviewUrl}
                    alt={file.name}
                    className="h-10 w-10 shrink-0 rounded-lg border border-white object-cover shadow-2xs"
                  />
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#FF5830]">
                    <FileText className="h-4 w-4" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#101010]">{file.name}</p>
                  <p className="text-[10px] text-[#52545A]">{formatBytes(file.size)} · Ready to send</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFile(null)}
                className="rounded-lg bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-rose-600 transition hover:bg-white"
              >
                Remove
              </button>
            </div>
          )}

          {/* Unified Composer Card */}
          <div className={`rounded-xl border p-2 shadow-2xs transition ${composerBoxCls}`}>
            <textarea
              ref={composerRef}
              rows={1}
              disabled={Boolean(activeChannel?.is_archived)}
              value={body}
              onChange={(e) => handleBodyChange(e.target.value)}
              onPaste={handleComposerPaste}
              onKeyDown={(e) => {
                if (mentionQuery !== null && mentionCandidates.length > 0) {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setMentionIndex((i) => (i + 1) % mentionCandidates.length);
                    return;
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setMentionIndex((i) => (i - 1 + mentionCandidates.length) % mentionCandidates.length);
                    return;
                  }
                  if (e.key === "Enter" || e.key === "Tab") {
                    e.preventDefault();
                    insertMention(mentionCandidates[mentionIndex] || mentionCandidates[0]);
                    return;
                  }
                  if (e.key === "Escape") {
                    setMentionQuery(null);
                    return;
                  }
                }
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSendMessage();
                }
              }}
              placeholder={
                activeChannel?.is_archived
                  ? "This group is archived (read-only)"
                  : activeChannel
                    ? `Message ${activeChannel.type === "dm" ? dmDisplayName(activeChannel) : `#${activeChannel.name}`}...`
                    : "Select a NetChat group..."
              }
              className={`max-h-36 min-h-[38px] w-full resize-none bg-transparent px-1.5 py-1 text-[13.5px] outline-none disabled:cursor-not-allowed ${
                isDark ? "text-white placeholder:text-neutral-500" : "text-[#101010] placeholder:text-[#9CA3AF]"
              }`}
            />

            <div
              className={`mt-1.5 flex items-center justify-between border-t pt-1.5 ${
                isDark ? "border-white/10" : "border-[#F1F2F4]"
              }`}
            >
              <div className="flex items-center gap-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                <button
                  type="button"
                  disabled={Boolean(activeChannel?.is_archived)}
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                    isDark
                      ? "text-neutral-300 hover:bg-white/10 hover:text-white"
                      : "text-[#52545A] hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                  }`}
                  title="Attach file or image"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Attach</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(activeChannel?.is_archived)}
                  onClick={() => {
                    const next = body && !body.endsWith(" ") ? `${body} @` : `${body}@`;
                    setBody(next);
                    setMentionQuery("");
                    setMentionIndex(0);
                    setTimeout(() => composerRef.current?.focus(), 10);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                    isDark
                      ? "text-neutral-300 hover:bg-white/10 hover:text-white"
                      : "text-[#52545A] hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                  }`}
                  title="Mention a teammate"
                >
                  <AtSign className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Mention</span>
                </button>
                <span className={`hidden pl-2 text-[10px] lg:inline ${isDark ? "text-neutral-500" : "text-[#9CA3AF]"}`}>
                  Enter to send · Shift+Enter for new line · Paste or drop files
                </span>
              </div>

              <button
                type="submit"
                disabled={sending || Boolean(activeChannel?.is_archived) || (!body.trim() && !file)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  isDark
                    ? "bg-white text-[#101010] hover:bg-[#FF5830] hover:text-white"
                    : "bg-[#101010] text-white hover:bg-[#FF5830]"
                }`}
              >
                <Send className="h-3.5 w-3.5" /> {sending ? "Sending..." : "Send"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Right Drawer: Online Users & Team Directory */}
      {rightDrawer === "online" && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 md:static md:inset-auto md:z-auto md:bg-transparent">
          <div className="fixed inset-0 md:hidden" onClick={() => setRightDrawer("none")} />
          <aside className={`relative z-10 flex h-full w-full max-w-xs shrink-0 flex-col md:w-80 lg:w-[340px] ${drawerAsideCls}`}>
            <div className={`flex items-center justify-between px-4 py-3 ${drawerHeaderCls}`}>
              <div>
                <p className="flex items-center gap-1.5 text-xs font-extrabold">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Team Presence ({onlineTeammates.length} Online)
                </p>
                <p className="text-[10px] text-[#7B7E87]">Click any teammate to start a direct chat</p>
              </div>
              <button
                type="button"
                onClick={() => setRightDrawer("none")}
                className="rounded-lg p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-3">
              <div>
                <p className="mb-2 px-1 text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                  Online Now ({onlineTeammates.length})
                </p>
                {onlineTeammates.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#D1D5DB] p-3 text-center text-xs text-[#7B7E87]">
                    No teammates active in the last 10 minutes.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {onlineTeammates.map((mate) => (
                      <div
                        key={mate.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                          isDark ? "border-white/10 bg-[#16171C]" : "border-[#E5E7EB] bg-white"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold ${getAvatarBg(mate.role, isDark)}`}>
                            {getInitials(mate.name)}
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ${
                                isDark ? "ring-[#16171C]" : "ring-white"
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold">
                              {mate.name} {mate.id === user?.id ? "(You)" : ""}
                            </p>
                            <p className="truncate text-[10px] text-[#7B7E87]">
                              {getRoleLabel(mate.role)} · {mate.headline || mate.email}
                            </p>
                          </div>
                        </div>
                        {mate.id !== user?.id && (
                          <button
                            type="button"
                            onClick={() => void handleOpenDm(mate)}
                            className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                              isDark
                                ? "bg-white text-[#101010] hover:bg-[#FF5830] hover:text-white"
                                : "bg-[#101010] text-white hover:bg-[#FF5830]"
                            }`}
                          >
                            Chat
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {offlineTeammates.length > 0 && (
                <div>
                  <p className="mb-2 px-1 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">
                    Offline ({offlineTeammates.length})
                  </p>
                  <div className="space-y-1.5">
                    {offlineTeammates.map((mate) => (
                      <div
                        key={mate.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs opacity-80 ${
                          isDark ? "border-white/10 bg-[#141519]" : "border-[#E5E7EB] bg-white"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${getAvatarBg(mate.role, isDark)}`}>
                            {getInitials(mate.name)}
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-neutral-400 ring-2 ${
                                isDark ? "ring-[#141519]" : "ring-white"
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{mate.name}</p>
                            <p className="truncate text-[10px] text-[#7B7E87]">{getRoleLabel(mate.role)}</p>
                          </div>
                        </div>
                        {mate.id !== user?.id && (
                          <button
                            type="button"
                            onClick={() => void handleOpenDm(mate)}
                            className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                              isDark ? "border-white/15 hover:bg-white/10" : "border-[#E5E7EB] hover:bg-[#F3F4F6]"
                            }`}
                          >
                            Message
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Right Drawer: Theme & Wallpaper Settings */}
      {rightDrawer === "appearance" && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 md:static md:inset-auto md:z-auto md:bg-transparent">
          <div className="fixed inset-0 md:hidden" onClick={() => setRightDrawer("none")} />
          <aside className={`relative z-10 flex h-full w-full max-w-xs shrink-0 flex-col md:w-80 lg:w-[340px] ${drawerAsideCls}`}>
            <div className={`flex items-center justify-between px-4 py-3 ${drawerHeaderCls}`}>
              <div>
                <p className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Palette className="h-3.5 w-3.5 text-[#FF5830]" /> Theme &amp; Wallpaper
                </p>
                <p className="text-[10px] text-[#7B7E87]">Customize NetChat appearance</p>
              </div>
              <button
                type="button"
                onClick={() => setRightDrawer("none")}
                className="rounded-lg p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-4 text-xs">
              {/* Theme Mode: Light White vs Black & White Dark */}
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">Color Theme</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => updateAppearance({ theme: "light" })}
                    className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition ${
                      !isDark
                        ? "border-[#101010] bg-white text-[#101010] ring-2 ring-[#101010]/15"
                        : "border-white/15 bg-white/5 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#101010]">
                        <Sun className="h-4 w-4" />
                      </span>
                      {!isDark && <Check className="h-4 w-4 text-[#FF5830]" />}
                    </div>
                    <div>
                      <p className="font-bold">Light White</p>
                      <p className="text-[10px] opacity-70">Crisp pure white UI</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateAppearance({ theme: "dark" })}
                    className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition ${
                      isDark
                        ? "border-white bg-[#17181D] text-white ring-2 ring-white/20"
                        : "border-[#E5E7EB] bg-white text-[#101010] hover:border-[#101010]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#101010] text-white">
                        <Moon className="h-4 w-4" />
                      </span>
                      {isDark && <Check className="h-4 w-4 text-[#FF5830]" />}
                    </div>
                    <div>
                      <p className="font-bold">Black &amp; White</p>
                      <p className="text-[10px] opacity-70">Sleek dark monochrome</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Message Style */}
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">Message Style</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateAppearance({ layout: "bubbles" })}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      appearance.layout === "bubbles"
                        ? isDark
                          ? "border-white bg-white text-[#101010]"
                          : "border-[#101010] bg-[#101010] text-white"
                        : isDark
                          ? "border-white/15 bg-white/5 text-neutral-300"
                          : "border-[#E5E7EB] bg-white text-[#52545A]"
                    }`}
                  >
                    <p className="font-bold">Chat Bubbles</p>
                    <p className="text-[10px] opacity-75">Modern left/right bubbles</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateAppearance({ layout: "stream" })}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      appearance.layout === "stream"
                        ? isDark
                          ? "border-white bg-white text-[#101010]"
                          : "border-[#101010] bg-[#101010] text-white"
                        : isDark
                          ? "border-white/15 bg-white/5 text-neutral-300"
                          : "border-[#E5E7EB] bg-white text-[#52545A]"
                    }`}
                  >
                    <p className="font-bold">Classic Stream</p>
                    <p className="text-[10px] opacity-75">Compact team feed rows</p>
                  </button>
                </div>
              </div>

              {/* Wallpaper Presets */}
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">
                  Chat Wallpaper Background
                </p>
                <div className="space-y-2">
                  {WALLPAPER_OPTIONS.map((wp) => {
                    const selected = appearance.wallpaper === wp.key;
                    return (
                      <button
                        key={wp.key}
                        type="button"
                        onClick={() => updateAppearance({ wallpaper: wp.key })}
                        className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                          selected
                            ? "border-[#FF5830] ring-1 ring-[#FF5830]"
                            : isDark
                              ? "border-white/10 bg-[#16171C] hover:border-white/30"
                              : "border-[#E5E7EB] bg-white hover:border-[#101010]"
                        }`}
                      >
                        <div
                          style={getWallpaperStyle(wp.key, isDark)}
                          className={`h-10 w-12 shrink-0 rounded-lg border ${
                            isDark ? "border-white/15" : "border-[#E5E7EB]"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold">{wp.label}</p>
                          <p className="truncate text-[10px] text-[#7B7E87]">{wp.desc}</p>
                        </div>
                        {selected && <Check className="h-4 w-4 shrink-0 text-[#FF5830]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Right-Side Context Drawer: Thread */}
      {rightDrawer === "thread" && threadParent && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 md:static md:inset-auto md:z-auto md:bg-transparent">
          <div className="fixed inset-0 md:hidden" onClick={() => setRightDrawer("none")} />
          <aside className={`relative z-10 flex h-full w-full max-w-xs shrink-0 flex-col md:w-80 lg:w-[340px] ${drawerAsideCls}`}>
            <div className={`flex items-center justify-between px-4 py-3 ${drawerHeaderCls}`}>
              <div>
                <p className="text-xs font-extrabold">Thread</p>
                <p className="text-[10px] text-[#7B7E87]">
                  {activeChannel?.type === "dm" ? dmDisplayName(activeChannel) : `#${activeChannel?.name}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRightDrawer("none");
                  setThreadParent(null);
                }}
                className="rounded-lg p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-3">
              <div
                className={`rounded-xl border p-3 text-xs ${
                  isDark ? "border-white/10 bg-[#16171C]" : "border-[#E5E7EB] bg-white shadow-2xs"
                }`}
              >
                <div className="mb-1 flex items-center gap-2">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold ${getAvatarBg(
                      threadParent.user?.role,
                      isDark
                    )}`}
                  >
                    {getInitials(threadParent.user?.name)}
                  </span>
                  <span className="font-bold">{threadParent.user?.name}</span>
                  <span className="text-[10px] text-[#7B7E87]">
                    {new Date(threadParent.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <RichMessageBody text={threadParent.body} mentionNames={mentionNames} isDark={isDark} />
              </div>

              <div className="flex items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">
                <span>
                  {threadReplies.length} {threadReplies.length === 1 ? "Reply" : "Replies"}
                </span>
                <div className={`h-px flex-1 ${isDark ? "bg-white/10" : "bg-[#E5E7EB]"}`} />
              </div>

              {threadReplies.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#7B7E87]">No replies yet. Start the thread below.</p>
              ) : (
                threadReplies.map((rep) => (
                  <div
                    key={rep.id}
                    className={`rounded-xl border p-2.5 text-xs ${
                      isDark ? "border-white/10 bg-[#141519]" : "border-[#E5E7EB] bg-white"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-bold">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded text-[9px] font-bold ${getAvatarBg(
                            rep.user?.role,
                            isDark
                          )}`}
                        >
                          {getInitials(rep.user?.name)}
                        </span>
                        {rep.user?.name}
                      </span>
                      <span className="text-[10px] tabular-nums text-[#7B7E87]">
                        {new Date(rep.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <RichMessageBody text={rep.body} mentionNames={mentionNames} isDark={isDark} />
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendThreadReply} className={`border-t p-3 ${isDark ? "border-white/10 bg-[#14151A]" : "border-[#E5E7EB] bg-white"}`}>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={threadBody}
                  onChange={(e) => setThreadBody(e.target.value)}
                  placeholder="Reply in thread..."
                  className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:border-[#FF5830] ${
                    isDark ? "border-white/15 bg-[#0E0F12] text-white" : "border-[#D1D5DB] bg-white text-[#101010]"
                  }`}
                />
                <Button type="submit" size="sm" disabled={sendingThread || !threadBody.trim()}>
                  {sendingThread ? "..." : "Reply"}
                </Button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* Right-Side Context Drawer: Pinned Messages */}
      {rightDrawer === "pinned" && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 md:static md:inset-auto md:z-auto md:bg-transparent">
          <div className="fixed inset-0 md:hidden" onClick={() => setRightDrawer("none")} />
          <aside className={`relative z-10 flex h-full w-full max-w-xs shrink-0 flex-col md:w-80 lg:w-[340px] ${drawerAsideCls}`}>
            <div className={`flex items-center justify-between px-4 py-3 ${drawerHeaderCls}`}>
              <div>
                <p className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Pin className="h-3.5 w-3.5 text-amber-500" /> Pinned Messages ({pinned.length})
                </p>
                <p className="text-[10px] text-[#7B7E87]">Important notices &amp; decisions</p>
              </div>
              <button
                type="button"
                onClick={() => setRightDrawer("none")}
                className="rounded-lg p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
              {pinned.length === 0 ? (
                <div
                  className={`rounded-xl border border-dashed p-5 text-center text-xs text-[#7B7E87] ${
                    isDark ? "border-white/15 bg-[#141519]" : "border-[#D1D5DB] bg-white"
                  }`}
                >
                  No pinned messages yet. Hover any message and click the Pin icon to highlight it here.
                </div>
              ) : (
                pinned.map((pm) => (
                  <div
                    key={pm.id}
                    className={`rounded-xl border p-3 text-xs ${
                      isDark ? "border-amber-400/30 bg-[#16171C]" : "border-amber-200 bg-white shadow-2xs"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{pm.user?.name}</span>
                      <span className="text-[10px] text-[#7B7E87]">
                        {new Date(pm.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className={`mt-1 line-clamp-4 whitespace-pre-wrap ${isDark ? "text-neutral-300" : "text-[#374151]"}`}>
                      {pm.body}
                    </p>
                    <div
                      className={`mt-2.5 flex items-center justify-between border-t pt-2 ${
                        isDark ? "border-white/10" : "border-[#F1F2F4]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => jumpToMessage(pm.id)}
                        className="text-[11px] font-bold text-[#FF5830] hover:underline"
                      >
                        Jump to message →
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTogglePin(pm.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7B7E87] hover:text-rose-500"
                      >
                        <PinOff className="h-3 w-3" /> Unpin
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Right-Side Context Drawer: Group Members */}
      {rightDrawer === "members" && activeChannel && activeChannel.type !== "dm" && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 md:static md:inset-auto md:z-auto md:bg-transparent">
          <div className="fixed inset-0 md:hidden" onClick={() => setRightDrawer("none")} />
          <aside className={`relative z-10 flex h-full w-full max-w-xs shrink-0 flex-col md:w-80 lg:w-[340px] ${drawerAsideCls}`}>
            <div className={`flex items-center justify-between px-4 py-3 ${drawerHeaderCls}`}>
              <div>
                <p className="text-xs font-extrabold">Group Members</p>
                <p className="text-[10px] text-[#7B7E87]">
                  #{activeChannel.name} · {channelMembers.length} tracked
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRightDrawer("none")}
                className="rounded-lg p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeChannel.can_manage && (
              <div className={`border-b p-3 ${isDark ? "border-white/10 bg-[#14151A]" : "border-[#E5E7EB] bg-white"}`}>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">Add Teammate</p>
                <div className="flex gap-1.5">
                  <select
                    value={selectedAddMemberId}
                    onChange={(e) => setSelectedAddMemberId(e.target.value)}
                    className={`flex-1 rounded-lg border px-2 py-1.5 text-xs outline-none focus:border-[#FF5830] ${
                      isDark ? "border-white/15 bg-[#0E0F12] text-white" : "border-[#D1D5DB] bg-white text-[#101010]"
                    }`}
                  >
                    <option value="">Select staff / faculty...</option>
                    {nonMemberTeammates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({getRoleLabel(t.role)})
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!selectedAddMemberId || updatingMember}
                    onClick={() => void handleAddMemberToGroup()}
                  >
                    <UserPlus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
              </div>
            )}

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {channelMembers.length === 0 ? (
                <p
                  className={`rounded-lg border border-dashed p-3 text-center text-xs text-[#7B7E87] ${
                    isDark ? "border-white/15 bg-[#141519]" : "border-[#D1D5DB] bg-white"
                  }`}
                >
                  {activeChannel.type === "public"
                    ? "Public group visible to all active Staff, Faculty & Admins."
                    : "Add teammates above to grant access to this Private group."}
                </p>
              ) : (
                channelMembers.map((m) => {
                  const teammateInfo = teammates.find((t) => t.id === m.user_id);
                  const isOnline = Boolean(teammateInfo?.is_online);
                  return (
                    <div
                      key={m.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                        isDark ? "border-white/10 bg-[#16171C]" : "border-[#E5E7EB] bg-white"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${getAvatarBg(
                            m.user?.role,
                            isDark
                          )}`}
                        >
                          {getInitials(m.user?.name)}
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ${
                              isDark ? "ring-[#16171C]" : "ring-white"
                            } ${isOnline ? "bg-emerald-500" : "bg-neutral-400"}`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-bold">{m.user?.name || `User #${m.user_id}`}</p>
                          <p className="truncate text-[10px] text-[#7B7E87]">
                            {getRoleLabel(m.user?.role)} · {m.role.toUpperCase()}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {teammateInfo && m.user_id !== user?.id && (
                          <button
                            type="button"
                            onClick={() => void handleOpenDm(teammateInfo)}
                            className="rounded px-2 py-1 text-[10px] font-semibold text-[#7B7E87] hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                            title="Direct Message"
                          >
                            DM
                          </button>
                        )}
                        {activeChannel.can_manage && m.role !== "owner" && (
                          <button
                            type="button"
                            disabled={updatingMember}
                            onClick={() => void handleRemoveMemberFromGroup(m.user_id)}
                            className="rounded p-1 text-rose-500 hover:bg-rose-500/15"
                            title="Remove from group"
                          >
                            <UserMinus className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Image Lightbox Modal */}
      <Modal
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={lightboxImage?.name || "Attachment Preview"}
        size="lg"
      >
        {lightboxImage && (
          <div className="space-y-3">
            <div className="flex max-h-[70vh] items-center justify-center overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-2">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.name}
                className="max-h-[65vh] w-auto rounded-lg object-contain"
              />
            </div>
            <div className="flex justify-end gap-2">
              <a
                href={lightboxImage.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] hover:border-[#FF5830]"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open Original
              </a>
              <Button size="sm" variant="outline" onClick={() => setLightboxImage(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Update Group Modal */}
      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title={editingGroup ? `Update Group #${editingGroup.name}` : "Create NetChat Group"}
        size="lg"
      >
        <form onSubmit={handleSaveGroup} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Group Name *">
              <input
                required
                className={inputCls}
                value={groupForm.name}
                onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                placeholder="e.g. placement-cell or sprint-ops"
              />
            </FormField>
            <FormField label="Group Visibility">
              <select
                className={inputCls}
                disabled={editingGroup?.slug === "general"}
                value={groupForm.type}
                onChange={(e) => setGroupForm({ ...groupForm, type: e.target.value as "public" | "private" })}
              >
                <option value="public">Public (All Team Members)</option>
                <option value="private">Private (Selected Members Only)</option>
              </select>
            </FormField>
          </div>

          <FormField label="Group Purpose / Description">
            <input
              className={inputCls}
              value={groupForm.description}
              onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
              placeholder="What should teammates discuss or track here?"
            />
          </FormField>

          <FormField label="Group Icon">
            <div className="grid grid-cols-5 gap-2">
              {CHANNEL_ICON_OPTIONS.map((opt) => {
                const Icon = opt.Icon;
                const selected = groupForm.icon === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setGroupForm({ ...groupForm, icon: opt.key })}
                    className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-[10px] font-semibold transition ${
                      selected
                        ? "border-[#FF5830] bg-[#FFF0EC] text-[#FF5830]"
                        : "border-[#E5E7EB] bg-white text-[#52545A] hover:border-[#101010]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </FormField>

          <FormField label={`Group Members (${groupForm.member_ids.length} selected)`}>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7B7E87]" />
                  <input
                    type="text"
                    value={groupMemberSearch}
                    onChange={(e) => setGroupMemberSearch(e.target.value)}
                    placeholder="Filter staff or faculty..."
                    className="w-full rounded-lg border border-[#E5E7EB] bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#FF5830]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setGroupForm((p) => ({ ...p, member_ids: teammates.map((t) => t.id) }))}
                  className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#101010] hover:border-[#FF5830]"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setGroupForm((p) => ({ ...p, member_ids: user ? [user.id] : [] }))}
                  className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#52545A] hover:bg-[#F3F4F6]"
                >
                  Only Me
                </button>
              </div>
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-2">
                {filteredModalTeammates.map((t) => {
                  const checked = groupForm.member_ids.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1 text-xs hover:bg-white"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFormMember(t.id)}
                          className="h-3.5 w-3.5 accent-[#FF5830]"
                        />
                        <span className="font-semibold text-[#101010]">{t.name}</span>
                      </span>
                      <span className="text-[10px] text-[#6B7280]">{getRoleLabel(t.role)}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </FormField>

          {editingGroup && editingGroup.slug !== "general" && (
            <label className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs">
              <span className="font-semibold text-[#101010]">Archive group (read-only)</span>
              <input
                type="checkbox"
                checked={groupForm.is_archived}
                onChange={(e) => setGroupForm({ ...groupForm, is_archived: e.target.checked })}
                className="h-4 w-4 accent-[#FF5830]"
              />
            </label>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            {editingGroup && editingGroup.slug !== "general" ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDeleteGroup(editingGroup)}
                className="border-rose-200 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Group
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setGroupModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingGroup}>
                {savingGroup ? "Saving..." : editingGroup ? "Update Group" : "Create Group"}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Convert NetChat Message to Task Modal */}
      <Modal
        open={Boolean(taskModalMsg)}
        onClose={() => setTaskModalMsg(null)}
        title="Convert NetChat Message to Task"
      >
        <form onSubmit={handleCreateTaskFromMessage} className="space-y-4">
          <FormField label="Task Title *">
            <input
              required
              className={inputCls}
              value={quickTaskForm.title}
              onChange={(e) => setQuickTaskForm({ ...quickTaskForm, title: e.target.value })}
            />
          </FormField>
          {isAdmin && (
            <FormField label="Assign To Staff / Faculty">
              <select
                className={inputCls}
                value={quickTaskForm.employee_id}
                onChange={(e) => setQuickTaskForm({ ...quickTaskForm, employee_id: e.target.value })}
              >
                {teammates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({getRoleLabel(t.role)})
                  </option>
                ))}
              </select>
            </FormField>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Priority">
              <select
                className={inputCls}
                value={quickTaskForm.priority}
                onChange={(e) =>
                  setQuickTaskForm({
                    ...quickTaskForm,
                    priority: e.target.value as "low" | "medium" | "high" | "urgent",
                  })
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </FormField>
            <FormField label="Due Date">
              <input
                type="date"
                className={inputCls}
                value={quickTaskForm.due_date}
                onChange={(e) => setQuickTaskForm({ ...quickTaskForm, due_date: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTaskModalMsg(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creatingTask}>
              <CheckSquare className="h-3.5 w-3.5" /> {creatingTask ? "Creating..." : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Custom Confirm Dialog */}
      <Modal
        open={Boolean(confirmState)}
        onClose={() => !confirmBusy && setConfirmState(null)}
        title={confirmState?.title || "Confirm Action"}
        size="md"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#52545A]">{confirmState?.message}</p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={confirmBusy} onClick={() => setConfirmState(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={confirmBusy}
              onClick={async () => {
                if (!confirmState) return;
                setConfirmBusy(true);
                try {
                  await confirmState.onConfirm();
                  setConfirmState(null);
                } catch (err) {
                  notify("error", "Action failed", err instanceof ApiError ? err.message : "Failed.");
                } finally {
                  setConfirmBusy(false);
                }
              }}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {confirmBusy ? "Deleting..." : "Confirm Delete"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
