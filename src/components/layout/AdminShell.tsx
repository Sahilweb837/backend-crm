"use client";

import React, { useEffect, useState } from "react";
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
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  FileCheck2,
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
      router.replace("/login");
    } else if (!loading && user?.role === "employee") {
      router.replace("/employee");
    }
  }, [loading, user, router]);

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

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FCF9F6]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#FFE5D7] border-t-[#FF6A2B]" />
          <p className="text-sm font-medium text-[#6B635E]">Verifying Netcoder Admin session...</p>
        </div>
      </div>
    );
  }

  const navGroups: Array<{ label: string; items: NavItem[] }> = [
    {
      label: "MENU",
      items: [
        { href: "/dashboard", label: "Overview", icon: LayoutGrid },
        { href: "/crm", label: "CRM & Calling", icon: PhoneCall },
        { href: "/campaigns", label: "Netcoder Campaigns", icon: Send },
        { href: "/office", label: "Office & Expense", icon: Briefcase, external: true },
        { href: "/students", label: "Students", icon: GraduationCap },
        { href: "/instructors", label: "Instructors", icon: Users },
        { href: "/courses", label: "Courses", icon: BookOpen },
        { href: "/categories", label: "Categories", icon: FolderTree },
        { href: "/batches", label: "Batches", icon: Layers },
        { href: "/enrollments", label: "Enrollments", icon: UserCheck },
      ],
    },
    {
      label: "ACADEMICS & LIVE",
      items: [
        { href: "/live-classes", label: "Live Classes", icon: Video },
        { href: "/attendance", label: "Attendance", icon: CalendarCheck },
        { href: "/assignments", label: "Assignments", icon: ClipboardCheck },
        { href: "/exams", label: "Exams", icon: FileCheck2 },
        { href: "/question-bank", label: "Question Bank", icon: HelpCircle },
        { href: "/results", label: "Results", icon: Award },
        { href: "/certificates", label: "Certificates", icon: Award },
      ],
    },
    {
      label: "COMMERCE & COMMS",
      items: [
        { href: "/payments", label: "Payments", icon: CreditCard },
        { href: "/subscriptions", label: "Subscriptions", icon: Repeat },
        { href: "/coupons", label: "Coupons", icon: Tag },
        { href: "/notifications", label: "Notifications", icon: Bell, badge: user.unread_notifications_count || undefined },
        { href: "/announcements", label: "Announcements", icon: Megaphone },
        { href: "/support-tickets", label: "Support Tickets", icon: LifeBuoy, badge: user.unread_messages_count || undefined },
      ],
    },
    {
      label: "GOVERNANCE",
      items: [
        { href: "/reports", label: "Reports", icon: BarChart3 },
        { href: "/roles-permissions", label: "Roles & Permissions", icon: ShieldCheck },
        { href: "/settings", label: "Settings", icon: Settings },
        { href: "/audit-logs", label: "Audit Logs", icon: Activity },
      ],
    },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        <Link href="/dashboard" className="mb-6 flex items-center justify-between gap-2 px-2">
          <img
            src="/images/logo.png"
            alt="Netcoder Technology"
            className="h-8 w-auto max-w-[148px] object-contain"
          />
          <span className="rounded-md bg-[#101010] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
            Admin
          </span>
        </Link>

        <nav className="space-y-5">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[11px] font-bold tracking-wider text-[#7B7E87]">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const linkCls = `flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition ${active
                    ? "bg-[#FFF0EC] font-semibold text-[#FF5830]"
                    : "text-[#4B4D54] hover:bg-[#F3F4F6] hover:text-[#101010]"
                    }`;
                  const inner = (
                    <>
                      <span className="flex items-center gap-2.5">
                        <Icon className={`h-4 w-4 ${active ? "text-[#FF5830]" : "text-[#7B7E87]"}`} />
                        <span>{item.label}</span>
                      </span>
                      {item.external ? (
                        <ExternalLink className="h-3.5 w-3.5 text-[#7B7E87]" />
                      ) : (
                        item.badge !== undefined &&
                        item.badge > 0 && (
                          <span className="rounded-full bg-[#FF5830] px-2 py-0.5 text-[10px] font-bold text-white">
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
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={linkCls}
                    >
                      {inner}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Netcoder Logo-Matched Card */}
      <div className="mt-6 rounded-2xl bg-[#101010] p-4 text-white">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF5830]">CRM & Analytics</p>
        <p className="mt-1 text-xs leading-relaxed text-neutral-300">
          Import student leads, track marketer calls, and export live MySQL reports.
        </p>
        <Link
          href="/crm"
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FF5830] px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#E54720]"
        >
          Open CRM Desk →
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F7F8] text-[#101010]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[252px] shrink-0 border-r border-[#E5E7EB] bg-white lg:block">
        <div className="sticky top-0 max-h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/35" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 h-full w-72 overflow-y-auto bg-white shadow-2xl">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-xl p-1.5 text-[#6B635E] hover:bg-[#FAF5F1]"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between gap-4 border-b border-[#EFE7E0] bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-[#EFE7E0] p-2 text-[#57504B] hover:bg-[#FAF5F1] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold tracking-tight text-[#1C1917] sm:text-xl">{title}</h2>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Global Search */}
            <div className="relative hidden md:block md:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A918B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search here..."
                className="w-full rounded-xl border border-[#EFE7E0] bg-[#FCF9F6] py-2 pl-10 pr-12 text-sm text-[#1C1917] placeholder:text-[#9A918B] focus:border-[#FF6A2B] focus:bg-white focus:outline-none"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-[#E7DDD5] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#8C827C]">
                ⌘K
              </span>

              {searchResults && (
                <div className="absolute right-0 top-12 z-40 w-96 rounded-2xl border border-[#EFE7E0] bg-white p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#8C827C]">
                    <span>SEARCH RESULTS</span>
                    <button onClick={() => setSearchQuery("")} className="text-[#FF6A2B]">
                      Clear
                    </button>
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
                    {searchResults.users.map((u) => (
                      <Link
                        key={`u-${u.id}`}
                        href={u.role === "instructor" ? "/instructors" : "/students"}
                        onClick={() => setSearchQuery("")}
                        className="flex items-center justify-between rounded-xl px-2.5 py-2 hover:bg-[#FAF5F1]"
                      >
                        <span className="font-semibold">{u.name}</span>
                        <span className="rounded-full bg-[#FFF1EA] px-2 py-0.5 text-[10px] font-semibold text-[#FF6A2B]">
                          {u.role}
                        </span>
                      </Link>
                    ))}
                    {searchResults.courses.map((c) => (
                      <Link
                        key={`c-${c.id}`}
                        href="/courses"
                        onClick={() => setSearchQuery("")}
                        className="flex items-center justify-between rounded-xl px-2.5 py-2 hover:bg-[#FAF5F1]"
                      >
                        <span className="truncate font-semibold">{c.title}</span>
                        <span className="text-[#8C827C]">Course</span>
                      </Link>
                    ))}
                    {searchResults.batches.map((b) => (
                      <Link
                        key={`b-${b.id}`}
                        href="/batches"
                        onClick={() => setSearchQuery("")}
                        className="flex items-center justify-between rounded-xl px-2.5 py-2 hover:bg-[#FAF5F1]"
                      >
                        <span className="font-semibold">{b.name}</span>
                        <span className="text-[#8C827C]">{b.code}</span>
                      </Link>
                    ))}
                    {searchResults.tickets.map((t) => (
                      <Link
                        key={`t-${t.id}`}
                        href="/support-tickets"
                        onClick={() => setSearchQuery("")}
                        className="flex items-center justify-between rounded-xl px-2.5 py-2 hover:bg-[#FAF5F1]"
                      >
                        <span className="truncate font-semibold">{t.subject}</span>
                        <span className="text-[#8C827C]">{t.ticket_number}</span>
                      </Link>
                    ))}
                    {searchResults.users.length +
                      searchResults.courses.length +
                      searchResults.batches.length +
                      searchResults.tickets.length ===
                      0 && <p className="py-4 text-center text-[#8C827C]">No matching LMS records.</p>}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/support-tickets"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EFE7E0] bg-white text-[#57504B] hover:bg-[#FAF5F1]"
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
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#EFE7E0] bg-white text-[#57504B] hover:bg-[#FAF5F1]"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {(user.unread_notifications_count ?? 0) > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#FF6A2B]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-12 z-40 w-80 rounded-2xl border border-[#EFE7E0] bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8C827C]">Notifications</span>
                    <button
                      onClick={async () => {
                        await apiFetch("/notifications/read-all", { method: "POST" });
                        loadNotifications();
                      }}
                      className="text-xs font-semibold text-[#FF6A2B]"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#8C827C]">You are all caught up.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl border p-2.5 text-xs ${n.read_at ? "border-[#F3ECE6] bg-white" : "border-[#FFD9C8] bg-[#FFF8F4]"
                            }`}
                        >
                          <p className="font-semibold text-[#1C1917]">{n.title}</p>
                          <p className="mt-0.5 text-[#6B635E]">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile + Logout */}
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#E5E7EB] bg-[#F7F7F8] py-1.5 pl-2 pr-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF5830] text-xs font-bold text-white">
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
                  router.replace("/login");
                }}
                title="Sign out"
                className="ml-1 rounded-lg p-1.5 text-[#8C827C] hover:bg-white hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
