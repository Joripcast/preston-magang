"use client";

import { Lock } from "lucide-react";

const STATUS_STYLES: Record<string, string> = {
  // Green Pill: #DCFCE7 / #86EFAC / #065F46
  DITERIMA: "bg-[#DCFCE7] text-[#065F46] border-[#86EFAC]",
  APPROVED: "bg-[#DCFCE7] text-[#065F46] border-[#86EFAC]",
  SIGNED: "bg-[#DCFCE7] text-[#065F46] border-[#86EFAC]",
  ACTIVE: "bg-[#DCFCE7] text-[#065F46] border-[#86EFAC]",
  // Yellow Pill: #FEF3C7 / #FDE68A / #92400E
  PENDING_APPROVAL: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
  REVISION_NEEDED: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
  PENDING_SIGNATURE_VERIFICATION:
    "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
  ONBOARDING: "bg-[#ECFEFF] text-[#088491] border-[#A5F3FC]",
  // Red Pill: #FEE2E2 / #FECACA / #991B1B
  DITOLAK: "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]",
  // Neutral / Locked
  PENDING: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
  DRAFT: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
  LOCKED: "bg-[#0F172A] text-[#F8FAFC] border-[#334155]",
  COMPLETED: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Menunggu Keputusan",
  DITERIMA: "Diterima",
  DITOLAK: "Tidak Lolos",
  DRAFT: "Draf",
  PENDING_APPROVAL: "Menunggu Persetujuan",
  REVISION_NEEDED: "Perlu Revisi",
  APPROVED: "Disetujui",
  LOCKED: "Terkunci (Siap TTD)",
  PENDING_SIGNATURE_VERIFICATION: "Perlu Cek TTD",
  SIGNED: "Sudah Ditandatangani",
  ONBOARDING: "Proses Onboarding",
  ACTIVE: "Aktif Magang",
  COMPLETED: "Selesai",
};

export function StatusBadge({
  status,
  isLocked,
}: {
  status: string;
  isLocked?: boolean;
}) {
  const cls =
    STATUS_STYLES[status] ?? "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]";
  const label = STATUS_LABELS[status] ?? status;

  return (
    <span
      className={`animate-scale-pop inline-flex items-center gap-1.5 h-7 px-3 rounded-[15px] border text-[12px] font-bold whitespace-nowrap transition-colors duration-200 ${cls}`}
    >
      {isLocked ? <Lock className="w-3 h-3 shrink-0" strokeWidth={2} /> : null}
      {label}
    </span>
  );
}
