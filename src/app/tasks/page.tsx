"use client";

import React from "react";
import Link from "next/link";
import { Briefcase, ExternalLink, MessagesSquare } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageHeader } from "@/components/ui/Primitives";
import { TaskManagementBoard } from "@/components/tasks/TaskManagementBoard";

export default function AdminTasksPage() {
  return (
    <AdminShell title="Task Management">
      <PageHeader
        title="Task Management"
        subtitle="Assign, track, collaborate, and complete tasks across all Netcoder Employees, Faculty & Admins."
        actions={
          <div className="flex items-center gap-2">
            <a
              href="/netchat"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] hover:border-[#FF5830]"
            >
              <MessagesSquare className="h-3.5 w-3.5 text-[#FF5830]" /> Open NetChat
              <ExternalLink className="h-3 w-3 opacity-60" />
            </a>
            <Link
              href="/office"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#101010] hover:border-[#101010]"
            >
              <Briefcase className="h-3.5 w-3.5" /> Office Console
            </Link>
          </div>
        }
      />
      <TaskManagementBoard mode="admin" />
    </AdminShell>
  );
}
