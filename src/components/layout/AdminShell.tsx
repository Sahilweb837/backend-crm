"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  CalendarCheck,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  FileCheck2,
  Fingerprint,
  FolderTree,
  GraduationCap,
  HelpCircle,
  LayoutGrid,
  Layers,
  LifeBuoy,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  MessagesSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PhoneCall,
  Repeat,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Tag,
  UserCheck,
  Users,
  Video,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import type { AppNotification } from "@/types/lms";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  external?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
}

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [moduleFilter, setModuleFilter] = useState("");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    core: true,
    crm_office: true,
    people: true,
    academics: false,
    assessments: false,
    commerce: false,
    system: false,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{
    users: Array<{ id: number; name: string; email: string; role: string }>;
    courses: Array<{ id: number; title: string; status: string }>;
    batches: Array<{ id: number; name: string; code: string }>;
    tickets: Array<{ id: number; ticket_number: string; subject: string }>;
  } | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    } else if (!loading && (user?.role === "employee" || user?.role === "instructor")) {
      router.replace("/employee");
    } else if (!loading && user?.role === "student") {
      router.replace("/student");
    }
  }, [loading, user, router]);

  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        id: "core",
        label: "Core",
        icon: LayoutGrid,
        items: [
          { href: "/dashboard", label: "Admin Overview", icon: LayoutGrid },
          { href: "/tasks", label: "Task Management", icon: CheckSquare },
          { href: "/netchat", label: "NetChat", icon: MessagesSquare, external: true },
        ],
      },
      {
        id: "crm_office",
        label: "CRM & Office",
        icon: PhoneCall,
        items: [
          { href: "/crm", label: "CRM & Calling", icon: PhoneCall },
          { href: "/campaigns", label: "Campaigns", icon: Send },
          { href: "/office", label: "Office & Expense", icon: Briefcase, external: true },
        ],
      },
      {
        id: "people",
        label: "People & Access",
        icon: Users,
        items: [
          { href: "/students", label: "Students", icon: GraduationCap },
          { href: "/instructors", label: "Faculty & Staff", icon: Users },
          { href: "/employee-access", label: "Employee Access", icon: ShieldCheck },
          { href: "/biometric-devices", label: "Biometric Devices", icon: Fingerprint },
          { href: "/employee-login", label: "Employee Login", icon: UserCheck, external: true },
        ],
      },
      {
        id: "academics",
        label: "Academics",
        icon: BookOpen,
        items: [
          { href: "/courses", label: "Courses", icon: BookOpen },
          { href: "/categories", label: "Categories", icon: FolderTree },
          { href: "/batches", label: "Batches", icon: Layers },
          { href: "/enrollments", label: "Enrollments", icon: UserCheck },
          { href: "/live-classes", label: "Live Classes", icon: Video },
          { href: "/attendance", label: "Attendance", icon: CalendarCheck },
        ],
      },
      {
        id: "assessments",
        label: "Exams & Certs",
        icon: Award,
        items: [
          { href: "/assignments", label: "Assignments", icon: ClipboardCheck },
          { href: "/exams", label: "Exams", icon: FileCheck2 },
          { href: "/question-bank", label: "Question Bank", icon: HelpCircle },
          { href: "/results", label: "Results", icon: Award },
          { href: "/certificates", label: "Certificates", icon: Award },
        ],
      },
      {
        id: "commerce",
        label: "Billing & Comms",
        icon: CreditCard,
        items: [
          { href: "/payments", label: "Payments", icon: CreditCard },
          { href: "/subscriptions", label: "Subscriptions", icon: Repeat },
          { href: "/coupons", label: "Coupons", icon: Tag },
          { href: "/announcements", label: "Announcements", icon: Megaphone },
          {
            href: "/notifications",
            label: "Notifications",
            icon: Bell,
            badge: user?.unread_notifications_count || undefined,
          },
          {
            href: "/support-tickets",
            label: "Support Tickets",
            icon: LifeBuoy,
            badge: user?.unread_messages_count || undefined,
          },
        ],
      },
      {
        id: "system",
        label: "System",
        icon: Settings,
        items: [
          { href: "/reports", label: "Reports & Exports", icon: BarChart3 },
          { href: "/roles-permissions", label: "Roles & Permissions", icon: ShieldCheck },
          { href: "/settings", label: "Platform Settings", icon: Settings },
          { href: "/audit-logs", label: "Audit Logs", icon: Activity },
        ],
      },
    ],
    [user?.unread_messages_count, user?.unread_notifications_count]
  );

  const activeGroup = useMemo(
    () =>
      navGroups.find((g) =>
        g.items.some((item) => !item.external && (pathname === item.href || pathname.startsWith(`${item.href}/`)))
      ) ?? navGroups[0],
    [navGroups, pathname]
  );

  useEffect(() => {
    if (activeGroup) {
      setOpenGroups((prev) => ({ ...prev, [activeGroup.id]: true }));
    }
  }, [activeGroup]);

  const visibleGroups = useMemo(() => {
    const q = moduleFilter.trim().toLowerCase();
    if (!q) return navGroups;
    return navGroups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (item) => item.label.toLowerCase().includes(q) || g.label.toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [navGroups, moduleFilter]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<{ data: typeof searchResults }>("/admin/search", {
          params: { q: searchQuery.trim() },
        });
        setSearchResults(res.data);
      } catch {
        // Ignore transient search errors
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadNotifications = async () => {
    try {
      const res = await apiFetch<{ data: AppNotification[] }>("/notifications", { params: { per_page: 8 } });
      setNotifications(res.data || []);
    } catch {
      // Ignore
    }
  };

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F8]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#FFE5D7] border-t-[#FF5830]" />
          <p className="text-xs font-semibold text-[#52545A]">Verifying Netcoder Admin session...</p>
        </div>
      </div>
    );
  }

  const renderSidebar = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between bg-white px-3 py-4">
      <div className="min-h-0 flex-1 flex flex-col">
        {/* Brand Header */}
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#F0F1F3] px-1.5 pb-3.5">
          <Link href="/dashboard" className="flex items-center gap-2 overflow-hidden">
            {sidebarCollapsed && !isMobile ? (
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF0EC]" title="Netcoder Technology">
                <span className="h-3.5 w-3.5 rounded-full bg-[#FF5830]" />
              </span>
            ) : (
              <img
                src="/images/logo.png"
                alt="Netcoder Technology"
                className="h-8 w-auto max-w-[148px] object-contain"
              />
            )}
          </Link>
          {(!sidebarCollapsed || isMobile) && (
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                user.role === "super_admin"
                  ? "bg-[#FF5830] text-white"
                  : "bg-[#101010] text-white"
              }`}
            >
              {user.role === "super_admin" ? "Super Admin" : "Admin"}
            </span>
          )}
        </div>

        {/* Quick Sidebar Module Filter */}
        {(!sidebarCollapsed || isMobile) && (
          <div className="mb-3 px-0.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                placeholder="Find module..."
                className="w-full rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] py-1.5 pl-8 pr-7 text-xs text-[#101010] placeholder:text-[#9CA3AF] outline-none transition focus:border-[#FF5830] focus:bg-white"
              />
              {moduleFilter && (
                <button
                  type="button"
                  onClick={() => setModuleFilter("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7B7E87] hover:text-[#101010]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Collapsible Dropdown Navigation Modules */}
        <nav className="flex-1 space-y-1 overflow-y-auto pr-0.5">
          {visibleGroups.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-[#7B7E87]">No modules match &quot;{moduleFilter}&quot;</p>
          ) : (
            visibleGroups.map((group) => {
              const GroupIcon = group.icon;
              const isOpen = moduleFilter.trim().length > 0 ? true : Boolean(openGroups[group.id]);
              const hasActiveChild = group.items.some(
                (item) => !item.external && (pathname === item.href || pathname.startsWith(`${item.href}/`))
              );

              if (sidebarCollapsed && !isMobile) {
                const primaryItem = group.items[0];
                return (
                  <Link
                    key={group.id}
                    href={primaryItem.href}
                    title={`${group.label} (${group.items.map((i) => i.label).join(", ")})`}
                    className={`flex items-center justify-center rounded-lg p-2.5 transition ${
                      hasActiveChild
                        ? "bg-[#FFF0EC] text-[#FF5830]"
                        : "text-[#52545A] hover:bg-[#F3F4F6] hover:text-[#101010]"
                    }`}
                  >
                    <GroupIcon className="h-4 w-4" />
                  </Link>
                );
              }

              return (
                <div key={group.id} className="rounded-lg">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[11px] font-bold uppercase tracking-wider transition ${
                      hasActiveChild
                        ? "text-[#101010]"
                        : "text-[#6B7280] hover:bg-[#F7F7F8] hover:text-[#101010]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <GroupIcon className={`h-3.5 w-3.5 ${hasActiveChild ? "text-[#FF5830]" : "text-[#9CA3AF]"}`} />
                      <span>{group.label}</span>
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#9CA3AF] transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#FF5830]" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="mb-1.5 ml-3.5 mt-0.5 space-y-0.5 border-l border-[#E5E7EB] pl-2.5">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active =
                          !item.external && (pathname === item.href || pathname.startsWith(`${item.href}/`));
                        const linkCls = `flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                          active
                            ? "bg-[#FFF0EC] font-bold text-[#FF5830]"
                            : "font-medium text-[#4B4D54] hover:bg-[#F3F4F6] hover:text-[#101010]"
                        }`;

                        const inner = (
                          <>
                            <span className="flex items-center gap-2 truncate">
                              <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[#FF5830]" : "text-[#7B7E87]"}`} />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {item.external ? (
                              <ExternalLink className="h-3 w-3 shrink-0 text-[#9CA3AF]" />
                            ) : (
                              item.badge !== undefined &&
                              item.badge > 0 && (
                                <span className="rounded-full bg-[#FF5830] px-1.5 py-0.2 text-[10px] font-bold text-white">
                                  {item.badge}
                                </span>
                              )
                            )}
                          </>
                        );

                        if (item.external) {
                          return (
                            <a
                              key={item.href}
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => setSidebarOpen(false)}
                              className={linkCls}
                            >
                              {inner}
                            </a>
                          );
                        }

                        return (
                          <div key={item.href} className="group/item flex items-center gap-0.5">
                            <Link
                              href={item.href}
                              onClick={() => setSidebarOpen(false)}
                              className={`flex-1 ${linkCls}`}
                            >
                              {inner}
                            </Link>
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Open ${item.label} in new tab`}
                              className="hidden rounded-md p-1 text-[#9CA3AF] transition hover:bg-[#FFF0EC] hover:text-[#FF5830] group-hover/item:inline-flex"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>
      </div>

      {/* Minimal Footer */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="mt-3 border-t border-[#F0F1F3] pt-3">
          <div className="flex items-center justify-between rounded-lg bg-[#FAFAFA] px-2.5 py-2 text-[11px]">
            <span className="font-semibold text-[#52545A]">All Modules</span>
            <button
              type="button"
              onClick={() => {
                const allOpen = Object.values(openGroups).every(Boolean);
                const nextState: Record<string, boolean> = {};
                navGroups.forEach((g) => {
                  nextState[g.id] = !allOpen;
                });
                setOpenGroups(nextState);
              }}
              className="font-bold text-[#FF5830] hover:underline"
            >
              {Object.values(openGroups).every(Boolean) ? "Collapse all" : "Expand all"}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F7F8] text-[#101010]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#E5E7EB] bg-white transition-all duration-200 lg:block ${
          sidebarCollapsed ? "w-[72px]" : "w-[256px]"
        }`}
      >
        <div className="sticky top-0 h-screen overflow-hidden">{renderSidebar(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/35" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 h-full w-72 overflow-y-auto bg-white shadow-2xl">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-xl p-1.5 text-[#52545A] hover:bg-[#F3F4F6]"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebar(true)}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
          <div className="flex h-[64px] items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-[#E5E7EB] p-2 text-[#52545A] hover:bg-[#F7F7F8] lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                className="hidden rounded-lg border border-[#E5E7EB] p-2 text-[#52545A] hover:bg-[#F7F7F8] lg:flex"
                title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#7B7E87]">
                  <span>{activeGroup.label}</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="text-[#FF5830]">{title}</span>
                </div>
                <h2 className="text-base font-bold tracking-tight text-[#101010] sm:text-lg">{title}</h2>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Global Search */}
              <div className="relative hidden md:block md:w-64 lg:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B7E87]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search students, courses, batches..."
                  className="w-full rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] py-1.5 pl-9 pr-3 text-xs text-[#101010] placeholder:text-[#7B7E87] focus:border-[#FF5830] focus:bg-white focus:outline-none"
                />

                {searchResults && (
                  <div className="absolute right-0 top-10 z-40 w-96 rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#7B7E87]">
                      <span>SEARCH RESULTS</span>
                      <button onClick={() => setSearchQuery("")} className="text-[#FF5830]">
                        Clear
                      </button>
                    </div>
                    <div className="max-h-72 space-y-1.5 overflow-y-auto text-xs">
                      {searchResults.users.map((u) => (
                        <Link
                          key={`u-${u.id}`}
                          href={u.role === "instructor" ? "/instructors" : "/students"}
                          onClick={() => setSearchQuery("")}
                          className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-[#F7F7F8]"
                        >
                          <span className="font-semibold">{u.name}</span>
                          <span className="rounded-full bg-[#FFF0EC] px-2 py-0.5 text-[10px] font-semibold text-[#FF5830]">
                            {u.role}
                          </span>
                        </Link>
                      ))}
                      {searchResults.courses.map((c) => (
                        <Link
                          key={`c-${c.id}`}
                          href="/courses"
                          onClick={() => setSearchQuery("")}
                          className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-[#F7F7F8]"
                        >
                          <span className="truncate font-semibold">{c.title}</span>
                          <span className="text-[#7B7E87]">Course</span>
                        </Link>
                      ))}
                      {searchResults.batches.map((b) => (
                        <Link
                          key={`b-${b.id}`}
                          href="/batches"
                          onClick={() => setSearchQuery("")}
                          className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-[#F7F7F8]"
                        >
                          <span className="font-semibold">{b.name}</span>
                          <span className="text-[#7B7E87]">{b.code}</span>
                        </Link>
                      ))}
                      {searchResults.tickets.map((t) => (
                        <Link
                          key={`t-${t.id}`}
                          href="/support-tickets"
                          onClick={() => setSearchQuery("")}
                          className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-[#F7F7F8]"
                        >
                          <span className="truncate font-semibold">{t.subject}</span>
                          <span className="text-[#7B7E87]">{t.ticket_number}</span>
                        </Link>
                      ))}
                      {searchResults.users.length +
                        searchResults.courses.length +
                        searchResults.batches.length +
                        searchResults.tickets.length ===
                        0 && <p className="py-4 text-center text-[#7B7E87]">No matching LMS records.</p>}
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/support-tickets"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#52545A] hover:bg-[#F7F7F8]"
                title="Messages & Support"
              >
                <MessageSquare className="h-4 w-4" />
              </Link>

              {/* Notifications Popover */}
              <div className="relative">
                <button
                  onClick={() => {
                    const next = !notifOpen;
                    setNotifOpen(next);
                    if (next) loadNotifications();
                  }}
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#52545A] hover:bg-[#F7F7F8]"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {(user.unread_notifications_count ?? 0) > 0 && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#FF5830]" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 top-11 z-40 w-80 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xl">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#7B7E87]">Notifications</span>
                      <button
                        onClick={async () => {
                          await apiFetch("/notifications/read-all", { method: "POST" });
                          loadNotifications();
                        }}
                        className="text-xs font-semibold text-[#FF5830]"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-64 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[#7B7E87]">You are all caught up.</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-lg border p-2.5 text-xs ${
                              n.read_at ? "border-[#E5E7EB] bg-white" : "border-[#FFD9C8] bg-[#FFF8F4]"
                            }`}
                          >
                            <p className="font-semibold text-[#101010]">{n.title}</p>
                            <p className="mt-0.5 text-[#52545A]">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile + Logout */}
              <div className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F7F7F8] py-1 pl-1.5 pr-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#FF5830] text-xs font-bold text-white">
                  {user.name
                    .split(" ")
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-bold leading-none text-[#101010]">{user.name}</p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase text-[#FF5830]">
                    {user.role.replace("_", " ")}
                  </p>
                </div>
                <button
                  onClick={async () => {
                    await logout();
                    router.replace("/");
                  }}
                  title="Sign out"
                  className="ml-0.5 rounded-md p-1 text-[#7B7E87] hover:bg-white hover:text-rose-600"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Module Sibling Switcher Strip on Inner Module Pages */}
          {pathname !== "/dashboard" && activeGroup.items.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[#F0F1F3] bg-[#FAFAFA] px-4 py-1.5 sm:px-6">
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">
                {activeGroup.label}:
              </span>
              {activeGroup.items.map((item) => {
                const isActive =
                  !item.external && (pathname === item.href || pathname.startsWith(`${item.href}/`));
                const pillCls = `inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  isActive
                    ? "bg-[#101010] text-white"
                    : "bg-white text-[#52545A] border border-[#E5E7EB] hover:border-[#FF5830]/50 hover:text-[#101010]"
                }`;

                if (item.external) {
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={pillCls}
                    >
                      <span>{item.label}</span>
                      <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                    </a>
                  );
                }

                return (
                  <Link key={item.href} href={item.href} className={pillCls}>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
