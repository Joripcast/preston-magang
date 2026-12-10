"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FileSignature,
  GripVertical,
  KanbanSquare,
  Lock,
  Moon,
  Palette,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  XCircle,
} from "lucide-react";
import { getContrastTextColor } from "@/lib/color-contrast";

interface InitialUser {
  fullName: string;
  role: string;
  email: string;
}

type HeroTab = "pipeline" | "kanban" | "analytics";
type SimStage = 1 | 2 | 3 | 4 | 5; // 1=Input, 2=Interview Lolos, 3=OL Approved, 4=Contract Locked, 5=Signed
type SimTaskStatus = "PENDING_VALIDATION" | "TODO" | "IN_PROGRESS" | "DONE";

interface SimTask {
  id: string;
  code: string;
  title: string;
  category: string;
  colorHex: string;
  assignee: string;
  status: SimTaskStatus;
  isAdHoc: boolean;
}

const INITIAL_SIM_TASKS: SimTask[] = [
  {
    id: "t1",
    code: "TSK-2026-0001",
    title: "Integrasi Komponen Tabel Analitik HC",
    category: "Frontend",
    colorHex: "#088491",
    assignee: "Aulia Rahmawati",
    status: "IN_PROGRESS",
    isAdHoc: false,
  },
  {
    id: "t2",
    code: "TSK-2026-0002",
    title: "Audit Aksesibilitas Kontras Warna WCAG",
    category: "UI/UX",
    colorHex: "#0D9488",
    assignee: "Aulia Rahmawati",
    status: "TODO",
    isAdHoc: false,
  },
  {
    id: "t3",
    code: "TSK-2026-0003",
    title: "Ekspor Rekap Harian Operasional Fleet",
    category: "Lintas Divisi",
    colorHex: "#F68400",
    assignee: "Aulia Rahmawati",
    status: "PENDING_VALIDATION",
    isAdHoc: true,
  },
];

const HEX_SWATCHES = ["#088491", "#0D9488", "#F68400", "#7C3AED", "#FEF08A", "#0F172A"];

const ROLE_CARDS = [
  {
    role: "HRD",
    label: "Staff HC",
    summary: "Input data kandidat 1x, putuskan interview, buat draf penawaran & kontrak, serta verifikasi tanda tangan.",
    modules: ["Kandidat & Interview", "Offering Letter", "Kontrak Magang", "Analitik HC", "Kanban & Tugas"],
  },
  {
    role: "HR_MANAGER",
    label: "Head HC",
    summary: "Meninjau dan menyetujui dokumen penawaran & kontrak (otomatis mengunci edit), serta memantau SLA tim.",
    modules: ["Offering Letter", "Kontrak Magang", "Analitik HC", "Kanban & Tugas"],
  },
  {
    role: "MENTOR",
    label: "Tech Mentor",
    summary: "Mengelola tugas pemagang binaan, mengkustomisasi warna HEX, dan menyetujui/menolak tugas Ad-Hoc.",
    modules: ["Kanban & Tugas", "Pemagang Binaan", "Validasi Ad-Hoc"],
  },
  {
    role: "INTERN",
    label: "Pemagang",
    summary: "Mengunduh penawaran & kontrak pribadi, mengunggah dokumen bertanda tangan, dan menggeser progres tugas.",
    modules: ["Portal Pemagang", "Kanban & Tugas Pribadi"],
  },
  {
    role: "EMPLOYEE",
    label: "Staff Lintas Divisi",
    summary: "Mengajukan permintaan tugas Ad-Hoc ke papan pemagang dan memantau status persetujuan mentor.",
    modules: ["Ajukan Tugas Ad-Hoc", "Pantau Status Validasi"],
  },
  {
    role: "ADMIN",
    label: "IT Admin",
    summary: "Mengelola akun pengguna & peran akses, mengatur jalur program magang, dan memeriksa log audit sistem.",
    modules: ["Administrasi Sistem", "Jalur Program", "Log Audit Outbox"],
  },
] as const;

function getWorkspaceHref(role?: string) {
  switch (role) {
    case "INTERN":
      return "/intern";
    case "MENTOR":
      return "/mentor";
    case "EMPLOYEE":
      return "/tasks";
    case "ADMIN":
      return "/admin";
    case "HR_MANAGER":
      return "/analytics";
    default:
      return "/candidates";
  }
}

export function PrestonHomepage({ initialUser }: { initialUser: InitialUser | null }) {
  const [darkMode, setDarkMode] = useState(false);
  const [heroTab, setHeroTab] = useState<HeroTab>("pipeline");

  // Section 2: Pipeline simulator state
  const [candidateMode, setCandidateMode] = useState<"PASS" | "FAIL">("PASS");
  const [simStage, setSimStage] = useState<SimStage>(3);
  const [auditLogs, setAuditLogs] = useState<string[]>([
    "INTERVIEW_DECIDED · Aulia Rahmawati → Diterima",
    "OL_ISSUED · Draf Offering Letter dibuat otomatis dari data kandidat",
    "OL_APPROVED · Disetujui Head HC (Siap tanda tangan)",
  ]);

  // Section 3: Kanban & HEX simulator state
  const [simTasks, setSimTasks] = useState<SimTask[]>(INITIAL_SIM_TASKS);
  const [selectedHex, setSelectedHex] = useState("#088491");
  const [polosanMode, setPolosanMode] = useState(false);
  const [gateNotice, setGateNotice] = useState<string | null>(null);
  const [draggedSimId, setDraggedSimId] = useState<string | null>(null);
  const [dragOverSimCol, setDragOverSimCol] = useState<SimTaskStatus | null>(null);
  const [simKanbanRole, setSimKanbanRole] = useState<"INTERN" | "MENTOR">("MENTOR");

  // Section 4: RBAC role preview state
  const [activeRole, setActiveRole] = useState<string>("HRD");

  useEffect(() => {
    const saved = localStorage.getItem("preston_theme");
    if (saved === "dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  function toggleTheme() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("preston_theme", next ? "dark" : "light");
  }

  function advancePipeline() {
    if (candidateMode === "FAIL") return;
    if (simStage >= 5) return;
    const next = (simStage + 1) as SimStage;
    setSimStage(next);
    const events: Record<SimStage, string> = {
      1: "CANDIDATE_CREATED · Data kandidat diinput satu kali",
      2: "INTERVIEW_DECIDED · Kandidat dinyatakan Diterima",
      3: "OL_APPROVED · Offering Letter disetujui & siap TTD",
      4: "CONTRACT_LOCKED · Kontrak Magang terkunci permanen (Anti-Manipulasi)",
      5: "CONTRACT_SIGNED · Dokumen bertanda tangan terverifikasi & diarsipkan",
    };
    setAuditLogs((cur) => [events[next], ...cur].slice(0, 5));
  }

  function resetPipeline(mode: "PASS" | "FAIL") {
    setCandidateMode(mode);
    if (mode === "FAIL") {
      setSimStage(2);
      setAuditLogs([
        "BLOCKED_422 · Kandidat Tidak Lolos diblokir otomatis dari penerbitan Offering Letter",
        "INTERVIEW_DECIDED · Intan Maharani → Tidak Lolos",
      ]);
    } else {
      setSimStage(3);
      setAuditLogs([
        "OL_APPROVED · Disetujui Head HC (Siap tanda tangan)",
        "OL_ISSUED · Draf Offering Letter dibuat otomatis dari data kandidat",
        "INTERVIEW_DECIDED · Aulia Rahmawati → Diterima",
      ]);
    }
  }

  function moveSimTask(id: string, target: SimTaskStatus) {
    setGateNotice(null);
    const found = simTasks.find((t) => t.id === id);
    if (!found) return;
    if (found.status === "PENDING_VALIDATION") {
      if (simKanbanRole === "MENTOR" && target === "TODO") {
        setSimTasks((cur) =>
          cur.map((t) => (t.id === id ? { ...t, status: "TODO" } : t))
        );
        return;
      }
      setGateNotice(
        simKanbanRole === "INTERN"
          ? "Diblokir Gerbang Mentor: Sebagai Pemagang, tugas Ad-Hoc harus disetujui Mentor terlebih dahulu."
          : "Validasi Mentor: Klik 'Setujui' (atau seret ke kolom To Do) untuk mengaktifkan tugas Ad-Hoc ini."
      );
      return;
    }
    if (simKanbanRole === "INTERN" && target === "DONE") {
      setGateNotice(
        "Dibatasi RBAC (Pemagang): Hanya Mentor atau HC yang dapat memindahkan tugas ke kolom Done."
      );
      return;
    }
    setSimTasks((cur) =>
      cur.map((t) => (t.id === id ? { ...t, status: target } : t))
    );
  }

  function approveSimAdHoc(id: string) {
    setGateNotice(null);
    setSimTasks((cur) =>
      cur.map((t) => (t.id === id ? { ...t, status: "TODO" } : t))
    );
  }

  function rejectSimAdHoc(id: string) {
    setGateNotice("Tugas Ad-Hoc ditolak oleh Mentor dengan catatan revisi.");
    setSimTasks((cur) => cur.filter((t) => t.id !== id));
  }

  function applyColorToFirstTask(hex: string) {
    if (simKanbanRole === "INTERN") {
      setGateNotice("Dibatasi RBAC (Pemagang): Hanya Mentor atau HC yang dapat mengubah warna HEX.");
      return;
    }
    setGateNotice(null);
    setSelectedHex(hex);
    setSimTasks((cur) =>
      cur.map((t) => (t.id === "t1" ? { ...t, colorHex: hex } : t))
    );
  }

  function addSimulatedAdHoc() {
    setGateNotice(null);
    if (simTasks.some((t) => t.id === "t4")) return;
    setSimTasks((cur) => [
      ...cur,
      {
        id: "t4",
        code: "TSK-2026-0004",
        title: "Siapkan Materi Presentasi Onboarding",
        category: "Operasional",
        colorHex: "#7C3AED",
        assignee: "Aulia Rahmawati",
        status: "PENDING_VALIDATION",
        isAdHoc: true,
      },
    ]);
  }

  const activeRoleInfo =
    ROLE_CARDS.find((r) => r.role === activeRole) ?? ROLE_CARDS[0];

  return (
    <div className="min-h-[100dvh] bg-[#F1F5F9] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] transition-colors">
      {/* Sticky Top Navbar (Solid, Clean) */}
      <header className="sticky top-0 z-40 bg-white dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#334155]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center shrink-0">
            <Image
              src="/images/preston-logo.png"
              alt="Preston"
              width={112}
              height={28}
              priority
              className="h-7 w-auto object-contain dark:brightness-150"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
            <a href="#apa-itu-preston" className="hover:text-[#088491] dark:hover:text-[#22D3EE] transition">
              Kegunaan
            </a>
            <a href="#workspace-preview" className="hover:text-[#088491] dark:hover:text-[#22D3EE] transition">
              Pratinjau
            </a>
            <a href="#simulasi-alur" className="hover:text-[#088491] dark:hover:text-[#22D3EE] transition">
              Alur Kontrak
            </a>
            <a href="#simulasi-kanban" className="hover:text-[#088491] dark:hover:text-[#22D3EE] transition">
              Papan Tugas
            </a>
            <a href="#hak-akses" className="hover:text-[#088491] dark:hover:text-[#22D3EE] transition">
              Siapa Saja
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-tactile inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
            >
              {darkMode ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#F68400]" />
                  <span className="hidden sm:inline">Mode Terang</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#088491]" />
                  <span className="hidden sm:inline">Mode Malam</span>
                </>
              )}
            </button>

            <Link
              href={initialUser ? getWorkspaceHref(initialUser.role) : "/login"}
              className="hidden sm:inline-flex items-center h-10 px-3 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#088491] dark:hover:text-[#22D3EE] transition"
            >
              {initialUser ? "Buka Workspace" : "Masuk Aplikasi"}
            </Link>

            <Link
              href={initialUser ? getWorkspaceHref(initialUser.role) : "/login"}
              className="btn-tactile inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74]"
            >
              Coba Demo
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* SECTION 1: HERO + AURORA BOREALIS GROUND + INTERACTIVE APP-FRAME */}
      <section
        id="workspace-preview"
        className="relative overflow-hidden"
      >
        {/* Aurora Borealis & Smoke Atmospheric Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <div
            className="animate-aurora-drift absolute -top-28 -left-24 w-[680px] h-[420px] rounded-full blur-3xl opacity-30 dark:opacity-35"
            style={{
              background:
                "radial-gradient(ellipse at center, #22D3EE 0%, #088491 45%, transparent 75%)",
            }}
          />
          <div
            className="animate-aurora-smoke absolute top-8 right-[-10%] w-[720px] h-[460px] rounded-full blur-3xl opacity-25 dark:opacity-30"
            style={{
              background:
                "radial-gradient(ellipse at center, #14B8A6 0%, #0D9488 42%, transparent 74%)",
            }}
          />
          <div
            className="animate-aurora-drift absolute top-40 left-1/3 w-[560px] h-[340px] rounded-full blur-3xl opacity-20 dark:opacity-25"
            style={{
              background:
                "radial-gradient(ellipse at center, #38BDF8 0%, #088491 50%, transparent 78%)",
            }}
          />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-[#F1F5F9] dark:to-[#0B1120]" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20 space-y-10 animate-page-enter">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] text-xs font-bold text-[#088491] dark:text-[#22D3EE]">
            <ShieldCheck className="w-4 h-4" />
            Aplikasi Pengelola Magang Tanpa Kertas &amp; Tanpa Ribet
          </div>

          <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-[#0F172A] dark:text-[#F8FAFC]">
            Kelola penerimaan, surat kontrak, dan tugas anak magang di satu tempat.
          </h1>

          <p className="text-base sm:text-lg text-[#334155] dark:text-[#CBD5E1] leading-relaxed max-w-2xl">
            Tidak perlu lagi mengetik ulang data pelamar di banyak file atau
            mengirim surat lewat chat. PRESTON membantu HRD, Mentor, dan Pemagang
            bekerja rapi dari tahap wawancara hingga selesai magang.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#apa-itu-preston"
              className="btn-tactile inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#088491] text-sm font-bold text-white hover:bg-[#066A74]"
            >
              <Sparkles className="w-4 h-4" />
              Pahami Cara Kerjanya
            </a>
            <Link
              href="/login"
              className="btn-tactile inline-flex items-center gap-2 h-11 px-6 rounded-full bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#088491]"
            >
              Masuk dengan Akun Demo
            </Link>
          </div>
        </div>

        {/* Live Interactive Dashboard App-Frame */}
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[24px] shadow-xl overflow-hidden">
          {/* App-Frame Top Bar */}
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Image
                src="/images/preston-logo.png"
                alt="Preston"
                width={80}
                height={20}
                className="h-5 w-auto object-contain dark:brightness-150"
              />
              <span className="text-xs font-mono-code font-bold text-[#334155] dark:text-[#CBD5E1]">
                / workspace-preview
              </span>
            </div>

            <div className="inline-flex rounded-full border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] p-1 gap-1">
              {(
                [
                  { id: "pipeline", label: "Kandidat & Kontrak", icon: FileSignature },
                  { id: "kanban", label: "Papan Kanban", icon: KanbanSquare },
                  { id: "analytics", label: "Analitik HC", icon: BarChart3 },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = heroTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setHeroTab(t.id)}
                    className={`btn-tactile inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-bold cursor-pointer ${
                      active
                        ? "bg-[#088491] text-white"
                        : "text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* App-Frame Body (Sidebar + Content) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
            {/* Mini Sidebar */}
            <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] dark:border-[#334155] p-4 space-y-3 bg-white dark:bg-[#0F172A]">
              <div className="flex items-center gap-3 p-3 rounded-[16px] bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155]">
                <div className="w-9 h-9 rounded-full bg-[#088491] text-white font-heading text-xs font-bold flex items-center justify-center shrink-0">
                  SW
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">Sari Wijaya</div>
                  <div className="text-[10px] font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                    STAFF HC
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {[
                  { id: "pipeline", title: "Kandidat & Kontrak", sub: "Input 1x hingga terkunci" },
                  { id: "kanban", title: "Kanban & Tugas", sub: "Oper balok & warna HEX" },
                  { id: "analytics", title: "Analitik HC", sub: "SLA & Early Warning" },
                ].map((nav) => (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setHeroTab(nav.id as HeroTab)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-[14px] border transition cursor-pointer ${
                      heroTab === nav.id
                        ? "bg-[#088491] border-[#088491] text-white"
                        : "bg-[#F8FAFC] dark:bg-[#1E293B] border-[#E2E8F0] dark:border-[#334155] text-[#1E293B] dark:text-[#E2E8F0]"
                    }`}
                  >
                    <div className="text-xs font-bold">{nav.title}</div>
                    <div
                      className={`text-[10.5px] ${
                        heroTab === nav.id ? "text-white/85" : "text-[#64748B] dark:text-[#94A3B8]"
                      }`}
                    >
                      {nav.sub}
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            {/* Mini Main Canvas */}
            <div className="lg:col-span-9 p-5 sm:p-6 bg-[#F1F5F9] dark:bg-[#0B1120]">
              {heroTab === "pipeline" ? (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[18px] p-4">
                    <div>
                      <div className="text-xs font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                        ALUR DOKUMEN OTOMATIS
                      </div>
                      <div className="font-heading text-base font-bold">
                        Aulia Rahmawati · Digital Solution
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#065F46] text-xs font-bold">
                      Data Mengalir Otomatis
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[18px] p-4 space-y-2">
                      <div className="text-[11px] font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                        1. INTERVIEW
                      </div>
                      <div className="text-sm font-bold">Keputusan Diterima</div>
                      <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                        Akun pemagang aktif otomatis &amp; siap dibuatkan penawaran.
                      </p>
                    </div>
                    <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[18px] p-4 space-y-2">
                      <div className="text-[11px] font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                        2. OFFERING LETTER
                      </div>
                      <div className="text-sm font-bold">Disetujui &amp; TTD</div>
                      <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                        Nominal uang saku &amp; jadwal terisi otomatis tanpa ketik ulang.
                      </p>
                    </div>
                    <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[18px] p-4 space-y-2">
                      <div className="text-[11px] font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                        3. KONTRAK MAGANG
                      </div>
                      <div className="text-sm font-bold flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-[#088491]" />
                        Terkunci Permanen
                      </div>
                      <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                        Setelah disetujui manajer, kontrak dikunci agar bebas manipulasi.
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {heroTab === "kanban" ? (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-[#334155] dark:text-[#CBD5E1]">
                    <GripVertical className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE]" />
                    <span>Seret untuk memindahkan balok tugas antar kolom</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(["TODO", "IN_PROGRESS", "DONE"] as const).map((col) => {
                      const isOver = dragOverSimCol === col;
                      return (
                        <div
                          key={col}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragOverSimCol(col);
                          }}
                          onDragLeave={() => setDragOverSimCol(null)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragOverSimCol(null);
                            if (draggedSimId) {
                              moveSimTask(draggedSimId, col);
                              setDraggedSimId(null);
                            }
                          }}
                          className={`rounded-[18px] border p-3.5 space-y-2.5 min-h-[220px] transition ${
                            isOver
                              ? "bg-[#ECFEFF] dark:bg-[#1E293B] border-[#088491] dark:border-[#22D3EE]"
                              : "bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155]"
                          }`}
                        >
                          <div className="text-xs font-heading font-bold uppercase tracking-wider text-[#334155] dark:text-[#CBD5E1]">
                            {col.replace("_", " ")}
                          </div>
                          {simTasks
                            .filter((t) => t.status === col)
                            .map((t) => (
                              <div
                                key={t.id}
                                draggable
                                title="Seret untuk memindahkan"
                                onDragStart={() => setDraggedSimId(t.id)}
                                className="relative overflow-hidden rounded-[14px] border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] pl-4 pr-3 py-3 space-y-1.5 cursor-grab active:cursor-grabbing hover:border-[#088491]"
                              >
                                <div
                                  className="absolute left-0 top-0 bottom-0 w-2"
                                  style={{ backgroundColor: t.colorHex }}
                                />
                                <div className="flex items-center gap-1 text-[10px] font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                                  <GripVertical className="w-3 h-3 text-[#64748B]" />
                                  {t.code}
                                </div>
                                <div className="text-xs font-bold leading-snug">
                                  {t.title}
                                </div>
                              </div>
                            ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {heroTab === "analytics" ? (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-[18px] bg-[#ECFDF5] dark:bg-[#064E3B]/35 border border-[#A7F3D0] p-4">
                      <div className="text-xs font-bold text-[#065F46] dark:text-[#6EE7B7]">
                        Kontrak Aktif (Hijau)
                      </div>
                      <div className="font-heading text-2xl font-bold text-[#065F46] dark:text-[#ECFDF5] mt-1">
                        9 Aktif
                      </div>
                    </div>
                    <div className="rounded-[18px] bg-[#FFFBEB] dark:bg-[#78350F]/30 border border-[#FDE68A] p-4">
                      <div className="text-xs font-bold text-[#92400E] dark:text-[#FCD34D]">
                        Rata-rata SLA (Kuning)
                      </div>
                      <div className="font-heading text-2xl font-bold text-[#92400E] dark:text-[#FEF3C7] mt-1">
                        2 Hari
                      </div>
                    </div>
                    <div className="rounded-[18px] bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border border-[#FECACA] p-4">
                      <div className="text-xs font-bold text-[#991B1B] dark:text-[#FCA5A5]">
                        Expiring &le;30 Hari (Merah)
                      </div>
                      <div className="font-heading text-2xl font-bold text-[#991B1B] dark:text-[#FEE2E2] mt-1">
                        2 Kontrak
                      </div>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-[#0F172A] border border-[#FECACA] dark:border-[#334155] rounded-[18px] p-4 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-[#991B1B] dark:text-[#FCA5A5]">
                        Early Warning Kontrak Berakhir
                      </div>
                      <div className="text-sm font-bold mt-0.5">
                        Aulia Rahmawati · Digital Solution
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#FEE2E2] text-[#991B1B] text-xs font-mono-code font-bold">
                      12 hari lagi
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* SECTION 1.5: PENJELASAN NON-TEKNIS UNTUK ORANG AWAM */}
      <section
        id="apa-itu-preston"
        className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14 border-t border-[#E2E8F0] dark:border-[#334155] space-y-8"
      >
        <div className="max-w-3xl space-y-2.5">
          <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-[#088491] dark:text-[#22D3EE]">
            Apa Itu PRESTON? · Penjelasan Singkat
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Dirancang agar mudah dipahami siapa saja, bukan hanya tim IT.
          </h2>
          <p className="text-sm sm:text-base text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
            Bayangkan PRESTON sebagai meja kerja bersama untuk mengurus seluruh
            perjalanan anak magang di perusahaan — mulai dari wawancara,
            pembuatan surat resmi, pembagian tugas harian, hingga arsip laporan
            akhir.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              who: "Untuk Tim HRD & Manajer",
              title: "Surat Resmi Jadi Otomatis",
              desc: "Cukup ketik biodata pelamar satu kali. Surat penawaran dan kontrak magang langsung terbuat, disetujui atasan, lalu terkunci agar tidak bisa diubah sembarangan.",
            },
            {
              who: "Untuk Mentor / Pembimbing",
              title: "Pantau Progres & Cegah Overload",
              desc: "Lihat daftar pekerjaan anak magang binaan dengan jelas. Jika ada divisi lain menitipkan tugas tambahan, Anda berhak menyetujui atau menolaknya terlebih dahulu.",
            },
            {
              who: "Untuk Pemagang",
              title: "Tahu Tugas & Kontrak Pribadi",
              desc: "Unduh surat kontrak, unggah dokumen bertanda tangan, dan geser kartu tugas sesuai progres kerja dari Belum Dikerjakan hingga Selesai.",
            },
            {
              who: "Untuk Karyawan Divisi Lain",
              title: "Titip Tugas Secara Tertib",
              desc: "Butuh bantuan pemagang? Ajukan permintaan tugas lewat aplikasi tanpa perlu bingung mencari kontak, dan pantau apakah sudah disetujui Mentornya.",
            },
          ].map((card) => (
            <div
              key={card.who}
              className="card-interactive bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[20px] p-5 space-y-2.5"
            >
              <span className="inline-block px-3 py-1 rounded-full bg-[#ECFEFF] dark:bg-[#1E293B] text-[11px] font-bold text-[#088491] dark:text-[#22D3EE]">
                {card.who}
              </span>
              <h3 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {card.title}
              </h3>
              <p className="text-xs sm:text-[13px] text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                {card.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[22px] p-5 sm:p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-4">
            Cara Kerja Sehari-hari dalam 4 Langkah Sederhana
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              [
                "1",
                "Catat Hasil Wawancara",
                "HRD memasukkan data kandidat. Jika dinyatakan diterima, akun magang otomatis aktif.",
              ],
              [
                "2",
                "Terbitkan Surat & Kontrak",
                "Tanpa mengetik ulang, sistem menyiapkan surat penawaran hingga kontrak kerja magang.",
              ],
              [
                "3",
                "Setujui & Kunci Dokumen",
                "Setelah disetujui Manajer dan ditandatangani, isi kontrak terkunci rapi sebagai arsip sah.",
              ],
              [
                "4",
                "Jalankan Tugas & Arsipkan",
                "Pemagang mengerjakan tugas di papan kerja, dipantau Mentor, lalu menyimpan laporan akhir.",
              ],
            ].map(([num, title, desc]) => (
              <div key={num} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-[#088491] text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {num}
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {title}
                  </div>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2: INTERACTIVE PIPELINE & LOCK SIMULATOR */}
      <section
        id="simulasi-alur"
        className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14 border-t border-[#E2E8F0] dark:border-[#334155] space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-[#088491] dark:text-[#22D3EE]">
              Simulasi 01 · Dari Wawancara Sampai Kontrak Sah
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold">
              Uji alur persetujuan, blokir otomatis &amp; catatan riwayat.
            </h2>
            <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
              Coba klik langkah demi langkah untuk melihat bagaimana pelamar yang lolos otomatis dibuatkan surat kontrak, sedangkan yang tidak lolos langsung terblokir.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => resetPipeline("PASS")}
              className={`btn-tactile h-10 px-4 rounded-full text-xs font-bold border cursor-pointer ${
                candidateMode === "PASS"
                  ? "bg-[#088491] border-[#088491] text-white"
                  : "bg-white dark:bg-[#0F172A] border-[#CBD5E1] dark:border-[#334155]"
              }`}
            >
              Skenario: Kandidat Diterima
            </button>
            <button
              type="button"
              onClick={() => resetPipeline("FAIL")}
              className={`btn-tactile h-10 px-4 rounded-full text-xs font-bold border cursor-pointer ${
                candidateMode === "FAIL"
                  ? "bg-[#DC2626] border-[#DC2626] text-white"
                  : "bg-white dark:bg-[#0F172A] border-[#CBD5E1] dark:border-[#334155]"
              }`}
            >
              Skenario: Tidak Lolos (Uji Blokir)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                  {candidateMode === "PASS" ? "Aulia Rahmawati" : "Intan Maharani"}
                </div>
                <h3 className="font-heading text-lg font-bold">
                  {candidateMode === "PASS"
                    ? "Tahap Dokumen Aktif"
                    : "Ditolak Saat Interview (Gatekeeper Aktif)"}
                </h3>
              </div>

              {candidateMode === "PASS" ? (
                <button
                  type="button"
                  disabled={simStage >= 5}
                  onClick={advancePipeline}
                  className="btn-tactile inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] disabled:opacity-50 cursor-pointer"
                >
                  {simStage >= 5 ? "Kontrak Selesai & Diarsipkan" : "Jalankan Langkah Berikutnya"}
                  {simStage < 5 ? <ArrowRight className="w-3.5 h-3.5" /> : null}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FEE2E2] text-[#991B1B] text-xs font-bold">
                  <XCircle className="w-4 h-4" />
                  Terblokir (422)
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {[
                { step: 1, title: "Input Data Kandidat (1x Entry)", desc: "Nama, NIK, divisi, periode & uang saku" },
                { step: 2, title: "Keputusan Interview", desc: candidateMode === "PASS" ? "Diterima — akun pemagang aktif" : "Tidak Lolos — tidak dapat lanjut ke Offering Letter" },
                { step: 3, title: "Persetujuan Offering Letter", desc: "Head HC menyetujui & kandidat mengunggah TTD" },
                { step: 4, title: "Kontrak Terkunci Permanen (LOCKED)", desc: "Akses edit ditutup untuk mencegah manipulasi" },
                { step: 5, title: "Kontrak Ditandatangani & Diarsipkan", desc: "PDF final tersimpan dengan jejak audit lengkap" },
              ].map((s) => {
                const done = candidateMode === "PASS" && simStage >= s.step;
                const blocked = candidateMode === "FAIL" && s.step > 2;
                return (
                  <div
                    key={s.step}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-[16px] border transition ${
                      done
                        ? "bg-[#ECFEFF] dark:bg-[#1E293B] border-[#A5F3FC] dark:border-[#22D3EE]/50"
                        : blocked
                          ? "bg-[#FEF2F2]/60 dark:bg-[#450A0A]/20 border-[#FECACA] dark:border-[#991B1B]/40 opacity-70"
                          : "bg-[#F8FAFC] dark:bg-[#1E293B]/60 border-[#E2E8F0] dark:border-[#334155]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono-code font-bold shrink-0 ${
                          done
                            ? "bg-[#088491] text-white"
                            : blocked
                              ? "bg-[#DC2626] text-white"
                              : "bg-[#E2E8F0] dark:bg-[#334155] text-[#334155] dark:text-[#CBD5E1]"
                        }`}
                      >
                        {done ? <CheckCircle2 className="w-4 h-4" /> : s.step}
                      </div>
                      <div>
                        <div className="text-xs font-bold">{s.title}</div>
                        <div className="text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                          {s.desc}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Audit Outbox Log */}
          <div className="lg:col-span-5 bg-[#0F172A] text-[#F8FAFC] border border-[#334155] rounded-[22px] p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono-code font-bold text-[#22D3EE]">
                  AUDIT_EVENTS OUTBOX (LIVE)
                </span>
                <button
                  type="button"
                  onClick={() => resetPipeline(candidateMode)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#CBD5E1] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
              <div className="space-y-2.5">
                {auditLogs.map((log, i) => (
                  <div
                    key={`${log}-${i}`}
                    className="rounded-[14px] bg-[#1E293B] border border-[#334155] px-3.5 py-2.5 text-xs font-mono-code leading-relaxed"
                  >
                    {log}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[14px] bg-[#1E293B] border border-[#334155] p-3.5 text-xs text-[#CBD5E1]">
              Setiap perubahan status dokumen &amp; tugas dicatat atomik ke
              PostgreSQL <code className="text-[#22D3EE]">audit_events</code>.
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE KANBAN + AD-HOC GATEKEEPER + HEX + MODE POLOSAN */}
      <section
        id="simulasi-kanban"
        className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14 border-t border-[#E2E8F0] dark:border-[#334155] space-y-8"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-[#088491] dark:text-[#22D3EE]">
              Simulasi 02 · Papan Tugas, Persetujuan Mentor &amp; Cetak Hemat Tinta
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold">
              Geser kartu tugas, beri label warna &amp; uji cetak laporan.
            </h2>
            <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
              Tarik kartu antar kolom. Jika ada titipan tugas mendadak dari divisi lain, Mentor harus menyetujuinya dulu agar beban kerja anak magang tetap adil.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-full border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] p-1 gap-1">
              <button
                type="button"
                onClick={() => {
                  setSimKanbanRole("MENTOR");
                  setGateNotice(null);
                }}
                className={`btn-tactile h-8 px-3.5 rounded-full text-xs font-bold cursor-pointer ${
                  simKanbanRole === "MENTOR"
                    ? "bg-[#088491] text-white"
                    : "text-[#334155] dark:text-[#CBD5E1]"
                }`}
              >
                Peran: Mentor
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimKanbanRole("INTERN");
                  setGateNotice(null);
                }}
                className={`btn-tactile h-8 px-3.5 rounded-full text-xs font-bold cursor-pointer ${
                  simKanbanRole === "INTERN"
                    ? "bg-[#088491] text-white"
                    : "text-[#334155] dark:text-[#CBD5E1]"
                }`}
              >
                Peran: Pemagang
              </button>
            </div>
            <button
              type="button"
              onClick={addSimulatedAdHoc}
              className="btn-tactile inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Ajukan Ad-Hoc (Staff)
            </button>
            <button
              type="button"
              onClick={() => setPolosanMode((v) => !v)}
              className={`btn-tactile inline-flex items-center gap-1.5 h-10 px-4 rounded-full border text-xs font-bold cursor-pointer ${
                polosanMode
                  ? "bg-[#0F172A] border-[#0F172A] text-white dark:bg-white dark:text-[#0F172A]"
                  : "bg-white dark:bg-[#0F172A] border-[#CBD5E1] dark:border-[#334155]"
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              {polosanMode ? "Mode Polosan: AKTIF (Monokrom)" : "Mode Polosan (Hemat Tinta)"}
            </button>
          </div>
        </div>

        {/* Interactive HEX Bar */}
        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[20px] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs font-bold">
            <Palette className="w-4 h-4 text-[#088491] dark:text-[#22D3EE]" />
            <span>Ubah Warna HEX Balok #1 (Otomatis Kontras WCAG):</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {HEX_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => applyColorToFirstTask(hex)}
                aria-label={`Pilih warna ${hex}`}
                className={`w-7 h-7 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                  selectedHex === hex ? "ring-2 ring-[#088491] border-[#0F172A]" : "border-[#CBD5E1]"
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <span
              className="ml-2 px-3 py-1 rounded-full text-xs font-mono-code font-bold border"
              style={
                polosanMode
                  ? { backgroundColor: "transparent", color: "inherit", borderColor: "#52525B" }
                  : {
                      backgroundColor: selectedHex,
                      color: getContrastTextColor(selectedHex),
                      borderColor: "transparent",
                    }
              }
            >
              Frontend ({selectedHex})
            </span>
          </div>
        </div>

        {gateNotice ? (
          <div className="animate-scale-pop rounded-[16px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs font-bold text-[#92400E] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {gateNotice}
          </div>
        ) : null}

        {/* Drag Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-[16px] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            <GripVertical className="w-4 h-4 text-[#088491] dark:text-[#22D3EE]" />
            Seret untuk memindahkan
          </span>
          <span className="text-[11px] font-medium text-[#334155] dark:text-[#CBD5E1]">
            Tarik kartu ke kolom tujuan (atau uji coba blokir tugas Ad-Hoc sebelum disetujui Mentor)
          </span>
        </div>

        {/* Interactive Kanban Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
          {(
            [
              { key: "PENDING_VALIDATION", label: "Antrean Validasi Mentor" },
              { key: "TODO", label: "To Do" },
              { key: "IN_PROGRESS", label: "In Progress" },
              { key: "DONE", label: "Done" },
            ] as const
          ).map((col) => {
            const colItems = simTasks.filter((t) => t.status === col.key);
            const isOver = dragOverSimCol === col.key;
            return (
              <div
                key={col.key}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverSimCol(col.key);
                }}
                onDragLeave={() => setDragOverSimCol(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverSimCol(null);
                  if (draggedSimId) {
                    if (col.key !== "PENDING_VALIDATION") {
                      moveSimTask(draggedSimId, col.key);
                    }
                    setDraggedSimId(null);
                  }
                }}
                className={`rounded-[22px] border p-3.5 flex flex-col gap-3 min-h-[260px] transition-all duration-200 ${
                  isOver
                    ? "bg-[#ECFEFF] dark:bg-[#1E293B] border-[#088491] dark:border-[#22D3EE] scale-[1.01] shadow-md"
                    : polosanMode
                      ? "bg-white dark:bg-[#0F172A] border-[#52525B]"
                      : "bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155]"
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <span className="font-heading text-xs font-bold uppercase tracking-wider">
                    {col.label}
                  </span>
                  <span className="font-mono-code text-xs font-bold px-2 py-0.5 rounded-[8px] bg-[#F1F5F9] dark:bg-[#1E293B]">
                    {colItems.length}
                  </span>
                </div>

                <div className="flex-1 flex flex-col gap-3">
                  {colItems.length === 0 ? (
                    <div className="flex-1 rounded-[16px] border border-dashed border-[#CBD5E1] dark:border-[#334155] flex items-center justify-center text-[11px] text-[#64748B]">
                      Kosong
                    </div>
                  ) : (
                    colItems.map((t) => {
                      const fg = getContrastTextColor(t.colorHex);
                      return (
                        <div
                          key={t.id}
                          draggable
                          title="Seret untuk memindahkan"
                          onDragStart={() => setDraggedSimId(t.id)}
                          className="card-interactive relative overflow-hidden rounded-[18px] border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] pl-4 pr-3.5 py-3.5 space-y-2.5 cursor-grab active:cursor-grabbing hover:border-[#088491] dark:hover:border-[#22D3EE]"
                        >
                          <div
                            className="absolute left-0 top-0 bottom-0 w-2"
                            style={{
                              backgroundColor: polosanMode ? "#18181B" : t.colorHex,
                            }}
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 font-mono-code text-[10.5px] font-bold">
                              <GripVertical className="w-3 h-3 text-[#64748B]" />
                              {t.code}
                            </span>
                            {t.isAdHoc ? (
                              <span className="px-2 py-0.5 rounded-[6px] bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold">
                                AD-HOC
                              </span>
                            ) : null}
                          </div>

                          <div>
                            <span
                              className="inline-block px-2 py-0.5 rounded-[6px] text-[10px] font-bold border"
                              style={
                                polosanMode
                                  ? {
                                      backgroundColor: "transparent",
                                      color: "inherit",
                                      borderColor: "#52525B",
                                    }
                                  : {
                                      backgroundColor: t.colorHex,
                                      color: fg,
                                      borderColor: "transparent",
                                    }
                              }
                            >
                              {t.category}
                            </span>
                          </div>

                          <div className="font-heading text-xs font-bold leading-snug">
                            {t.title}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] dark:border-[#334155] text-[11px]">
                            <span className="inline-flex items-center gap-1 text-[#334155] dark:text-[#CBD5E1]">
                              <Clock className="w-3 h-3" />
                              {t.assignee}
                            </span>

                            {t.status === "PENDING_VALIDATION" ? (
                              simKanbanRole === "MENTOR" ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => rejectSimAdHoc(t.id)}
                                    className="px-2 py-1 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] text-[10px] font-bold cursor-pointer"
                                  >
                                    Tolak
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => approveSimAdHoc(t.id)}
                                    className="px-2 py-1 rounded-[8px] bg-[#16A34A] text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Setujui
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => moveSimTask(t.id, "IN_PROGRESS")}
                                  className="px-2 py-1 rounded-[8px] border border-[#CBD5E1] text-[10px] font-bold cursor-pointer"
                                >
                                  Coba Geser
                                </button>
                              )
                            ) : t.status === "TODO" ? (
                              <button
                                type="button"
                                onClick={() => moveSimTask(t.id, "IN_PROGRESS")}
                                className="font-bold text-[#088491] dark:text-[#22D3EE] hover:underline cursor-pointer"
                              >
                                Mulai &rarr;
                              </button>
                            ) : t.status === "IN_PROGRESS" ? (
                              <button
                                type="button"
                                onClick={() => moveSimTask(t.id, "DONE")}
                                className="font-bold text-[#088491] dark:text-[#22D3EE] hover:underline cursor-pointer"
                              >
                                Selesai &rarr;
                              </button>
                            ) : (
                              <span className="font-bold text-[#16A34A]">Selesai</span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: RBAC MATRIX & PROGRAM TRACKS */}
      <section
        id="hak-akses"
        className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14 border-t border-[#E2E8F0] dark:border-[#334155] space-y-8"
      >
        <div className="space-y-2 max-w-2xl">
          <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-[#088491] dark:text-[#22D3EE]">
            Simulasi 03 · Pembagian Peran Pengguna
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold">
            Setiap orang hanya melihat menu sesuai tugasnya.
          </h2>
          <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
            Pilih salah satu peran di bawah ini untuk melihat apa yang bisa dilakukan masing-masing pengguna di dalam PRESTON.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
            {ROLE_CARDS.map((r) => {
              const active = r.role === activeRole;
              return (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => setActiveRole(r.role)}
                  className={`btn-tactile text-left p-4 rounded-[18px] border transition cursor-pointer ${
                    active
                      ? "bg-[#088491] border-[#088491] text-white"
                      : "bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] hover:border-[#088491]"
                  }`}
                >
                  <div
                    className={`text-[10.5px] font-mono-code font-bold ${
                      active ? "text-white/85" : "text-[#088491] dark:text-[#22D3EE]"
                    }`}
                  >
                    {r.role}
                  </div>
                  <div className="font-heading text-sm font-bold mt-1">{r.label}</div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                    {activeRoleInfo.role}
                  </div>
                  <h3 className="font-heading text-xl font-bold">{activeRoleInfo.label}</h3>
                </div>
                <UserCheck className="w-6 h-6 text-[#088491] dark:text-[#22D3EE]" />
              </div>

              <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                {activeRoleInfo.summary}
              </p>

              <div className="flex flex-wrap gap-2">
                {activeRoleInfo.modules.map((m) => (
                  <span
                    key={m}
                    className="px-3 py-1 rounded-full bg-[#ECFEFF] dark:bg-[#1E293B] border border-[#A5F3FC] dark:border-[#334155] text-xs font-bold text-[#088491] dark:text-[#22D3EE]"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#334155] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                Ingin mencoba langsung akun peran ini?
              </span>
              <Link
                href="/login"
                className="btn-tactile inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74]"
              >
                Masuk dengan Demo {activeRoleInfo.label}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* PRE-FOOTER CTA BAND + STRUCTURED FOOTER (Tanpa Logo GSI) */}
      <section className="border-t border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-14 pb-12 space-y-7">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight leading-[1.12] text-[#0F172A] dark:text-[#F8FAFC]">
              Mulai tata kelola rekrutmen &amp; magang yang terukur
            </h2>
            <p className="text-sm sm:text-base text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
              Masuk ke aplikasi demo untuk menguji alur kandidat ke kontrak
              terkunci, papan tugas Kanban, dan analitik operasional.
            </p>
          </div>

          <Link
            href={initialUser ? getWorkspaceHref(initialUser.role) : "/login"}
            className="btn-tactile w-full h-14 sm:h-16 px-6 sm:px-8 rounded-[18px] bg-[#088491] hover:bg-[#066A74] text-white flex items-center justify-between transition shadow-sm"
          >
            <span className="font-heading text-base sm:text-lg font-bold">
              {initialUser ? "Buka Workspace Saya" : "Coba Demo"}
            </span>
            <ArrowRight className="w-5 h-5 shrink-0" />
          </Link>
        </div>

        {/* Multi-column Footer */}
        <footer className="border-t border-[#E2E8F0] dark:border-[#334155]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-4 space-y-4">
              <Image
                src="/images/preston-logo.png"
                alt="Preston"
                width={112}
                height={28}
                className="h-7 w-auto object-contain dark:brightness-150"
              />
              <p className="text-xs sm:text-[13px] font-medium text-[#334155] dark:text-[#CBD5E1] leading-relaxed max-w-xs">
                Platform manajemen rekrutmen, penerbitan kontrak magang
                anti-manipulasi, dan papan delegasi tugas terpusat.
              </p>
            </div>

            <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs sm:text-[13px]">
              <div className="space-y-3">
                <div className="font-bold text-[#64748B] dark:text-[#94A3B8]">
                  Platform
                </div>
                <ul className="space-y-2.5 font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  <li>
                    <a href="#workspace-preview" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Pratinjau Workspace
                    </a>
                  </li>
                  <li>
                    <a href="#simulasi-alur" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Kunci Kontrak
                    </a>
                  </li>
                  <li>
                    <a href="#simulasi-kanban" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Papan Kanban
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="font-bold text-[#64748B] dark:text-[#94A3B8]">
                  Alur Kerja
                </div>
                <ul className="space-y-2.5 font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  <li>
                    <a href="#simulasi-alur" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Input Kandidat 1x
                    </a>
                  </li>
                  <li>
                    <a href="#simulasi-kanban" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Validasi Ad-Hoc
                    </a>
                  </li>
                  <li>
                    <a href="#simulasi-kanban" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Mode Polosan PDF
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="font-bold text-[#64748B] dark:text-[#94A3B8]">
                  Tata Kelola
                </div>
                <ul className="space-y-2.5 font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  <li>
                    <a href="#hak-akses" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Matriks 6 Peran
                    </a>
                  </li>
                  <li>
                    <a href="#simulasi-alur" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Audit Trail Outbox
                    </a>
                  </li>
                  <li>
                    <a href="#simulasi-kanban" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Kontras Warna HEX
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="font-bold text-[#64748B] dark:text-[#94A3B8]">
                  Aplikasi
                </div>
                <ul className="space-y-2.5 font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  <li>
                    <Link href="/login" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Masuk Login
                    </Link>
                  </li>
                  <li>
                    <Link href="/register" className="hover:text-[#088491] dark:hover:text-[#22D3EE]">
                      Daftar Pemagang
                    </Link>
                  </li>
                  <li className="font-mono-code text-[11.5px] text-[#334155] dark:text-[#CBD5E1]">
                    hello@preston-app.example
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] dark:border-[#334155]">
            <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
              <span>&copy; 2026 PRESTON · Recruitment &amp; Internship Governance</span>
              <span>Next.js App Router · PostgreSQL · Audit Events Outbox</span>
            </div>
          </div>
        </footer>
      </section>
    </div>
  );
}
