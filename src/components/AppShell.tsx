"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUp,
  BarChart3,
  ChevronRight,
  FileSignature,
  FileSpreadsheet,
  FileText,
  Home,
  KanbanSquare,
  LogOut,
  Menu,
  Moon,
  Search,
  Shield,
  Sun,
  Users,
  UserCheck,
  WifiOff,
  X,
} from "lucide-react";
import {
  AccountSettingsModal,
  type ProfileUserState,
} from "./AccountSettingsModal";
import {
  QuickCommandModal,
  type QuickCommandItem,
} from "./QuickCommandModal";
import {
  GsiFleetAppSwitcher,
  launchFleetSso,
  type FleetUrls,
} from "./GsiFleetAppSwitcher";
import {
  canAccessRoute,
  getAllowedNavItems,
  getRoleHomePath,
  type NavIconName,
} from "@/lib/rbac";

function NavIcon({ name }: { name: NavIconName }) {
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
    case "export":
      return <FileSpreadsheet className={cls} strokeWidth={1.85} />;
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
  phase4Enabled = false,
  fleetUrls,
  children,
}: {
  user: { fullName: string; email: string; role: string };
  phase4Enabled?: boolean;
  fleetUrls?: FleetUrls;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const [profile, setProfile] = useState<ProfileUserState>({
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  });

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const onOnline = () => {
      setIsOnline(true);
      setToastMsg("Koneksi jaringan tersambung kembali.");
      window.setTimeout(() => setToastMsg(null), 2600);
    };
    const onOffline = () => setIsOnline(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickOpen((prev) => !prev);
      }
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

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

  const visibleNav = useMemo(
    () => getAllowedNavItems(profile.role),
    [profile.role]
  );

  const isRouteAllowed = useMemo(
    () => canAccessRoute(profile.role, pathname),
    [profile.role, pathname]
  );

  useEffect(() => {
    if (!isRouteAllowed) {
      router.replace(getRoleHomePath(profile.role));
    }
  }, [isRouteAllowed, profile.role, router]);

  const quickCommands = useMemo<QuickCommandItem[]>(() => {
    const navCmds: QuickCommandItem[] = [
      {
        id: "nav-home",
        label: "Beranda & Simulasi Utama",
        subtitle: "Kembali ke halaman utama (/)",
        group: "Navigasi",
        keywords: "home landing simulasi beranda",
        icon: "home",
        onSelect: () => router.push("/"),
      },
      ...visibleNav.map((item) => ({
        id: `nav-${item.href}`,
        label: item.label,
        subtitle: item.subtitle,
        group: "Navigasi" as const,
        keywords: item.href,
        onSelect: () => router.push(item.href),
      })),
    ];

    const actionCmds: QuickCommandItem[] = [
      {
        id: "act-theme",
        label: darkMode ? "Aktifkan Mode Terang (Light)" : "Aktifkan Mode Malam (Dark)",
        subtitle: "Ganti tampilan tema antarmuka",
        group: "Aksi Cepat",
        keywords: "theme dark light malam terang",
        icon: darkMode ? "theme-light" : "theme-dark",
        onSelect: () => applyTheme(!darkMode),
      },
      {
        id: "act-settings",
        label: "Buka Pengaturan Akun & Avatar",
        subtitle: "Ubah foto profil, nama, kata sandi, atau backup JSON",
        group: "Aksi Cepat",
        keywords: "profile settings avatar password",
        icon: "settings",
        onSelect: () => setSettingsOpen(true),
      },
      {
        id: "act-copy-email",
        label: "Salin Email Sesi Aktif",
        subtitle: profile.email,
        group: "Aksi Cepat",
        keywords: "copy email",
        icon: "copy",
        onSelect: () => {
          void navigator.clipboard?.writeText(profile.email);
          setToastMsg(`Email ${profile.email} disalin ke clipboard.`);
          window.setTimeout(() => setToastMsg(null), 2400);
        },
      },
      {
        id: "act-logout",
        label: "Keluar dari Sesi",
        subtitle: "Akhiri sesi login dengan aman",
        group: "Aksi Cepat",
        keywords: "logout signout keluar",
        icon: "logout",
        onSelect: () => {
          void handleLogout();
        },
      },
      ...(phase4Enabled
        ? [
            {
              id: "fleet-rahma",
              label: "Buka RAHMA (SSO)",
              subtitle: "Pindah ke KPI Governance & Mitigasi PICA",
              group: "Aksi Cepat" as const,
              keywords: "gsi fleet sso rahma kpi",
              onSelect: () => {
                void launchFleetSso("RAHMA").catch((e) =>
                  setToastMsg(e instanceof Error ? e.message : "Gagal SSO")
                );
              },
            },
            {
              id: "fleet-derby",
              label: "Buka DERBY (SSO)",
              subtitle: "Pindah ke Knowledge & Handover Vault",
              group: "Aksi Cepat" as const,
              keywords: "gsi fleet sso derby handover",
              onSelect: () => {
                void launchFleetSso("DERBY").catch((e) =>
                  setToastMsg(e instanceof Error ? e.message : "Gagal SSO")
                );
              },
            },
          ]
        : []),
    ];

    return [...navCmds, ...actionCmds];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleNav, darkMode, profile.email]);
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
            <Image
              src="/images/preston-logo.svg"
              alt="Preston"
              width={96}
              height={24}
              priority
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
              <Image
                src="/images/preston-logo.svg"
                alt="Preston"
                width={112}
                height={28}
                priority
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
                  <Image
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    width={40}
                    height={40}
                    unoptimized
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

          {/* GSI Fleet App Switcher (Phase 4) */}
          {phase4Enabled ? (
            <GsiFleetAppSwitcher
              userRole={profile.role}
              fleetUrls={fleetUrls}
              onError={(msg) => {
                setToastMsg(msg);
                window.setTimeout(() => setToastMsg(null), 3000);
              }}
              onGlobalLogout={async () => {
                await fetch("/api/v1/auth/logout?global=1", { method: "POST" });
                router.push("/login");
                router.refresh();
              }}
            />
          ) : null}

          {/* Quick Command Trigger (Ctrl+K) */}
          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className="btn-tactile w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-[14px] bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#088491] dark:hover:border-[#22D3EE] text-[12px] text-[#475569] dark:text-[#CBD5E1] transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 font-semibold truncate">
              <Search className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE] shrink-0" />
              Cari Cepat...
            </span>
            <kbd className="font-mono-code text-[10px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-[#64748B] dark:text-[#94A3B8]">
              Ctrl K
            </kbd>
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
      <main
        ref={mainRef}
        onScroll={(e) => {
          const top = e.currentTarget.scrollTop;
          setShowScrollTop(top > 320);
        }}
        className="flex-1 min-w-0 lg:h-[100dvh] lg:overflow-y-auto"
      >
        {!isOnline ? (
          <div className="no-print bg-[#FEF2F2] dark:bg-[#450A0A] border-b border-[#FECACA] dark:border-[#991B1B] px-4 py-2 text-[12px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>Koneksi jaringan terputus. Perubahan tidak dapat disimpan hingga terhubung kembali.</span>
          </div>
        ) : null}
        <div
          key={pathname}
          className="animate-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8"
        >
          {isRouteAllowed ? (
            children
          ) : (
            <div className="rounded-[15px] border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-6 text-sm font-semibold text-[#334155] dark:text-[#CBD5E1]">
              Mengalihkan ke workspace sesuai peran Anda...
            </div>
          )}
        </div>
      </main>

      {showScrollTop ? (
        <button
          type="button"
          onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
          title="Kembali ke atas"
          aria-label="Kembali ke atas"
          className="no-print btn-tactile animate-scale-pop fixed bottom-5 left-5 lg:left-auto lg:right-5 z-40 w-10 h-10 rounded-full bg-[#088491] hover:bg-[#066B76] text-white shadow-lg flex items-center justify-center cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      ) : null}

      <QuickCommandModal
        open={quickOpen}
        darkMode={darkMode}
        onClose={() => setQuickOpen(false)}
        items={quickCommands}
      />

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
