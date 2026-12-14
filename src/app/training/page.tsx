"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code2,
  Cpu,
  Database,
  Download,
  Filter,
  GraduationCap,
  Layers,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Terminal,
  Zap,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { LeadInquirySection } from "@/components/home/LeadInquirySection";
import {
  TRAINING_TRACKS_DATA,
  TrainingTracksSection,
  type TrainingTrack,
} from "@/components/home/TrainingTracksSection";

export default function TrainingPage() {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedBatchType, setSelectedBatchType] = useState<string>("all");
  const [selectedTrackForInquiry, setSelectedTrackForInquiry] = useState<string>("Full-Stack Web Engineering");
  const inquiryRef = useRef<HTMLDivElement>(null);

  const categories = [
    { id: "all", label: "All Engineering Tracks" },
    { id: "fullstack", label: "Full-Stack Web" },
    { id: "ai", label: "Python, AI & Data" },
    { id: "devops", label: "Cloud & DevOps" },
    { id: "java", label: "Enterprise Java" },
    { id: "mobile", label: "Mobile Apps" },
  ];

  const batchModes = [
    { id: "all", label: "All Batches" },
    { id: "weekend", label: "Weekend Intensive (Sat-Sun)" },
    { id: "weekday", label: "Weekday Regular (Mon-Thu)" },
    { id: "internship", label: "College 6-Month Industrial Training" },
  ];

  const filteredTracks = TRAINING_TRACKS_DATA.filter((t) => {
    const matchesCat = activeCategory === "all" || t.category === activeCategory;
    const matchesQuery =
      searchQuery === "" ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.highlightTech.some((tech) => tech.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesQuery;
  });

  const scrollToInquiry = (trackTitle?: string) => {
    if (trackTitle) setSelectedTrackForInquiry(trackTitle);
    inquiryRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white text-[#101010] selection:bg-[#FFF0EC] selection:text-[#FF5830]">
      {/* Public Header */}
      <PublicHeader onOpenInquiry={() => scrollToInquiry()} />

      {/* Hero Header */}
      <section className="border-b border-[#E5E7EB] bg-gradient-to-b from-[#FAFAFA] via-white to-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FF5830]/30 bg-[#FFF0EC] px-3.5 py-1 text-xs font-bold text-[#FF5830]">
              <Sparkles className="h-3.5 w-3.5" /> Comprehensive Curriculum &amp; Batch Schedules
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#101010] sm:text-5xl">
              Software Engineering Training Programs
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-xs leading-relaxed text-[#52545A] sm:text-sm">
              Explore our industry-aligned technical tracks, week-by-week curriculum roadmaps, capstone project deliverables, and weekend/weekday batch schedules.
            </p>

            {/* Quick Filter & Search Bar */}
            <div className="mx-auto mt-8 max-w-2xl">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B7E87]" />
                <input
                  type="text"
                  placeholder="Search by technology (e.g. Next.js, Python, AWS, Docker, Spring Boot)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-2xl border border-[#D1D5DB] bg-white py-3 pl-10 pr-4 text-xs text-[#101010] shadow-sm outline-none transition focus:border-[#FF5830] focus:ring-1 focus:ring-[#FF5830]"
                />
              </div>
            </div>

            {/* Category Tabs */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {categories.map((c) => {
                const isActive = activeCategory === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveCategory(c.id)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                      isActive
                        ? "bg-[#101010] text-white shadow-xs"
                        : "border border-[#E5E7EB] bg-white text-[#52545A] hover:bg-[#F7F7F8] hover:text-[#101010]"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Program Cards Grid */}
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="text-lg font-bold text-[#101010] sm:text-xl">Available Programs</h2>
              <p className="text-xs text-[#7B7E87]">Showing {filteredTracks.length} verified engineering track(s)</p>
            </div>

            <button
              type="button"
              onClick={() => scrollToInquiry()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF5830] bg-[#FFF0EC] px-3.5 py-1.5 text-xs font-bold text-[#FF5830] hover:bg-[#FF5830] hover:text-white transition"
            >
              <Download className="h-3.5 w-3.5" /> Request Full Brochure
            </button>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredTracks.map((track) => (
              <div
                key={track.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm transition hover:border-[#FF5830]/50 hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-[#FFF0EC] px-2 py-0.5 text-[10px] font-bold uppercase text-[#FF5830]">
                      {track.badge}
                    </span>
                    <span className="text-[11px] font-semibold text-[#7B7E87]">{track.level}</span>
                  </div>

                  <h3 className="mt-3 text-lg font-extrabold text-[#101010]">{track.title}</h3>
                  <p className="mt-1 text-xs text-[#52545A]">{track.subtitle}</p>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#7B7E87]">
                    {track.description}
                  </p>

                  <div className="my-4 border-t border-[#F0F1F3]" />

                  {/* Program Metrics */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-[#F7F7F8] p-2">
                      <p className="text-[10px] uppercase text-[#7B7E87]">Duration</p>
                      <p className="font-bold text-[#101010]">{track.duration}</p>
                    </div>
                    <div className="rounded-lg bg-[#F7F7F8] p-2">
                      <p className="text-[10px] uppercase text-[#7B7E87]">Projects</p>
                      <p className="font-bold text-[#101010]">{track.projectsCount} Industry Projects</p>
                    </div>
                  </div>

                  {/* Highlights */}
                  <div className="mt-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">Technologies</p>
                    <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[10px]">
                      {track.highlightTech.slice(0, 5).map((tech) => (
                        <span key={tech} className="rounded border border-[#E5E7EB] bg-[#FAFAFA] px-1.5 py-0.5 text-[#101010]">
                          {tech}
                        </span>
                      ))}
                      {track.highlightTech.length > 5 && (
                        <span className="rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[#7B7E87]">
                          +{track.highlightTech.length - 5} more
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Capstone Preview */}
                  <div className="mt-4 rounded-xl border border-[#FFE5D7] bg-[#FFF0EC]/40 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#FF5830]">Capstone Project</p>
                    <p className="mt-0.5 text-xs font-semibold text-[#101010] line-clamp-1">
                      {track.capstoneProject.title}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#F0F1F3] pt-4">
                  <button
                    type="button"
                    onClick={() => scrollToInquiry(track.title)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#101010] py-2.5 text-xs font-bold text-white transition hover:bg-black"
                  >
                    Apply / Get Syllabus <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Syllabus Tuning Section Component */}
      <TrainingTracksSection
        onSelectTrack={(track) => {
          scrollToInquiry(track.title);
        }}
      />

      {/* College 6-Month Industrial Training Callout */}
      <section className="border-t border-[#E5E7EB] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="overflow-hidden rounded-3xl border border-[#FFE5D7] bg-gradient-to-r from-[#FFF0EC]/70 via-white to-white p-8 sm:p-12 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center">
            <div className="lg:col-span-8">
              <span className="rounded-md bg-[#FF5830] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                University Accredited
              </span>
              <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#101010] sm:text-3xl">
                College 6-Month &amp; 6-Week Industrial Training &amp; Internships
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-[#52545A] sm:text-sm">
                Mandatory for B.Tech, BCA, MCA &amp; Polytechnic final year students. Includes project synopsis approval, live GitHub repository mentorship, project synopsis reports, and university viva preparation with an ISO 9001:2015 completion certificate.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 text-xs text-[#101010]">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Live Capstone Project
                </div>
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> College Project Synopsis
                </div>
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Official Internship Letter
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 lg:col-span-4 lg:mt-0">
              <button
                type="button"
                onClick={() => scrollToInquiry("College 6-Month Industrial Training & Internship")}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF5830] px-6 py-3 text-xs font-bold text-white transition hover:bg-[#e04820]"
              >
                Enroll in College Internship <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="https://wa.me/919876543210?text=Hi%20Netcoder,%20I%20am%20looking%20for%206-month%20industrial%20training%20for%20my%20college"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D1D5DB] bg-white px-6 py-3 text-xs font-bold text-[#101010] hover:bg-[#F7F7F8]"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" /> WhatsApp Admissions Desk
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Lead Inquiry Form */}
      <div ref={inquiryRef}>
        <LeadInquirySection selectedCourse={selectedTrackForInquiry} />
      </div>

      {/* Public Footer */}
      <PublicFooter />
    </div>
  );
}
