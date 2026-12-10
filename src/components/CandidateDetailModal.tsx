"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Briefcase,
  Calendar,
  Clock,
  Download,
  ExternalLink,
  Mail,
  Phone,
  Printer,
  User,
  Wallet,
  X,
} from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import type { DerbyReadinessSummary } from "@/lib/derby-bridge-client";

interface CandidateDetailData {
  id: string;
  fullName: string;
  email: string;
  identityNumber: string;
  identityType: string;
  phone: string;
  division: string;
  startDate: string;
  endDate: string;
  compensationAmount: string | number;
  workingHours: string;
  mentor: { fullName: string; email: string };
  track: { code: string; name: string };
  internProfile: {
    status: string;
    finalArchiveUrl: string | null;
  } | null;
  interview: {
    id: string;
    code: string;
    decision: string;
    score: number | null;
    notes: string | null;
    decidedAt: string | null;
    offeringLetter: {
      id: string;
      code: string;
      status: string;
      isLocked: boolean;
      approvalNotes: string | null;
      approvedAt: string | null;
      contract: {
        id: string;
        code: string;
        status: string;
        isLocked: boolean;
        approvalNotes: string | null;
        approvedAt: string | null;
      } | null;
    } | null;
  } | null;
}

export function CandidateDetailModal({
  candidateId,
  onClose,
}: {
  candidateId: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<CandidateDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readiness, setReadiness] = useState<DerbyReadinessSummary | null>(null);

  useEffect(() => {
    if (!data?.email) return;
    let active = true;
    fetch(
      `/api/v1/bridge/derby/readiness?email=${encodeURIComponent(data.email)}`
    )
      .then((r) => r.json())
      .then((json) => {
        if (active && json?.success && json.data) {
          setReadiness(json.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [data?.email]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/v1/candidates/${candidateId}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (!json.success) {
          setError(json?.error?.message ?? "Gagal memuat detail kandidat");
        } else {
          setData(json.data);
        }
      })
      .catch(() => {
        if (active) setError("Gagal terhubung ke server PRESTON");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [candidateId, onClose]);

  const ol = data?.interview?.offeringLetter;
  const contract = ol?.contract;

  const modalNode = (
    <div
      onClick={onClose}
      className="animate-fade-in fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative overflow-hidden w-full max-w-3xl max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[24px] shadow-2xl"
      >
        <div
          aria-hidden="true"
          className="absolute left-0 top-0 bottom-0 w-[10px] bg-[#088491] dark:bg-[#22D3EE]"
        />

        {/* Header */}
        <div className="pl-7 pr-6 py-5 border-b border-[#E2E8F0] dark:border-[#334155] flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-code text-[11px] font-bold px-2.5 py-0.5 rounded-[8px] bg-[#ECFEFF] dark:bg-[#1E293B] border border-[#A5F3FC] dark:border-[#475569] text-[#088491] dark:text-[#22D3EE]">
                {data?.interview?.code ?? "Profil Kandidat"}
              </span>
              {data?.track?.code ? (
                <span className="font-mono-code text-[11px] font-bold px-2.5 py-0.5 rounded-[8px] bg-[#F1F5F9] dark:bg-[#1E293B] text-[#334155] dark:text-[#CBD5E1]">
                  {data.track.code}
                </span>
              ) : null}
              {data?.internProfile ? (
                <StatusBadge status={data.internProfile.status} />
              ) : null}
            </div>
            <h2 className="font-heading text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-2">
              {loading ? "Memuat profil peserta..." : data?.fullName ?? "Detail Peserta"}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Tutup modal"
            onClick={onClose}
            className="p-2 rounded-[10px] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Body */}
        <div className="pl-7 pr-6 py-6 space-y-6">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-24 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-[15px]" />
              <div className="h-32 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-[15px]" />
            </div>
          ) : error ? (
            <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-4 py-3 text-[13px] font-semibold text-white">
              {error}
            </div>
          ) : data ? (
            <>
              {/* Identitas & Penempatan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[15px] p-4 space-y-2.5 text-xs">
                  <div className="font-heading text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Identitas &amp; Kontak
                  </div>
                  <div className="flex items-center gap-2 text-[#1E293B] dark:text-[#E2E8F0]">
                    <User className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE]" />
                    <span className="font-mono-code font-bold">
                      {data.identityType}: {data.identityNumber}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[#1E293B] dark:text-[#E2E8F0]">
                    <Mail className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE]" />
                    <span>{data.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#1E293B] dark:text-[#E2E8F0]">
                    <Phone className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE]" />
                    <span className="font-mono-code">{data.phone}</span>
                  </div>
                </div>

                <div className="bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[15px] p-4 space-y-2.5 text-xs">
                  <div className="font-heading text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Penempatan &amp; Ketentuan
                  </div>
                  <div className="flex items-center gap-2 text-[#1E293B] dark:text-[#E2E8F0]">
                    <Briefcase className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE]" />
                    <span>
                      {data.division} · Mentor: <strong>{data.mentor.fullName}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[#1E293B] dark:text-[#E2E8F0]">
                    <Calendar className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE]" />
                    <span className="font-mono-code font-bold">
                      {data.startDate.slice(0, 10)} s/d {data.endDate.slice(0, 10)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[#1E293B] dark:text-[#E2E8F0]">
                    <Clock className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE]" />
                    <span>{data.workingHours}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#1E293B] dark:text-[#E2E8F0]">
                    <Wallet className="w-3.5 h-3.5 text-[#16A34A]" />
                    <span className="font-mono-code font-bold">
                      {new Intl.NumberFormat("id-ID", {
                        style: "currency",
                        currency: "IDR",
                        maximumFractionDigits: 0,
                      }).format(Number(data.compensationAmount))}{" "}
                      / bulan
                    </span>
                  </div>
                </div>
              </div>

              {/* Linimasa Dokumen Relasional C1 -> SO1 -> PKWT */}
              <div className="space-y-3">
                <h3 className="font-heading text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Riwayat Dokumen &amp; Status Rekrutmen
                </h3>

                {/* C1 */}
                <div className="border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {data.interview?.code} (Hasil Interview)
                      </span>
                      {data.interview ? (
                        <StatusBadge status={data.interview.decision} />
                      ) : null}
                    </div>
                    {data.interview?.notes ? (
                      <p className="text-xs text-[#334155] dark:text-[#CBD5E1] mt-1">
                        Catatan: {data.interview.notes}
                        {data.interview.score !== null
                          ? ` (Skor: ${data.interview.score})`
                          : ""}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Live Readiness & Handover Widget (DERBY) */}
                {readiness ? (
                  <div className="border border-[#A5F3FC] dark:border-[#0A7B83] bg-[#ECFEFF]/60 dark:bg-[#0F172A] rounded-[15px] p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0A7B83] dark:text-[#22D3EE]">
                        Live Readiness &amp; Handover (DERBY)
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-[#0F172A] dark:text-[#F8FAFC]">
                        HandoverPacket: {readiness.handoverStatus}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                        <span>Progres Survival Playbook</span>
                        <span className="font-mono-code font-bold">
                          {readiness.playbookProgressPercent}% (
                          {readiness.completedModules}/{readiness.totalModules} modul)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white dark:bg-[#1E293B] overflow-hidden border border-[#CBD5E1] dark:border-[#334155]">
                        <div
                          className="h-full bg-[#0A7B83] transition-all duration-500"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(0, readiness.playbookProgressPercent)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    {readiness.checksumSha256 ? (
                      <div className="text-[10.5px] font-mono-code text-[#065F46] dark:text-[#6EE7B7] truncate">
                        SHA-256: {readiness.checksumSha256}
                      </div>
                    ) : !readiness.available ? (
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        Koneksi live DERBY belum aktif — menampilkan status clearance lokal PRESTON.
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* SO1 */}
                <div className="border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {ol ? `${ol.code} (Offering Letter)` : "Offering Letter"}
                      </span>
                      {ol ? (
                        <StatusBadge status={ol.status} isLocked={ol.isLocked} />
                      ) : (
                        <span className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                          Belum dibuat
                        </span>
                      )}
                    </div>
                    {ol?.approvalNotes ? (
                      <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">
                        Catatan Manajer: {ol.approvalNotes}
                      </p>
                    ) : null}
                  </div>

                  {ol?.isLocked ? (
                    <div className="flex items-center gap-2">
                      <a
                        href={`/api/v1/offering-letters/${ol.id}/pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-[15px] border border-[#088491] text-xs font-bold text-[#088491] dark:text-[#22D3EE]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </a>
                      <Link
                        href={`/print/offering-letter/${ol.id}`}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-[15px] bg-[#F1F5F9] dark:bg-[#1E293B] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Cetak
                      </Link>
                    </div>
                  ) : null}
                </div>

                {/* PKWT */}
                <div className="border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {contract
                          ? `${contract.code} (Kontrak Magang)`
                          : "Kontrak Pemagangan"}
                      </span>
                      {contract ? (
                        <StatusBadge
                          status={contract.status}
                          isLocked={contract.isLocked}
                        />
                      ) : (
                        <span className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                          Belum dibuat
                        </span>
                      )}
                    </div>
                    {contract?.approvalNotes ? (
                      <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">
                        Catatan Manajer: {contract.approvalNotes}
                      </p>
                    ) : null}
                  </div>

                  {contract?.isLocked ? (
                    <div className="flex items-center gap-2">
                      <a
                        href={`/api/v1/contracts/${contract.id}/pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-[15px] border border-[#088491] text-xs font-bold text-[#088491] dark:text-[#22D3EE]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </a>
                      <Link
                        href={`/print/contract/${contract.id}`}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-[15px] bg-[#F1F5F9] dark:bg-[#1E293B] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Cetak
                      </Link>
                    </div>
                  ) : null}
                </div>
              </div>

              {data.internProfile?.finalArchiveUrl ? (
                <div className="bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-4 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Arsip Knowledge Transfer
                  </span>
                  <a
                    href={data.internProfile.finalArchiveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#088491] dark:text-[#22D3EE] underline"
                  >
                    Buka Tautan Arsip
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalNode, document.body);
}
