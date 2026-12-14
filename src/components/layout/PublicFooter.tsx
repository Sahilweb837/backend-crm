"use client";

import React from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  Heart,
  LayoutGrid,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export function PublicFooter() {
  const currentYear = new Date().getFullYear();

  const trainingTracks = [
    { name: "Full-Stack Web Engineering", href: "/training#fullstack", badge: "Hot" },
    { name: "Python, AI & Data Science", href: "/training#python-ai", badge: "Trending" },
    { name: "Cloud Architecture & DevOps", href: "/training#devops", badge: "Enterprise" },
    { name: "Java Enterprise & Spring Boot", href: "/training#java", badge: "High Demand" },
    { name: "Modern MERN Stack Mastery", href: "/training#mern", badge: "Popular" },
    { name: "Mobile App Development (React Native)", href: "/training#mobile", badge: "Cross-Platform" },
  ];

  const portals = [
    { name: "Student Learning LMS", href: "/student-login", desc: "Lecture videos, tests & notes" },
    { name: "Employee Workspace", href: "/employee-login", desc: "Tasks, attendance & NetChat" },
    { name: "Training Programs", href: "/training", desc: "Full course syllabus & tracks" },
    { name: "Verify Student Certificate", href: "/verify-certificate", desc: "Instant QR & code lookup" },
  ];

  const studentResources = [
    { name: "Placement Records & Hiring Partners", href: "/#placements" },
    { name: "Download Full Syllabus Brochure", href: "/training" },
    { name: "Scholarship & EMI Options", href: "/#faq" },
    { name: "Schedule 1-on-1 Career Counseling", href: "/#inquiry" },
    { name: "Live Doubt Clearing Sessions", href: "/#why-us" },
  ];

  return (
    <footer className="border-t border-[#E5E7EB] bg-white text-[#101010]">
      {/* Pre-footer Accreditation Strip */}
      <div className="border-b border-[#F0F1F3] bg-[#FAFAFA] px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#52545A]">
            <span className="flex items-center gap-1.5 font-semibold text-[#101010]">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> ISO 9001:2015 Certified Institute
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-[#101010]">
              <Award className="h-4 w-4 text-[#FF5830]" /> Industry Recognized Certifications
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-[#101010]">
              <CheckCircle2 className="h-4 w-4 text-blue-600" /> 100% Placement Assistance Cell
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-emerald-700">Netcoder LMS Server Operational</span>
          </div>
        </div>
      </div>

      {/* Main 4-Column Footer */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand & About (4 cols) */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-block">
              <img
                src="/images/logo.png"
                alt="Netcoder Technology"
                className="h-10 w-auto object-contain"
              />
            </Link>
            <p className="mt-4 text-xs leading-relaxed text-[#52545A]">
              Netcoder Technology is a premier software training and development institute dedicated to bridging the gap between academia and modern software engineering. We offer live cohorts, industrial internships, corporate training, and end-to-end LMS capabilities.
            </p>

            <div className="mt-5 space-y-2.5 text-xs text-[#52545A]">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#FF5830]" />
                <span>
                  Netcoder Campus, Tech Innovation Hub, 2nd Floor, Sector Tech Park, India
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 flex-shrink-0 text-[#FF5830]" />
                <span>Admissions: +91 98765 43210 / +91 80000 12345</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 flex-shrink-0 text-[#FF5830]" />
                <span>hello@netcoder.in / admissions@netcoder.in</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 flex-shrink-0 text-[#FF5830]" />
                <span>Mon – Sat: 9:00 AM – 7:30 PM IST (Sunday Live Batches)</span>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2">
              <a
                href="https://wa.me/919876543210?text=Hi%20Netcoder%20Technology,%20I%20am%20interested%20in%20your%20training%20programs"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp Counseling
              </a>
            </div>
          </div>

          {/* Column 2: Training Tracks (3 cols) */}
          <div className="lg:col-span-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#101010]">Training Programs</p>
            <ul className="mt-4 space-y-2.5 text-xs">
              {trainingTracks.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="group flex items-center justify-between text-[#52545A] transition-colors hover:text-[#FF5830]"
                  >
                    <span className="group-hover:translate-x-0.5 transition-transform">{item.name}</span>
                    <span className="rounded bg-[#FFF0EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#FF5830]">
                      {item.badge}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-xl border border-[#FFE5D7] bg-[#FFF0EC]/50 p-3">
              <p className="flex items-center gap-1 text-[11px] font-bold text-[#FF5830]">
                <Sparkles className="h-3 w-3" /> Custom Corporate Batches
              </p>
              <p className="mt-0.5 text-[11px] text-[#52545A]">
                We upskill software engineering teams with tailored enterprise curricula.
              </p>
            </div>
          </div>

          {/* Column 3: Internal Portals (3 cols) */}
          <div className="lg:col-span-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#101010]">Integrated Portals</p>
            <ul className="mt-4 space-y-3 text-xs">
              {portals.map((item) => (
                <li key={item.name}>
                  <Link href={item.href} className="group block text-[#52545A] hover:text-[#101010]">
                    <div className="flex items-center justify-between font-semibold text-[#101010] group-hover:text-[#FF5830]">
                      <span>{item.name}</span>
                      <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[11px] text-[#7B7E87]">{item.desc}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Student Resources & Counseling (2 cols) */}
          <div className="lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#101010]">Student Hub</p>
            <ul className="mt-4 space-y-2.5 text-xs">
              {studentResources.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="text-[#52545A] transition-colors hover:text-[#FF5830] hover:underline"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-[#E5E7EB] pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7B7E87]">Accredited By</p>
              <p className="mt-1 text-xs font-semibold text-[#101010]">NSDC Skill India &amp; ISO</p>
              <p className="text-[11px] text-[#7B7E87]">Reg No: NT-2024-TECH-9912</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal & Copyright Bar */}
      <div className="border-t border-[#E5E7EB] bg-[#F7F7F8] px-4 py-5 text-xs text-[#7B7E87] sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
          <p>© {currentYear} Netcoder Technology. All rights reserved. Enterprise LMS &amp; Software Training.</p>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Link href="/#faq" className="hover:text-[#101010] hover:underline">
              Privacy Policy
            </Link>
            <span>•</span>
            <Link href="/#faq" className="hover:text-[#101010] hover:underline">
              Terms of Service
            </Link>
            <span>•</span>
            <Link href="/#faq" className="hover:text-[#101010] hover:underline">
              Placement Policy
            </Link>
            <span>•</span>
            <Link href="/login" className="hover:text-[#101010] hover:underline">
              Staff Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
