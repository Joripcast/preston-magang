"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Info,
  RefreshCw,
} from "lucide-react";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { StatusBadge } from "@/components/StatusBadge";
import {
  computeInternMetrics,
  formatClipboardSummary,
  getPortalTargetLabel,
  type PortalInternRecord,
  type PortalTrackFilter,
} from "@/lib/portal-export";

const TRACK_OPTIONS: { value: PortalTrackFilter; label: string }[] = [
  { value: "ALL", label: "Semua Jalur (MBKM, Kemnaker, Reguler)" },
  { value: "MBKM", label: "MBKM (Kemdiktisaintek)" },
  { value: "KEMNAKER", label: "MagangHub / SIAPkerja (Kemnaker)" },
  { value: "GSI_REGULER", label: "GSI Reguler" },
];

export default function ComplianceExportPage() {
  const [track, setTrack] = useState<PortalTrackFilter>("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [records, setRecords] = useState<PortalInternRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("track", track);
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    return params.toString();
  }, [track, fromDate, toDate]);

  const loadPreview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/exports/portal-compliance?format=json&${queryString}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Gagal memuat data ekspor portal.");
        setRecords([]);
      } else {
        setRecords(json.data?.records ?? []);
      }
    } catch {
      setError("Gagal terhubung ke server PRESTON.");
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  async function copySummary(record: PortalInternRecord) {
    try {
      await navigator.clipboard.writeText(formatClipboardSummary(record));
      setCopiedId(record.id);
      setTimeout(() => setCopiedId((cur) => (cur === record.id ? null : cur)), 2000);
    } catch {
      setError("Gagal menyalin ringkasan ke clipboard browser.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber="10"
        title="Ekspor Terstruktur Portal MBKM &amp; MagangHub Kemnaker"
        subtitle="PRESTON sebagai Single Source of Truth • Ekspor rekap peserta, kontrak &amp; logbook (.CSV Excel / .PDF)"
        badgeText={`${records.length} Peserta`}
      />

      {/* Architecture & Official Portal Guidance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[15px] border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-mono-code font-bold uppercase tracking-wider text-[#0A7B83] dark:text-[#22D3EE]">
              <Info className="w-4 h-4" />
              Ekosistem MBKM (Kemdiktisaintek)
            </span>
            <StatusBadge status="MANUAL PORTAL UPLOAD" />
          </div>
          <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
            Portal mitra Kampus Merdeka tidak menyediakan Open API B2B untuk HRIS perusahaan
            (integrasi API terbatas pada SIAKAD/PDDIKTI perguruan tinggi). Gunakan ekspor terstruktur
            PRESTON untuk menyalin logbook dan penilaian ke portal mitra MBKM.
          </p>
        </div>

        <div className="rounded-[15px] border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-mono-code font-bold uppercase tracking-wider text-[#0A7B83] dark:text-[#22D3EE]">
              <Info className="w-4 h-4" />
              Ekosistem Kemnaker (SIAPkerja &amp; MagangHub)
            </span>
            <StatusBadge status="MANUAL PORTAL UPLOAD" />
          </div>
          <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
            Pengelolaan peserta, perjanjian pemagangan, absensi, dan logbook harian mitra dilakukan
            melalui dashboard resmi{" "}
            <a
              href="https://organizer.maganghub.kemnaker.go.id/"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[#0A7B83] dark:text-[#22D3EE] underline inline-flex items-center gap-0.5"
            >
              MagangHub Penyelenggara
              <ExternalLink className="w-3 h-3" />
            </a>{" "}
            (akun{" "}
            <a
              href="https://account.kemnaker.go.id/"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[#0A7B83] dark:text-[#22D3EE] underline"
            >
              SIAPkerja
            </a>
            ). Ekspor rekap di bawah agar pengisian periode pelaporan cepat dan konsisten.
          </p>
        </div>
      </div>

      {/* Filters & Export Actions */}
      <div className="rounded-[15px] border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="md:col-span-2 flex flex-col gap-1.5">
            <label
              htmlFor="trackFilter"
              className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Jalur Program
            </label>
            <select
              id="trackFilter"
              value={track}
              onChange={(e) => setTrack(e.target.value as PortalTrackFilter)}
              className="h-10 rounded-[12px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {TRACK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="fromDate"
              className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Logbook Dari Tanggal
            </label>
            <input
              id="fromDate"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-10 rounded-[12px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="toDate"
              className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Sampai Tanggal
            </label>
            <input
              id="toDate"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-10 rounded-[12px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[#334155]">
          <a
            href={`/api/v1/exports/portal-compliance?format=csv&scope=participants&${queryString}`}
            className="inline-flex items-center gap-2 rounded-[12px] bg-[#0A7B83] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#08656C] transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Unduh Rekap Peserta (.CSV Excel)
          </a>
          <a
            href={`/api/v1/exports/portal-compliance?format=csv&scope=logbook&${queryString}`}
            className="inline-flex items-center gap-2 rounded-[12px] bg-[#0F172A] dark:bg-[#1E293B] border border-[#334155] px-4 py-2.5 text-xs font-bold text-white hover:opacity-90 transition"
          >
            <Download className="w-4 h-4" />
            Unduh Rekap Logbook &amp; Tugas (.CSV Excel)
          </a>
          <a
            href={`/api/v1/exports/portal-compliance?format=pdf&${queryString}`}
            className="inline-flex items-center gap-2 rounded-[12px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition"
          >
            <FileText className="w-4 h-4 text-[#0A7B83]" />
            Unduh Laporan Resmi (.PDF)
          </a>
          <button
            type="button"
            onClick={() => void loadPreview()}
            className="ml-auto inline-flex items-center gap-1.5 rounded-[12px] border border-[#CBD5E1] dark:border-[#475569] px-3 py-2 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Segarkan Data
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-5 py-3 text-xs font-semibold text-white">
          {error}
        </div>
      ) : null}

      {/* Live Preview Table */}
      <div className="space-y-3">
        {loading ? (
          <div className="h-40 rounded-[15px] border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] animate-pulse" />
        ) : records.length === 0 ? (
          <div className="rounded-[15px] border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-8 text-center text-xs text-[#64748B]">
            Belum ada peserta magang untuk filter jalur/periode yang dipilih.
          </div>
        ) : (
          records.map((rec) => {
            const m = computeInternMetrics(rec.tasks);
            return (
              <div
                key={rec.id}
                className="rounded-[15px] border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFEFF] dark:bg-[#164E63] text-[#0A7B83] dark:text-[#22D3EE]">
                      {rec.trackCode}
                    </span>
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {rec.fullName}
                    </h3>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      ({rec.email})
                    </span>
                  </div>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                    Portal Tujuan:{" "}
                    <span className="font-semibold">{getPortalTargetLabel(rec.trackCode)}</span>
                  </p>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    Divisi: <span className="font-semibold">{rec.division}</span> • Mentor:{" "}
                    <span className="font-semibold">{rec.mentorName}</span> • Kontrak:{" "}
                    <span className="font-mono-code">{rec.contractCode ?? "-"}</span> ({rec.startDate}{" "}
                    s.d. {rec.endDate})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {m.doneTasks}/{m.totalTasks} Tugas ({m.completionRatePct}%)
                    </div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {m.totalActualHours} jam aktual • {m.validatedTasks} tervalidasi
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void copySummary(rec)}
                    className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#0A7B83] px-3 py-2 text-xs font-bold text-[#0A7B83] dark:text-[#22D3EE] hover:bg-[#F0FDFA] dark:hover:bg-[#1E293B] transition cursor-pointer"
                  >
                    {copiedId === rec.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Tersalin!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Salin Ringkasan Portal
                      </>
                    )}
                  </button>

                  <a
                    href={`/api/v1/exports/portal-compliance?format=pdf&internId=${encodeURIComponent(rec.id)}`}
                    className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#0F172A] dark:bg-[#1E293B] px-3 py-2 text-xs font-bold text-white hover:opacity-90 transition"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    PDF
                  </a>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
