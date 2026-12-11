"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import NextImage from "next/image";
import { createPortal } from "react-dom";
import {
  Check,
  Database,
  Download,
  Info,
  Lock,
  LogOut,
  Moon,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sun,
  Upload,
  User,
  X,
} from "lucide-react";

export interface ProfileUserState {
  fullName: string;
  email: string;
  role: string;
  jobTitle?: string | null;
  avatarUrl?: string | null;
}

type SettingsTab = "profile" | "security" | "appearance" | "preferences" | "about";

const RBAC_SUMMARY: Record<string, string> = {
  HRD: "Akses penuh: Input kandidat & keputusan interview, buat & verifikasi tanda tangan Offering Letter/Kontrak, Analitik HC, serta seluruh papan tugas & warna HEX.",
  HR_MANAGER:
    "Akses Head Dept / HC: Menyetujui & mengunci Offering Letter/Kontrak final, melihat Dashboard Analitik Eksekutif, dan mengawasi beban kerja tim.",
  BOD:
    "Akses Direksi (BOD): Memantau analitik eksekutif, early warning kontrak, dan progres arsip pengetahuan.",
  MENTOR:
    "Akses Mentor: Memantau pemagang binaan, mengisi tautan arsip pengetahuan, mengatur warna tugas, serta menyetujui/menolak permintaan tugas lintas divisi.",
  INTERN:
    "Akses Pemagang: Mengunduh & mengunggah tanda tangan Offering Letter/Kontrak pribadi, serta memperbarui progres tugas yang sudah disetujui mentor.",
  EMPLOYEE:
    "Akses Lintas Divisi: Mengajukan permintaan tugas ad-hoc ke papan pemagang dan memantau persetujuan mentor.",
  ADMIN:
    "Akses Penuh Sistem: Mengelola akun & peran pengguna, mengatur jalur program, memantau log audit, serta mengakses seluruh papan tugas.",
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function resizeAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak didukung"));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas tidak tersedia"));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AccountSettingsModal({
  user,
  darkMode,
  onSetTheme,
  onProfileUpdated,
  onLogout,
  onClose,
}: {
  user: ProfileUserState;
  darkMode: boolean;
  onSetTheme: (dark: boolean) => void;
  onProfileUpdated: (next: ProfileUserState) => void;
  onLogout: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<SettingsTab>("profile");
  const [fullName, setFullName] = useState(user.fullName);
  const [jobTitle, setJobTitle] = useState(user.jobTitle ?? "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    user.avatarUrl ?? null
  );

  // Security tab state
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Preferences state
  const [defaultTaskView, setDefaultTaskView] = useState<"kanban" | "list">(
    () =>
      typeof window !== "undefined" &&
      localStorage.getItem("preston_default_task_view") === "list"
        ? "list"
        : "kanban"
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [phase4Enabled, setPhase4Enabled] = useState(false);
  const [staffordBaseUrl, setStaffordBaseUrl] = useState("http://localhost:3002");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/v1/auth/config")
      .then((r) => r.json())
      .then((json: { phase4Enabled?: boolean; staffordBaseUrl?: string }) => {
        if (json?.phase4Enabled) {
          setPhase4Enabled(true);
          if (json.staffordBaseUrl) setStaffordBaseUrl(json.staffordBaseUrl);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function saveProfile(payload: {
    fullName?: string;
    jobTitle?: string | null;
    avatarUrl?: string | null;
    email?: string;
    currentPassword?: string;
    newPassword?: string;
  }, successText: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Gagal menyimpan pengaturan akun");
        return false;
      }
      onProfileUpdated(json.data as ProfileUserState);
      setNotice(successText);
      return true;
    } catch {
      setError("Gagal terhubung ke server PRESTON");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Pilih file gambar (PNG, JPG, atau WEBP).");
      return;
    }
    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      setAvatarUrl(dataUrl);
      await saveProfile({ avatarUrl: dataUrl }, "Foto profil berhasil diperbarui.");
    } catch {
      setError("Gagal memproses foto profil.");
    } finally {
      e.target.value = "";
    }
  }

  async function handleResetAvatar() {
    setAvatarUrl(null);
    await saveProfile({ avatarUrl: null }, "Foto profil dikembalikan ke inisial.");
  }

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    await saveProfile(
      {
        fullName: fullName.trim(),
        jobTitle: jobTitle.trim() || null,
      },
      "Profil akun berhasil disimpan."
    );
  }

  async function handleSecuritySubmit(e: FormEvent) {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    const ok = await saveProfile(
      {
        email: email.trim(),
        currentPassword: newPassword ? currentPassword : undefined,
        newPassword: newPassword || undefined,
      },
      "Pengaturan keamanan & email berhasil diperbarui."
    );
    if (ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }

  function handleSaveDefaultView(view: "kanban" | "list") {
    setDefaultTaskView(view);
    localStorage.setItem("preston_default_task_view", view);
    setNotice("Preferensi tampilan default Kanban disimpan.");
  }

  function handleExportSessionJson() {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            system: "PRESTON (PT Global Service Indonesia)",
            user: {
              fullName,
              email,
              role: user.role,
              jobTitle: jobTitle || null,
            },
            preferences: {
              theme: darkMode ? "dark" : "light",
              defaultTaskView,
            },
          },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `preston-profile-${user.role.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const navItems: {
    id: SettingsTab;
    label: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "profile",
      label: "Profil & Avatar",
      desc: "Foto, nama & jabatan",
      icon: <User className="w-4 h-4 shrink-0" strokeWidth={1.85} />,
    },
    {
      id: "security",
      label: "Keamanan & Sandi",
      desc: "Ubah email & kata sandi",
      icon: <Lock className="w-4 h-4 shrink-0" strokeWidth={1.85} />,
    },
    {
      id: "appearance",
      label: "Tampilan",
      desc: "Light Mode & Dark Mode",
      icon: <SlidersHorizontal className="w-4 h-4 shrink-0" strokeWidth={1.85} />,
    },
    {
      id: "preferences",
      label: "Preferensi & Data",
      desc: "Default mode & backup",
      icon: <Database className="w-4 h-4 shrink-0" strokeWidth={1.85} />,
    },
    {
      id: "about",
      label: "Tentang Preston",
      desc: "Versi & info sistem",
      icon: <Info className="w-4 h-4 shrink-0" strokeWidth={1.85} />,
    },
  ];

  const modalNode = (
    <div
      onClick={onClose}
      className="animate-fade-in fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative overflow-hidden w-full max-w-4xl max-h-[90dvh] flex flex-col bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[24px] shadow-2xl"
      >
        {/* Top Blue Accent Bar */}
        <div
          aria-hidden="true"
          className="h-1.5 w-full bg-[#088491] dark:bg-[#22D3EE] shrink-0"
        />

        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-[#334155] flex items-center justify-between gap-4 shrink-0 bg-white dark:bg-[#0F172A]">
          <div>
            <p className="text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
              Pengaturan Akun, Keamanan &amp; Personalisasi
            </p>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2 mt-0.5">
              <SlidersHorizontal className="w-4 h-4 text-[#088491] dark:text-[#22D3EE]" />
              Pengaturan Akun &amp; Ruang Kerja
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-tactile inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#334155] cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Tutup</span>
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-[6px] bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-[10px] font-mono-code">
              Esc
            </span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#F1F5F9] dark:bg-[#0B1120] grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left Rail Navigation */}
          <div className="md:col-span-4 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[20px] p-3 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setError(null);
                      setNotice(null);
                    }}
                    className={`btn-tactile w-full text-left flex items-center gap-3 px-3.5 py-3 rounded-[16px] border transition cursor-pointer ${
                      active
                        ? "bg-[#ECFEFF] dark:bg-[#1E293B] border-[#A5F3FC] dark:border-[#22D3EE] text-[#088491] dark:text-[#22D3EE]"
                        : "bg-transparent border-transparent text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-[12px] flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-[#088491] text-white"
                          : "bg-[#F1F5F9] dark:bg-[#1E293B] text-[#334155] dark:text-[#CBD5E1]"
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold truncate">
                        {item.label}
                      </div>
                      <div className="text-[11px] opacity-80 truncate">
                        {item.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="btn-tactile w-full flex items-center justify-center gap-2 h-11 rounded-[16px] bg-[#FEF2F2] dark:bg-[#450A0A]/50 border border-[#FECACA] dark:border-[#991B1B] text-xs font-bold text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Keluar / Ganti Akun
            </button>
          </div>

          {/* Right Panel Content */}
          <div className="md:col-span-8 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[20px] p-5 sm:p-6 space-y-5">
            {error ? (
              <div className="animate-scale-pop rounded-[14px] border border-[#FCA5A5] bg-[#DC2626] px-4 py-2.5 text-xs font-semibold text-white">
                {error}
              </div>
            ) : null}
            {notice ? (
              <div className="animate-scale-pop rounded-[14px] border border-[#86EFAC] bg-[#DCFCE7] px-4 py-2.5 text-xs font-bold text-[#065F46] flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                {notice}
              </div>
            ) : null}

            {tab === "profile" ? (
              <div className="space-y-5">
                {/* Profile Header Card */}
                <div className="bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[18px] p-4 flex flex-wrap items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#088491] dark:border-[#22D3EE] bg-[#088491] text-white flex items-center justify-center font-heading text-lg font-bold shrink-0">
                    {avatarUrl ? (
                      <NextImage
                        src={avatarUrl}
                        alt={fullName}
                        width={64}
                        height={64}
                        unoptimized
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      getInitials(fullName || user.email)
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {fullName || user.email}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ECFEFF] dark:bg-[#0F172A] border border-[#A5F3FC] dark:border-[#475569] text-[10px] font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                        {user.role}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                      {jobTitle || "Anggota Ruang Kerja PT GSI"}
                    </div>
                    <div className="inline-block px-2.5 py-0.5 rounded-[8px] bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] font-mono-code text-[11px] font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                      {email}
                    </div>
                  </div>
                </div>

                {phase4Enabled ? (
                  <div className="rounded-[16px] border border-[#4338CA]/30 bg-[#EEF2FF] dark:bg-[#1E1B4B]/50 p-4 space-y-2.5">
                    <div className="text-sm font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                      Identitas Dikelola Terpusat di STAFFORD (Phase 4)
                    </div>
                    <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                      Perubahan foto avatar, nama lengkap, dan NRP dilakukan melalui portal STAFFORD agar otomatis tersinkron ke PRESTON, RAHMA, dan DERBY.
                    </p>
                    <a
                      href={`${staffordBaseUrl}/profile`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-[12px] bg-[#4338CA] px-4 py-2 text-xs font-bold text-white"
                    >
                      Kelola Profil &amp; Avatar di STAFFORD
                    </a>
                  </div>
                ) : (
                <>
                {/* Avatar Upload Controls */}
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Foto Avatar Akun (Tersimpan Per Akun)
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => fileInputRef.current?.click()}
                      className="btn-tactile inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] disabled:opacity-60 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Ubah Foto Avatar
                    </button>
                    <button
                      type="button"
                      disabled={busy || !avatarUrl}
                      onClick={handleResetAvatar}
                      className="btn-tactile inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset ke Inisial
                    </button>
                  </div>
                </div>

                {/* Name & Job Title Form */}
                <form onSubmit={handleProfileSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        Nama Lengkap *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="h-11 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#088491] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        Jabatan / Posisi
                      </label>
                      <input
                        type="text"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        placeholder="Contoh: HC Recruitment Lead"
                        className="h-11 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#088491] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      className="btn-tactile inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] disabled:opacity-60 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Simpan Perubahan Profil
                    </button>
                  </div>
                </form>
                </>
                )}

                <div className="bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[16px] p-4 space-y-1">
                  <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Hak Akses Sesi Aktif (RBAC)
                  </div>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    {RBAC_SUMMARY[user.role] ??
                      "Akses terotorisasi sesuai peran akun Anda."}
                  </p>
                </div>
              </div>
            ) : null}

            {tab === "security" ? (
              phase4Enabled ? (
                <div className="rounded-[16px] border border-[#4338CA]/30 bg-[#EEF2FF] dark:bg-[#1E1B4B]/50 p-5 space-y-3">
                  <div className="text-sm font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                    Keamanan Akun Dikelola Terpusat di STAFFORD (Phase 4)
                  </div>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                    Perubahan email korporat dan kata sandi dilakukan melalui STAFFORD agar berlaku serentak di seluruh aplikasi GSI.
                  </p>
                  <a
                    href={`${staffordBaseUrl}/security`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-[12px] bg-[#4338CA] px-4 py-2 text-xs font-bold text-white"
                  >
                    Buka Pengaturan Keamanan STAFFORD
                  </a>
                </div>
              ) : (
              <form onSubmit={handleSecuritySubmit} className="space-y-4">
                <div className="space-y-1">
                  <h3 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Keamanan Akun &amp; Kata Sandi
                  </h3>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                    Perbarui email login atau ubah kata sandi akun Anda secara aman.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Alamat Email Akun
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-sm font-mono-code text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-[#334155]">
                  <div className="sm:col-span-2 flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Kata Sandi Saat Ini (Wajib jika ganti sandi)
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Masukkan kata sandi saat ini"
                      className="h-11 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Kata Sandi Baru (Min. 8 karakter)
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Kosongkan jika tidak diubah"
                      className="h-11 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Konfirmasi Kata Sandi Baru
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi baru"
                      className="h-11 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-tactile inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Simpan Keamanan
                  </button>
                </div>
              </form>
              )
            ) : null}

            {tab === "appearance" ? (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h3 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Pengaturan Tampilan Ruang Kerja
                  </h3>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                    Pilih tema tampilan solid antara Mode Terang (Light Mode) atau Mode Malam (Dark Mode).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => onSetTheme(false)}
                    className={`btn-tactile text-left rounded-[18px] border-2 p-4 space-y-3 transition cursor-pointer ${
                      !darkMode
                        ? "border-[#088491] bg-[#ECFEFF] dark:bg-[#1E293B]"
                        : "border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-heading text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        <Sun className="w-4 h-4 text-[#F68400]" />
                        Light Mode
                      </span>
                      {!darkMode ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#088491] text-[10px] font-bold text-white">
                          Aktif
                        </span>
                      ) : null}
                    </div>
                    <div className="h-14 rounded-[12px] bg-[#F1F5F9] border border-[#CBD5E1] p-2.5 flex flex-col justify-between">
                      <div className="h-2.5 w-1/2 rounded-full bg-[#088491]" />
                      <div className="h-2 w-3/4 rounded-full bg-[#CBD5E1]" />
                    </div>
                    <p className="text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                      Permukaan terang solid dengan kontras tinggi untuk kerja siang hari.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSetTheme(true)}
                    className={`btn-tactile text-left rounded-[18px] border-2 p-4 space-y-3 transition cursor-pointer ${
                      darkMode
                        ? "border-[#22D3EE] bg-[#1E293B]"
                        : "border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-heading text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        <Moon className="w-4 h-4 text-[#22D3EE]" />
                        Dark Mode
                      </span>
                      {darkMode ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#22D3EE] text-[10px] font-bold text-[#0F172A]">
                          Aktif
                        </span>
                      ) : null}
                    </div>
                    <div className="h-14 rounded-[12px] bg-[#0F172A] border border-[#334155] p-2.5 flex flex-col justify-between">
                      <div className="h-2.5 w-1/2 rounded-full bg-[#22D3EE]" />
                      <div className="h-2 w-3/4 rounded-full bg-[#334155]" />
                    </div>
                    <p className="text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                      Mode Malam nyaman di mata dengan permukaan gelap solid tanpa silau.
                    </p>
                  </button>
                </div>
              </div>
            ) : null}

            {tab === "preferences" ? (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h3 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Preferensi &amp; Cadangan Data
                  </h3>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                    Atur tampilan default papan Kanban dan unduh salinan profil sesi lokal Anda.
                  </p>
                </div>

                <div className="bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Tampilan Default Papan Tugas
                    </div>
                    <div className="text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                      Pilih mode tampilan awal saat membuka Kanban &amp; Tugas
                    </div>
                  </div>
                  <div className="inline-flex rounded-full border border-[#CBD5E1] dark:border-[#475569] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleSaveDefaultView("kanban")}
                      className={`h-9 px-4 text-xs font-bold cursor-pointer ${
                        defaultTaskView === "kanban"
                          ? "bg-[#088491] text-white"
                          : "bg-white dark:bg-[#0F172A] text-[#334155] dark:text-[#CBD5E1]"
                      }`}
                    >
                      Kanban
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveDefaultView("list")}
                      className={`h-9 px-4 text-xs font-bold cursor-pointer ${
                        defaultTaskView === "list"
                          ? "bg-[#088491] text-white"
                          : "bg-white dark:bg-[#0F172A] text-[#334155] dark:text-[#CBD5E1]"
                      }`}
                    >
                      List
                    </button>
                  </div>
                </div>

                <div className="bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Backup Data Profil &amp; Preferensi (.JSON)
                    </div>
                    <div className="text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                      Unduh snapshot profil dan preferensi sesi Anda
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportSessionJson}
                    className="btn-tactile inline-flex items-center gap-2 h-10 px-4 rounded-full bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE]" />
                    Ekspor .JSON
                  </button>
                </div>
              </div>
            ) : null}

            {tab === "about" ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Tentang PRESTON
                  </h3>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                    Internship Recruitment, Contract Engine &amp; Kanban Delegation Hub — PT Global Service Indonesia.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[16px] p-3.5">
                    <div className="text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                      Versi Aplikasi
                    </div>
                    <div className="font-mono-code font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1">
                      PRESTON v1.1 + Kanban 002
                    </div>
                  </div>
                  <div className="bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[16px] p-3.5">
                    <div className="text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                      Sistem Desain
                    </div>
                    <div className="font-mono-code font-bold text-[#088491] dark:text-[#22D3EE] mt-1">
                      RAHMA Solid Squircle (Figtree)
                    </div>
                  </div>
                  <div className="sm:col-span-2 bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[16px] p-3.5">
                    <div className="text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                      Integritas Database &amp; Audit
                    </div>
                    <div className="font-semibold text-[#065F46] dark:text-[#6EE7B7] mt-1">
                      PostgreSQL + Prisma ORM · Audit Events Outbox Aktif · Contract Immutability Lock
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalNode, document.body);
}
