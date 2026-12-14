"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Briefcase,
  ChevronDown,
  GraduationCap,
  Layers,
  LayoutGrid,
  Menu,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

export function PublicHeader({ onOpenInquiry }: { onOpenInquiry?: () => void }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [portalsDropdown, setPortalsDropdown] = useState(false);

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Training Programs", href: "/training" },
    { label: "Syllabus Tuning", href: "/training#tuning" },
    { label: "Why Netcoder", href: "/#why-us" },
    { label: "Placements", href: "/#placements" },
    { label: "Contact", href: "/#inquiry" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md transition-all">
      {/* Top Notification Bar */}
      <div className="border-b border-[#F0F1F3] bg-[#101010] px-4 py-1.5 text-xs text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-[#FF5830] animate-pulse" />
            <span className="font-medium text-gray-200">
              New Cohorts Starting Next Monday • 100% Placement Assistance &amp; Live Industry Projects
            </span>
          </div>
          <div className="hidden items-center gap-4 text-gray-300 sm:flex">
            <span className="flex items-center gap-1">
              <Phone className="h-3 w-3 text-[#FF5830]" /> Admissions: +91 98765 43210
            </span>
            <span className="text-gray-500">|</span>
            <Link href="/training" className="font-semibold text-[#FF5830] hover:underline">
              Download Syllabus
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/images/logo.png"
            alt="Netcoder Technology"
            className="h-9 w-auto object-contain"
          />
          <div className="hidden border-l border-[#E5E7EB] pl-3 sm:block">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FF5830]">LMS &amp; Training</p>
            <p className="text-[11px] font-semibold text-[#101010]">Excellence Center</p>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-6 lg:flex">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`text-xs font-semibold tracking-wide transition-colors ${
                  isActive ? "text-[#FF5830]" : "text-[#52545A] hover:text-[#101010]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}

          {/* Portals Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setPortalsDropdown(!portalsDropdown)}
              onBlur={() => setTimeout(() => setPortalsDropdown(false), 200)}
              className="flex items-center gap-1 text-xs font-semibold text-[#52545A] hover:text-[#101010]"
            >
              <span>Portals</span>
              <ChevronDown className="h-3 w-3" />
            </button>

            {portalsDropdown && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#E5E7EB] bg-white p-2 shadow-xl ring-1 ring-black/5 animate-in fade-in-50">
                <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">
                  Netcoder Portals
                </p>
                <Link
                  href="/student-login"
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#101010] hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                >
                  <GraduationCap className="h-4 w-4 text-[#FF5830]" />
                  <div>
                    <p className="font-bold">Student Learning LMS</p>
                    <p className="text-[11px] text-[#7B7E87]">Courses, live classes &amp; certificates</p>
                  </div>
                </Link>
                <Link
                  href="/employee-login"
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#101010] hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                >
                  <Briefcase className="h-4 w-4 text-emerald-600" />
                  <div>
                    <p className="font-bold">Employee &amp; Faculty Login</p>
                    <p className="text-[11px] text-[#7B7E87]">Tasks, attendance, leave &amp; NetChat</p>
                  </div>
                </Link>
                <Link
                  href="/verify-certificate"
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#101010] hover:bg-[#FFF0EC] hover:text-[#FF5830]"
                >
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                  <div>
                    <p className="font-bold">Verify Certificate</p>
                    <p className="text-[11px] text-[#7B7E87]">Instant QR &amp; certificate check</p>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </nav>

        {/* Header Right Actions */}
        <div className="hidden items-center gap-3 sm:flex">
          {onOpenInquiry && (
            <button
              type="button"
              onClick={onOpenInquiry}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF5830] bg-[#FFF0EC] px-3.5 py-1.5 text-xs font-bold text-[#FF5830] transition-colors hover:bg-[#FF5830] hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5" /> Book Counseling
            </button>
          )}

          {user ? (
            <Link
              href={
                user.role === "student"
                  ? "/student"
                  : user.role === "employee" || user.role === "instructor"
                    ? "/employee"
                    : "/dashboard"
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#101010] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-black"
            >
              <User className="h-3.5 w-3.5 text-[#FF5830]" /> Go to Workspace
            </Link>
          ) : (
            <Link
              href="/employee-login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#101010] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-black"
            >
              Employee Sign In
            </Link>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          {onOpenInquiry && (
            <button
              type="button"
              onClick={onOpenInquiry}
              className="rounded-lg bg-[#FFF0EC] px-2.5 py-1.5 text-xs font-bold text-[#FF5830]"
            >
              Counseling
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg border border-[#E5E7EB] p-2 text-[#52545A] hover:bg-[#F7F7F8]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E5E7EB] bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-[#101010] hover:bg-[#F7F7F8]"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-2 border-t border-[#E5E7EB]" />
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">Portals</p>
            <Link
              href="/student-login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#101010] hover:bg-[#F7F7F8]"
            >
              <GraduationCap className="h-4 w-4 text-[#FF5830]" /> Student LMS Portal
            </Link>
            <Link
              href="/employee-login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#101010] hover:bg-[#F7F7F8]"
            >
              <Briefcase className="h-4 w-4 text-emerald-600" /> Employee Login
            </Link>
            <Link
              href="/verify-certificate"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#101010] hover:bg-[#F7F7F8]"
            >
              <ShieldCheck className="h-4 w-4 text-blue-600" /> Verify Certificate
            </Link>
            <div className="mt-3">
              <Link
                href="/employee-login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center rounded-lg bg-[#101010] py-2.5 text-xs font-bold text-white hover:bg-black"
              >
                Employee Sign In
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
