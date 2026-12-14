"use client";

import React, { useState } from "react";
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  Mail,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";

export function LeadInquirySection({
  selectedCourse,
  id = "inquiry",
}: {
  selectedCourse?: string;
  id?: string;
}) {
  const { notify } = useToast();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    city: "",
    course_interest: selectedCourse || "Full-Stack Web Engineering",
    batch_preference: "Weekend Intensive (Sat & Sun)",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const coursesList = [
    "Full-Stack Web Engineering (Next.js, React, Node)",
    "Python, AI & Data Science (PyTorch & ML)",
    "Cloud Architecture & DevOps (AWS, Docker, K8s)",
    "Enterprise Java & Spring Boot Microservices",
    "Modern MERN Stack Mastery",
    "Mobile App Development (React Native & Flutter)",
    "College 6-Month Industrial Training & Internship",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await apiFetch<{ message: string }>("/catalog/inquire", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || null,
          city: form.city.trim() || null,
          course_interest: form.course_interest,
          notes: `Batch Preference: ${form.batch_preference}. Notes: ${form.notes.trim()}`,
        }),
      });

      setSubmitted(true);
      notify("success", "Inquiry Received!", "Our senior tech counselor will connect with you within 2 business hours.");
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Unable to submit inquiry. Please call our admissions desk.";
      setError(msg);
      notify("error", "Submission Failed", msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id={id} className="relative scroll-mt-20 border-t border-[#E5E7EB] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-[#E5E7EB] bg-gradient-to-br from-[#FAFAFA] via-white to-[#FFF0EC]/40 p-8 shadow-sm sm:p-12 lg:grid lg:grid-cols-12 lg:gap-12">
          {/* Left Counseling Pitch (5 cols) */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FF5830]/30 bg-[#FFF0EC] px-3 py-1 text-xs font-bold text-[#FF5830]">
                <Sparkles className="h-3.5 w-3.5" /> Book Free Career Counseling
              </div>

              <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#101010] sm:text-3xl">
                Ready to Accelerate Your Tech Career?
              </h2>

              <p className="mt-3 text-xs leading-relaxed text-[#52545A] sm:text-sm">
                Get a personalized learning roadmap from our senior engineering mentors. We will review your background, evaluate prerequisites, and help you select the ideal training cohort.
              </p>

              <div className="mt-6 space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[#FFF0EC] text-[#FF5830]">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#101010]">1-on-1 Profile Evaluation</p>
                    <p className="text-[11px] text-[#7B7E87]">Understand high-paying roles suited for your current skills.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[#FFF0EC] text-[#FF5830]">
                    <Download className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#101010]">Instant Curriculum &amp; Project Brochure</p>
                    <p className="text-[11px] text-[#7B7E87]">Delivered straight to your WhatsApp and Email.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[#FFF0EC] text-[#FF5830]">
                    <Award className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#101010]">100% Placement Assurance Cell</p>
                    <p className="text-[11px] text-[#7B7E87]">Resume optimization, live mock interviews &amp; hiring partner referrals.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Contact Info */}
            <div className="mt-8 rounded-2xl border border-[#E5E7EB] bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7B7E87]">Direct Helpline</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 font-bold text-[#101010]">
                  <Phone className="h-3.5 w-3.5 text-[#FF5830]" /> +91 98765 43210
                </div>
                <a
                  href="https://wa.me/919876543210?text=Hi%20Netcoder%20Admissions"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 font-bold text-emerald-700 hover:underline"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Chat on WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Right Lead Inquiry Form (7 cols) */}
          <div className="mt-8 lg:col-span-7 lg:mt-0">
            {submitted ? (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-xl font-bold text-[#101010]">Counseling Request Received!</h3>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-[#52545A]">
                  Thank you, <strong>{form.name}</strong>. Our admissions counselor will connect with you via phone/WhatsApp within 2 hours with the syllabus brochure and upcoming batch details.
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setForm({
                        name: "",
                        phone: "",
                        email: "",
                        city: "",
                        course_interest: selectedCourse || "Full-Stack Web Engineering",
                        batch_preference: "Weekend Intensive (Sat & Sun)",
                        notes: "",
                      });
                    }}
                    className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#101010] hover:bg-[#F7F7F8]"
                  >
                    Submit Another Inquiry
                  </button>
                  <a
                    href="https://wa.me/919876543210?text=Hi%20Netcoder,%20I%20just%20submitted%20an%20inquiry%20for%20counseling."
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Instant WhatsApp Connect
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm sm:p-8">
                <div className="border-b border-[#F0F1F3] pb-4">
                  <h3 className="text-base font-bold text-[#101010]">Student Inquiry &amp; Brochure Request</h3>
                  <p className="mt-0.5 text-xs text-[#7B7E87]">
                    Fill out the form below. Zero spam; purely educational guidance.
                  </p>
                </div>

                {error && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {error}
                  </div>
                )}

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#101010]">
                      Full Name <span className="text-[#FF5830]">*</span>
                    </label>
                    <input
                      required
                      type="text"
                      placeholder="e.g. Rahul Sharma"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#101010] outline-none transition focus:border-[#FF5830] focus:ring-1 focus:ring-[#FF5830]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#101010]">
                      WhatsApp / Mobile <span className="text-[#FF5830]">*</span>
                    </label>
                    <input
                      required
                      type="tel"
                      placeholder="e.g. +91 98765 43210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#101010] outline-none transition focus:border-[#FF5830] focus:ring-1 focus:ring-[#FF5830]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#101010]">
                      Email Address <span className="text-[11px] text-[#7B7E87]">(for syllabus PDF)</span>
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. rahul@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#101010] outline-none transition focus:border-[#FF5830] focus:ring-1 focus:ring-[#FF5830]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#101010]">City / State</label>
                    <input
                      type="text"
                      placeholder="e.g. Delhi / Bangalore / Remote"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#101010] outline-none transition focus:border-[#FF5830] focus:ring-1 focus:ring-[#FF5830]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#101010]">
                      Interested Training Track <span className="text-[#FF5830]">*</span>
                    </label>
                    <select
                      value={form.course_interest}
                      onChange={(e) => setForm({ ...form, course_interest: e.target.value })}
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#101010] outline-none transition focus:border-[#FF5830] focus:ring-1 focus:ring-[#FF5830]"
                    >
                      {coursesList.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#101010]">Batch Timing Preference</label>
                    <select
                      value={form.batch_preference}
                      onChange={(e) => setForm({ ...form, batch_preference: e.target.value })}
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#101010] outline-none transition focus:border-[#FF5830] focus:ring-1 focus:ring-[#FF5830]"
                    >
                      <option value="Weekend Intensive (Sat & Sun)">Weekend Intensive (Sat &amp; Sun — Working Pros)</option>
                      <option value="Weekday Regular (Mon - Thu)">Weekday Regular (Mon - Thu — Full Time)</option>
                      <option value="Fast Track 1-on-1 Mentorship">Fast Track 1-on-1 Mentorship</option>
                      <option value="College 6-Month Industrial Training">College 6-Month Industrial Training &amp; Project</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#101010]">
                      Questions or Current Background <span className="text-[11px] text-[#7B7E87]">(optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Final year B.Tech student looking for placement guidance in React & Node.js"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#101010] outline-none transition focus:border-[#FF5830] focus:ring-1 focus:ring-[#FF5830]"
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#7B7E87]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Free brochure &amp; trial class link sent instantly.
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#FF5830] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#e04820] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" /> Book Free Counseling &amp; Syllabus
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
