"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Database,
  Download,
  Layers,
  Server,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";

export interface TrainingTrack {
  id: string;
  title: string;
  subtitle: string;
  category: "fullstack" | "ai" | "devops" | "java" | "mobile";
  badge: string;
  duration: string;
  hours: string;
  level: string;
  projectsCount: number;
  highlightTech: string[];
  description: string;
  modules: Array<{
    week: string;
    title: string;
    topics: string[];
    labProject: string;
  }>;
  capstoneProject: {
    title: string;
    description: string;
    deliverables: string[];
  };
  suitableFor: string;
}

export const TRAINING_TRACKS_DATA: TrainingTrack[] = [
  {
    id: "fullstack",
    title: "Full-Stack Web Engineering",
    subtitle: "Modern Next.js 15, React 19, TypeScript, Node.js & PostgreSQL",
    category: "fullstack",
    badge: "Flagship Cohort",
    duration: "16 Weeks (4 Months)",
    hours: "180+ Live Coding Hours",
    level: "Beginner to Advanced",
    projectsCount: 6,
    highlightTech: ["React 19", "Next.js 15", "TypeScript", "Node.js", "PostgreSQL", "Prisma", "Docker", "Tailwind CSS"],
    description: "Go from fundamental JavaScript to architecting enterprise-scale full-stack applications with SSR, ISR, Redis caching, microservices, and automated testing.",
    modules: [
      {
        week: "Weeks 1–3",
        title: "Advanced TypeScript & Modern Frontend Architecture",
        topics: ["TypeScript Generics & Types", "React 19 Hooks & Server Components", "Tailwind CSS & Component Systems", "Zustand & TanStack Query State"],
        labProject: "Interactive Multi-Tenant SaaS Workspace UI with Dark Mode",
      },
      {
        week: "Weeks 4–7",
        title: "Enterprise Backend APIs & Database Modeling",
        topics: ["Node.js & Express / NestJS Architecture", "PostgreSQL Relational Schema Design", "Prisma ORM & Connection Pooling", "JWT, OAuth2 & Role-Based RBAC"],
        labProject: "Secure RESTful Banking & Financial Ledger Microservice",
      },
      {
        week: "Weeks 8–11",
        title: "Next.js Full-Stack Mastery & Real-Time Comms",
        topics: ["App Router & Server Actions", "WebSockets & Socket.io Live Events", "Redis In-Memory Caching & Rate Limiting", "Stripe & Razorpay Payment Integration"],
        labProject: "Real-Time Collaborative Code Editor & Chat Platform",
      },
      {
        week: "Weeks 12–16",
        title: "Production Deployment, CI/CD & Capstone",
        topics: ["Docker Containerization", "AWS EC2, S3 & Cloudflare CDN", "GitHub Actions CI/CD Pipeline", "Production Monitoring & Performance Profiling"],
        labProject: "Production-Deployed Capstone with 99.9% Uptime",
      },
    ],
    capstoneProject: {
      title: "Enterprise B2B Cloud Collaboration & Resource Management Platform",
      description: "A production-grade multi-tenant SaaS application supporting live team chat, RBAC, automated billing, file storage, and analytics dashboards.",
      deliverables: ["Full GitHub Repository with CI/CD", "Live Deployed Production URL", "Automated Jest & Cypress Test Suite", "Architectural System Design Document"],
    },
    suitableFor: "College Graduates, Aspiring Software Engineers, Frontend Devs upgrading to Full-Stack.",
  },
  {
    id: "python-ai",
    title: "Python, AI & Data Science",
    subtitle: "Python 3.12, PyTorch, LLMs, GenAI, Machine Learning & FastAPI",
    category: "ai",
    badge: "High Demand",
    duration: "18 Weeks (4.5 Months)",
    hours: "200+ Live Coding Hours",
    level: "Intermediate to Pro",
    projectsCount: 7,
    highlightTech: ["Python 3.12", "PyTorch", "LangChain", "FastAPI", "Pandas", "Scikit-Learn", "HuggingFace", "Vector DBs"],
    description: "Master modern AI engineering: predictive modeling, neural networks, retrieval-augmented generation (RAG) with LangChain, and production API serving.",
    modules: [
      {
        week: "Weeks 1–4",
        title: "Python Mastery & Exploratory Data Analysis",
        topics: ["Python OOP, Generators & Concurrency", "NumPy & Vectorized Math", "Pandas Data Cleaning & Aggregation", "Matplotlib & Seaborn Visualizations"],
        labProject: "Automated Stock Market & Financial Trends Analyzer",
      },
      {
        week: "Weeks 5–9",
        title: "Supervised & Unsupervised Machine Learning",
        topics: ["Regression & Classification Algorithms", "Decision Trees & XGBoost Ensembles", "K-Means Clustering & PCA", "Model Evaluation (ROC-AUC, F1-Score)"],
        labProject: "End-to-End Customer Churn & Fraud Detection System",
      },
      {
        week: "Weeks 10–14",
        title: "Deep Learning & Generative AI (LLMs & RAG)",
        topics: ["PyTorch Neural Network Training", "Transformers & HuggingFace Models", "LangChain & LlamaIndex Pipelines", "Vector Databases (ChromaDB, Pinecone)"],
        labProject: "Domain-Specific AI Document Question-Answering Bot",
      },
      {
        week: "Weeks 15–18",
        title: "FastAPI Model Serving & MLOps Deployment",
        topics: ["High-Performance Async FastAPI APIs", "Dockerizing Machine Learning Models", "Model Versioning with MLflow", "AWS SageMaker & Serverless Deployment"],
        labProject: "Production GenAI API with Semantic Search & Caching",
      },
    ],
    capstoneProject: {
      title: "Intelligent Healthcare Diagnostic & RAG Medical Assistant",
      description: "An AI system analyzing patient records, providing instant diagnostic suggestions using medical LLMs, with zero hallucination via verified vector retrieval.",
      deliverables: ["Trained PyTorch Model Weights", "FastAPI Async Inference Gateway", "Streamlit / React Interactive Frontend", "Model Drift Monitoring Dashboard"],
    },
    suitableFor: "Data Analysts, Python Developers, Engineers looking to transition into AI/ML.",
  },
  {
    id: "devops",
    title: "Cloud Architecture & DevOps",
    subtitle: "AWS, Docker, Kubernetes, Terraform, GitHub Actions & Prometheus",
    category: "devops",
    badge: "Enterprise",
    duration: "14 Weeks (3.5 Months)",
    hours: "160+ Hands-on Lab Hours",
    level: "Intermediate to Advanced",
    projectsCount: 5,
    highlightTech: ["AWS", "Docker", "Kubernetes", "Terraform", "GitHub Actions", "Prometheus", "Grafana", "Linux"],
    description: "Automate infrastructure, build zero-downtime blue/green deployment pipelines, and orchestrate containerized microservices at scale.",
    modules: [
      {
        week: "Weeks 1–3",
        title: "Linux Administration & Cloud Core (AWS)",
        topics: ["Linux Shell Scripting & Automation", "AWS VPC, Subnets & Route Tables", "EC2, Auto-Scaling & Load Balancers", "IAM Policies & Least-Privilege Security"],
        labProject: "High-Availability Multi-AZ Web Infrastructure on AWS",
      },
      {
        week: "Weeks 4–7",
        title: "Containerization & Kubernetes Orchestration",
        topics: ["Docker Multi-Stage Builds & Optimization", "Kubernetes Pods, Services & Ingress", "StatefulSets & Persistent Volumes", "Helm Charts for Package Management"],
        labProject: "Multi-Microservice Kubernetes Cluster with Auto-Scaling",
      },
      {
        week: "Weeks 8–11",
        title: "Infrastructure as Code (Terraform) & CI/CD",
        topics: ["Terraform Modules & State Management", "GitHub Actions Automated Pipelines", "ArgoCD GitOps Deployment", "Zero-Downtime Rolling & Canary Releases"],
        labProject: "100% Automated GitOps Pipeline from Commit to Kube Cluster",
      },
      {
        week: "Weeks 12–14",
        title: "Site Reliability (SRE) & Observability",
        topics: ["Prometheus Metrics Scraping", "Grafana Production Dashboards", "ELK / Loki Centralized Log Stacks", "Incident Management & Alerting"],
        labProject: "Production Observability Stack with Automated SLA Alerts",
      },
    ],
    capstoneProject: {
      title: "Enterprise Multi-Region Kubernetes Infrastructure with GitOps",
      description: "Complete Terraform-provisioned AWS EKS cluster running microservices with automated ArgoCD deployments, SSL termination, and Grafana monitoring.",
      deliverables: ["Reusable Terraform Modules", "CI/CD Pipeline Configurations", "Security Hardening Audit Report", "Disaster Recovery & Backup Playbook"],
    },
    suitableFor: "System Admins, Backend Developers, Operations Engineers seeking DevOps roles.",
  },
  {
    id: "java",
    title: "Java Enterprise & Spring Boot Microservices",
    subtitle: "Core Java 21, Spring Boot 3, Spring Cloud, Kafka & Docker",
    category: "java",
    badge: "High Stability",
    duration: "16 Weeks (4 Months)",
    hours: "180+ Live Coding Hours",
    level: "Beginner to Advanced",
    projectsCount: 6,
    highlightTech: ["Java 21", "Spring Boot 3", "Spring Cloud", "Kafka", "Hibernate", "PostgreSQL", "Docker", "JUnit 5"],
    description: "Learn the backbone of enterprise banking and Fortune 500 tech stacks: modern Java 21 features, event-driven architectures with Apache Kafka, and Spring Cloud microservices.",
    modules: [
      {
        week: "Weeks 1–4",
        title: "Modern Core Java 21 & OOP Fundamentals",
        topics: ["Java 21 Virtual Threads & Records", "Collections Framework & Generics", "Stream API & Functional Interfaces", "Concurrency & Multithreading"],
        labProject: "High-Throughput Multithreaded Order Processing Engine",
      },
      {
        week: "Weeks 5–8",
        title: "Spring Boot 3 REST APIs & Data JPA",
        topics: ["Spring Boot Auto-configuration & Dependency Injection", "Spring Data JPA & Hibernate Optimizations", "Spring Security 6 with JWT & OAuth2", "Database Migrations with Flyway"],
        labProject: "Enterprise E-Commerce Product & Inventory Service",
      },
      {
        week: "Weeks 9–12",
        title: "Event-Driven Microservices with Apache Kafka",
        topics: ["Spring Cloud Config & Eureka Discovery", "Kafka Producers, Consumers & Partitions", "API Gateway Routing & Resilience4j Circuit Breakers", "Distributed Transactions (Saga Pattern)"],
        labProject: "Decoupled Event-Driven Payment & Notification Bus",
      },
      {
        week: "Weeks 13–16",
        title: "Containerization, Testing & Deployment",
        topics: ["TestContainers & JUnit 5 Integration Testing", "Dockerizing Spring Boot Applications", "Kubernetes Deployment on Cloud", "SonarQube Code Quality & Security"],
        labProject: "Full Microservice Suite with Automated CI/CD",
      },
    ],
    capstoneProject: {
      title: "FinTech Banking & Transaction Processing Microservices Platform",
      description: "A resilient distributed system handling high-concurrency ledger operations, fraud checks via Kafka events, and complete circuit-breaker fault tolerance.",
      deliverables: ["Microservices Architecture Source Code", "Distributed Tracing with Zipkin", "Comprehensive JUnit Test Reports", "Docker Compose Orchestration"],
    },
    suitableFor: "B.Tech/MCA Students, Java Developers aiming for Tier-1 Product & Banking firms.",
  },
  {
    id: "mobile",
    title: "Cross-Platform Mobile App Development",
    subtitle: "React Native, Expo, Flutter, Firebase & App Store Deployment",
    category: "mobile",
    badge: "Creative & Fast",
    duration: "12 Weeks (3 Months)",
    hours: "140+ Hands-on Lab Hours",
    level: "Beginner to Intermediate",
    projectsCount: 5,
    highlightTech: ["React Native", "Expo", "TypeScript", "Flutter", "Firebase", "Redux Toolkit", "Native APIs"],
    description: "Build silky smooth 60fps iOS and Android applications with a single codebase. Learn camera, push notifications, offline storage, and App Store publishing.",
    modules: [
      {
        week: "Weeks 1–3",
        title: "React Native & Expo Ecosystem",
        topics: ["Core Components & Flexbox Layouts", "Expo Router & File-based Navigation", "Touch Interactions & Gestures", "Custom Animations with Reanimated"],
        labProject: "FinTech Expense Tracker & Budgeting Mobile App",
      },
      {
        week: "Weeks 4–6",
        title: "Device APIs & Native Hardware Integration",
        topics: ["Camera, Media Library & Audio Access", "Geolocation, Background Tasks & Maps", "Biometric Authentication (FaceID/Fingerprint)", "Push Notifications with Expo & FCM"],
        labProject: "On-Demand Food Delivery Mobile Client with Live Map Tracking",
      },
      {
        week: "Weeks 7–9",
        title: "Offline-First Storage & Real-Time Sync",
        topics: ["SQLite & WatermelonDB for Local Cache", "Firebase Firestore & Realtime DB", "Redux Toolkit / Zustand Persistent State", "Network Resiliency & Retry Queues"],
        labProject: "Real-Time Social Media & Story Sharing Mobile App",
      },
      {
        week: "Weeks 10–12",
        title: "App Store & Google Play Publishing",
        topics: ["App Signing, Certificates & Profiles", "EAS Build & Over-The-Air (OTA) Updates", "App Performance Optimization", "App Store Guidelines & Review Approval"],
        labProject: "Live App Submitted to Google Play Store & TestFlight",
      },
    ],
    capstoneProject: {
      title: "Complete E-Commerce & Marketplace Mobile Application",
      description: "A production mobile app featuring catalog search, payment gateway checkout, order status notifications, and customer reviews.",
      deliverables: ["Cross-platform React Native / Expo Codebase", "Deployable APK / IPA Builds", "Firebase Cloud Function Backends", "App Store Submission Checklist"],
    },
    suitableFor: "Frontend Developers, App Enthusiasts, Startup Founders building mobile MVPs.",
  },
];

export function TrainingTracksSection({ onSelectTrack }: { onSelectTrack?: (track: TrainingTrack) => void }) {
  const [selectedId, setSelectedId] = useState<string>("fullstack");
  const activeTrack = TRAINING_TRACKS_DATA.find((t) => t.id === selectedId) || TRAINING_TRACKS_DATA[0];

  return (
    <section id="tuning" className="scroll-mt-20 border-t border-[#E5E7EB] bg-[#FAFAFA] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FF5830]/30 bg-[#FFF0EC] px-3.5 py-1 text-xs font-bold text-[#FF5830]">
            <Sparkles className="h-3.5 w-3.5" /> Interactive Syllabus Tuning &amp; Curriculum
          </div>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#101010] sm:text-4xl">
            Tune Your Engineering Training Roadmap
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-xs leading-relaxed text-[#52545A] sm:text-sm">
            Select an engineering track below to inspect module-by-module topics, hands-on lab projects, duration, prerequisites, and capstone deliverables.
          </p>
        </div>

        {/* Track Selector Tabs */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
          {TRAINING_TRACKS_DATA.map((t) => {
            const isSelected = t.id === selectedId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                  isSelected
                    ? "bg-[#101010] text-white shadow-md ring-2 ring-[#FF5830]"
                    : "border border-[#E5E7EB] bg-white text-[#52545A] hover:border-[#D1D5DB] hover:text-[#101010]"
                }`}
              >
                <span>{t.title}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    isSelected ? "bg-[#FF5830] text-white" : "bg-[#F3F4F6] text-[#7B7E87]"
                  }`}
                >
                  {t.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Track Deep Dive Showcase */}
        <div className="mt-8 overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-sm">
          {/* Header Banner */}
          <div className="border-b border-[#E5E7EB] bg-gradient-to-r from-[#101010] via-[#1A1A1E] to-[#25252A] p-6 text-white sm:p-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#FF5830] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {activeTrack.badge}
                  </span>
                  <span className="text-xs text-gray-400">•</span>
                  <span className="text-xs text-gray-300">{activeTrack.level}</span>
                </div>
                <h3 className="mt-2 text-xl font-extrabold sm:text-2xl">{activeTrack.title}</h3>
                <p className="mt-1 text-xs text-gray-300">{activeTrack.subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#inquiry"
                  onClick={() => onSelectTrack?.(activeTrack)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5830] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#e04820]"
                >
                  Apply for this Track <ArrowRight className="h-3.5 w-3.5" />
                </a>
                <Link
                  href="/training"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20"
                >
                  <BookOpen className="h-3.5 w-3.5" /> View All Programs
                </Link>
              </div>
            </div>

            {/* Quick Metrics Strip */}
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400">Duration</p>
                <p className="mt-0.5 text-xs font-bold text-white">{activeTrack.duration}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400">Practical Hours</p>
                <p className="mt-0.5 text-xs font-bold text-white">{activeTrack.hours}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400">Projects Built</p>
                <p className="mt-0.5 text-xs font-bold text-white">{activeTrack.projectsCount} Industry Projects</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400">Placement Support</p>
                <p className="mt-0.5 text-xs font-bold text-emerald-400">100% Dedicated Cell</p>
              </div>
            </div>
          </div>

          {/* Body Content */}
          <div className="p-6 sm:p-8">
            {/* Tech Badges */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-[#101010]">Key Technologies:</span>
              {activeTrack.highlightTech.map((t) => (
                <span
                  key={t}
                  className="rounded-lg border border-[#E5E7EB] bg-[#F7F7F8] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#101010]"
                >
                  {t}
                </span>
              ))}
            </div>

            {/* Modules Grid */}
            <div className="mt-8">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7B7E87]">
                Curriculum Progression &amp; Lab Projects
              </h4>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {activeTrack.modules.map((m, idx) => (
                  <div
                    key={m.week}
                    className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-5 transition hover:border-[#FF5830]/40 hover:bg-white"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-md bg-[#FFF0EC] px-2 py-0.5 text-[10px] font-bold text-[#FF5830]">
                          {m.week}
                        </span>
                        <span className="text-[11px] font-semibold text-[#7B7E87]">Phase 0{idx + 1}</span>
                      </div>

                      <h5 className="mt-2.5 text-sm font-bold text-[#101010]">{m.title}</h5>

                      <ul className="mt-3 space-y-1.5">
                        {m.topics.map((tp) => (
                          <li key={tp} className="flex items-start gap-2 text-xs text-[#52545A]">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
                            <span>{tp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 border-t border-[#E5E7EB] pt-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#7B7E87]">
                        Hands-on Lab Deliverable:
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#101010]">
                        ⚡ {m.labProject}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Capstone Project Showcase Box */}
            <div className="mt-8 rounded-2xl border border-[#FFE5D7] bg-[#FFF0EC]/50 p-6">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF5830] text-white">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5830]">
                    Portfolio Capstone Project
                  </span>
                  <h5 className="text-base font-extrabold text-[#101010]">{activeTrack.capstoneProject.title}</h5>
                </div>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#52545A]">
                {activeTrack.capstoneProject.description}
              </p>

              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {activeTrack.capstoneProject.deliverables.map((d) => (
                  <div key={d} className="rounded-lg bg-white p-2.5 text-xs font-semibold text-[#101010] shadow-2xs">
                    ✓ {d}
                  </div>
                ))}
              </div>
            </div>

            {/* Target Audience Note & CTA */}
            <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] p-4 sm:flex-row">
              <div className="text-xs text-[#52545A]">
                <strong className="text-[#101010]">Ideal for:</strong> {activeTrack.suitableFor}
              </div>

              <a
                href="#inquiry"
                onClick={() => onSelectTrack?.(activeTrack)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#101010] px-4 py-2 text-xs font-bold text-white hover:bg-black"
              >
                Enroll in {activeTrack.title} <ArrowRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
