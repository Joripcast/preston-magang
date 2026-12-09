"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronRight,
  FileSignature,
  FileText,
  Home,
  KanbanSquare,
  LogOut,
  Menu,
  Moon,
  Shield,
  Sun,
  Users,
  UserCheck,
  X,
} from "lucide-react";
import {
  AccountSettingsModal,
  type ProfileUserState,
} from "./AccountSettingsModal";

interface NavItem {
  href: string;
  label: string;
  subtitle: string;
  roles: string[];
  icon:
    | "users"
    | "ol"
    | "contract"
    | "analytics"
    | "kanban"
    | "mentor"
    | "intern"
    | "admin";
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/candidates",
    label: "Kandidat & Interview",
    subtitle: "Input kandidat & keputusan lulus",
    roles: ["HRD", "HR_MANAGER", "ADMIN"],
    icon: "users",
  },
  {
    href: "/offering-letters",
    label: "Offering Letter",
    subtitle: "Buat, setujui & tanda tangani OL",
    roles: ["HRD", "HR_MANAGER", "ADMIN"],
    icon: "ol",
  },
  {
    href: "/contracts",
    label: "Kontrak Magang",
    subtitle: "Terbitkan, kunci & arsip kontrak",
    roles: ["HRD", "HR_MANAGER", "ADMIN"],
    icon: "contract",
  },
  {
    href: "/analytics",
    label: "Analitik HC",
    subtitle: "SLA, Rasio & Early Warning",
    roles: ["HRD", "HR_MANAGER"],
    icon: "analytics",
  },
  {
    href: "/tasks",
    label: "Kanban & Tugas",
    subtitle: "Oper Balok & Delegasi Ad-Hoc",
    roles: ["HRD", "HR_MANAGER", "MENTOR", "INTERN", "EMPLOYEE", "ADMIN"],
    icon: "kanban",
  },
  {
    href: "/archives",
    label: "Arsip Pengetahuan",
    subtitle: "Repositori Riset & Laporan",
    roles: ["HRD", "HR_MANAGER", "MENTOR", "EMPLOYEE", "ADMIN"],
    icon: "ol",
  },
  {
    href: "/mentor",
    label: "Pemagang Binaan",
    subtitle: "Progres & Arsip Pengetahuan",
    roles: ["MENTOR"],
    icon: "mentor",
  },
  {
    href: "/intern",
    label: "Portal Pemagang",
    subtitle: "Dokumen Saya & Status Magang",
    roles: ["INTERN"],
    icon: "intern",
  },
  {
    href: "/admin",
    label: "Administrasi Sistem",
    subtitle: "User, RBAC & Audit Outbox",
    roles: ["ADMIN"],
    icon: "admin",
  },
  {
    href: "/admin/tracks",
    label: "Jalur Program",
    subtitle: "Policy & Compliance Router",
    roles: ["ADMIN"],
    icon: "admin",
  },
];

function NavIcon({ name }: { name: NavItem["icon"] }) {
  const cls = "w-4 h-4 shrink-0";
  switch (name) {
    case "users":
      return <Users className={cls} strokeWidth={1.85} />;
    case "ol":
      return <FileText className={cls} strokeWidth={1.85} />;
    case "contract":
      return <FileSignature className={cls} strokeWidth={1.85} />;
    case "analytics":
      return <BarChart3 className={cls} strokeWidth={1.85} />;
    case "kanban":
      return <KanbanSquare className={cls} strokeWidth={1.85} />;
    case "mentor":
      return <UserCheck className={cls} strokeWidth={1.85} />;
    case "intern":
      return <FileText className={cls} strokeWidth={1.85} />;
    case "admin":
      return <Shield className={cls} strokeWidth={1.85} />;
  }
}

function getInitials(name: string) {
  const clean = name.replace(/\s*\([^)]*\)\s*$/, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatProfileIdentity(
  fullName: string,
  jobTitle?: string | null,
  role?: string
) {
  const match = fullName.trim().match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  const displayName = match ? match[1].trim() : fullName.trim();
  const extractedTitle = match ? match[2].trim() : null;
  const displaySubtitle = (jobTitle?.trim() || extractedTitle || role || "")
    .toUpperCase();
  return { displayName, displaySubtitle };
}

export function AppShell({
  user,
  children,
}: {
  user: { fullName: string; email: string; role: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileUserState>({
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  });

  useEffect(() => {
    const saved = localStorage.getItem("preston_theme");
    if (saved === "dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    }

    fetch("/api/v1/auth/me")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data) {
          setProfile({
            fullName: json.data.fullName ?? user.fullName,
            email: json.data.email ?? user.email,
            role: json.data.role ?? user.role,
            jobTitle: json.data.jobTitle ?? null,
            avatarUrl: json.data.avatarUrl ?? null,
          });
        }
      })
      .catch(() => {});
  }, [user.email, user.fullName, user.role]);

  function applyTheme(nextDark: boolean) {
    setDarkMode(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    localStorage.setItem("preston_theme", nextDark ? "dark" : "light");
    setToastMsg(
      nextDark
        ? "Mode Malam (Dark Mode) Diaktifkan."
        : "Mode Terang (Light Mode) Diaktifkan."
    );
    setTimeout(() => setToastMsg(null), 2600);
  }

  const visibleNav = NAV_ITEMS.filter((item) =>
    item.roles.includes(profile.role)
  );
  const { displayName, displaySubtitle } = formatProfileIdentity(
    profile.fullName || profile.email,
    profile.jobTitle,
    profile.role
  );

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden flex flex-col lg:flex-row bg-[#F1F5F9] dark:bg-[#0B1120] transition-colors">
      {/* Mobile Header */}
      <header className="no-print lg:hidden flex items-center justify-between px-4 py-3 bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border-b border-[#E2E8F0] dark:border-[#334155] transition-colors">
        <div className="flex items-center gap-2.5">
          <Link href="/" title="Ke Beranda PRESTON" className="flex items-center">
            <img
              src="/images/preston-logo.png"
              alt="Preston"
              className="h-6 w-auto object-contain dark:brightness-150"
            />
          </Link>
          <span className="px-2 py-0.5 rounded-full bg-[#ECFEFF] dark:bg-[#1E293B] text-[11px] font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
            {profile.role}
          </span>
        </div>
        <button
          type="button"
          aria-label="Toggle Menu"
          onClick={() => setMobileOpen((v) => !v)}
          className="p-2 rounded-[14px] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition cursor-pointer"
        >
          {mobileOpen ? (
            <X className="w-5 h-5" strokeWidth={1.75} />
          ) : (
            <Menu className="w-5 h-5" strokeWidth={1.75} />
          )}
        </button>
      </header>

      {/* Sidebar (Solid Squircle Surface, No Glass) */}
      <aside
        className={`no-print ${
          mobileOpen ? "flex animate-fade-in" : "hidden"
        } lg:flex lg:w-72 lg:shrink-0 lg:h-[100dvh] lg:sticky lg:top-0 lg:overflow-y-auto flex-col justify-between bg-white dark:bg-[#0F172A] text-[#1E293B] dark:text-[#E2E8F0] border-r border-[#E2E8F0] dark:border-[#334155] transition-colors`}
      >
        <div className="p-4 space-y-4">
          {/* Brand Header */}
          <div className="hidden lg:flex items-center justify-between gap-2 px-2 pt-1 pb-3 border-b border-[#E2E8F0] dark:border-[#334155]">
            <Link
              href="/"
              title="Ke Beranda / Landing Page"
              className="flex flex-col gap-1 group"
            >
              <img
                src="/images/preston-logo.png"
                alt="Preston"
                className="h-7 w-auto self-start object-contain dark:brightness-150 group-hover:opacity-85 transition"
              />
              <div className="text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                PT Global Service Indonesia
              </div>
            </Link>
            <Link
              href="/"
              title="Ke Beranda / Landing Page"
              className="btn-tactile inline-flex items-center gap-1 h-8 px-2.5 rounded-full bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[11px] font-bold text-[#088491] dark:text-[#22D3EE] hover:border-[#088491] shrink-0"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </Link>
          </div>

          {/* Clickable Profile Card -> Opens Account Settings Modal */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="btn-tactile w-full text-left flex items-center justify-between gap-3 p-3 rounded-[18px] bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#088491] dark:hover:border-[#22D3EE] transition cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-[#088491] dark:border-[#22D3EE] bg-[#088491] text-white flex items-center justify-center font-heading text-xs font-bold shrink-0">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  getInitials(profile.fullName || profile.email)
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {displayName}
                </div>
                <div className="text-[10.5px] font-mono-code font-bold text-[#088491] dark:text-[#22D3EE] truncate">
                  {displaySubtitle}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] shrink-0" />
          </button>

          {/* Navigation Cards */}
          <nav className="space-y-2">
            {visibleNav.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`btn-tactile flex items-center gap-3 px-3.5 py-2.5 rounded-[16px] border transition-all duration-150 ${
                    active
                      ? "bg-[#088491] border-[#088491] text-white shadow-sm"
                      : "bg-[#F8FAFC]/70 dark:bg-[#1E293B]/60 border-[#E2E8F0] dark:border-[#334155] text-[#1E293B] dark:text-[#E2E8F0] hover:bg-[#ECFEFF] dark:hover:bg-[#1E293B] hover:border-[#A5F3FC] dark:hover:border-[#475569]"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-[12px] flex items-center justify-center shrink-0 ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-[#088491] dark:text-[#22D3EE]"
                    }`}
                  >
                    <NavIcon name={item.icon} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold leading-tight truncate">
                      {item.label}
                    </div>
                    <div
                      className={`text-[10.5px] leading-tight mt-0.5 truncate ${
                        active
                          ? "text-white/85"
                          : "text-[#64748B] dark:text-[#94A3B8]"
                      }`}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Status & Quick Controls */}
        <div className="p-4 border-t border-[#E2E8F0] dark:border-[#334155] space-y-2.5">
          <div className="flex items-center gap-2 px-2 text-[11px] font-semibold text-[#065F46] dark:text-[#6EE7B7]">
            <span className="w-2 h-2 rounded-full bg-[#16A34A] shrink-0" />
            <span className="truncate">PostgreSQL &amp; Audit Outbox Aktif</span>
          </div>

          <button
            type="button"
            onClick={() => applyTheme(!darkMode)}
            className="btn-tactile w-full flex items-center justify-center gap-2 h-10 px-3 rounded-[14px] bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#334155] cursor-pointer"
          >
            {darkMode ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#F68400]" />
                <span>Mode Terang (Light)</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#088491]" />
                <span>Mode Malam (Dark)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="btn-tactile w-full flex items-center justify-center gap-2 h-10 rounded-[14px] text-[12px] font-bold text-[#DC2626] dark:text-[#FCA5A5] bg-[#FEF2F2]/70 dark:bg-[#450A0A]/30 border border-[#FECACA] dark:border-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.85} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 lg:h-[100dvh] lg:overflow-y-auto">
        <div
          key={pathname}
          className="animate-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8"
        >
          {children}
        </div>
      </main>

      {/* Account Settings Modal */}
      {settingsOpen ? (
        <AccountSettingsModal
          user={profile}
          darkMode={darkMode}
          onSetTheme={applyTheme}
          onProfileUpdated={(next) => {
            setProfile(next);
            router.refresh();
          }}
          onLogout={handleLogout}
          onClose={() => setSettingsOpen(false)}
        />
      ) : null}

      {/* Standard Toast Popup */}
      {toastMsg ? (
        <div
          role="status"
          className="no-print animate-scale-pop fixed bottom-5 right-5 z-50 h-11 px-5 rounded-full bg-[#0A0A0A] border border-[#334155] text-white text-[13px] font-semibold flex items-center shadow-lg"
        >
          {toastMsg}
        </div>
      ) : null}
    </div>
  );
}
