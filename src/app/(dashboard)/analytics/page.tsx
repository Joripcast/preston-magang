"use client";

import { useEffect, useState } from "react";
import { CandidateDetailModal } from "@/components/CandidateDetailModal";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { ProjectMaintenanceDemandCard } from "@/components/bridge/ProjectMaintenanceDemandCard";

interface AnalyticsSummary {
  totalCandidates: number;
  acceptedInterviews: number;
  rejectedInterviews: number;
  olIssuedCount: number;
  olSignedCount: number;
  interviewToHiringRatioPercent: number;
  avgTurnaroundSlaDays: number;
  activeContractsCount: number;
  expiringSoonCount: number;
  expiringSoonContracts: {
    id: string;
    candidateId: string;
    code: string;
    candidateName: string;
    division: string;
    endDate: string;
    daysRemaining: number;
  }[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null
  );

  useEffect(() => {
    fetch("/api/v1/analytics/summary")
      .then((r) => r.json())
      .then((json) => {
        if (!json.success)
          setError(json?.error?.message ?? "Gagal memuat analitik");
        else setData(json.data);
      })
      .catch(() => setError("Gagal terhubung ke server"))
      .finally(() => setLoading(false));
  }, []);

  const ratioClamped = Math.min(
    100,
    Math.max(0, data?.interviewToHiringRatioPercent ?? 0)
  );

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber="04"
        title="Dashboard Analitik Rekrutmen & Kontrak"
        subtitle="Executive & Operational HC Metrics • SLA Rekrutmen • Early Warning Kontrak Berakhir"
        badgeText="HC Analytics v1"
      />

      {error ? (
        <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-5 py-3 text-[13px] font-semibold text-white">
          {error}
        </div>
      ) : loading || !data ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
          <div className="lg:col-span-5 h-64 bg-[#0F172A] rounded-[15px]" />
          <div className="lg:col-span-7 h-64 bg-white border border-[#CBD5E1] rounded-[15px]" />
        </div>
      ) : (
        <>
          {/* RAHMA v1.0 Section 07 Layout: Dark Gauge Card + 3 Traffic-Light KPI Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-[#0F172A] border border-[#334155] rounded-[22px] p-5 flex flex-col justify-between gap-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading text-[14px] font-bold text-[#F8FAFC]">
                  Rasio Konversi Rekrutmen PT GSI
                </span>
                <span className="px-3 py-1 rounded-full bg-[#1E293B] border border-[#22D3EE] text-[12px] font-bold text-[#22D3EE] font-mono-code">
                  {data.interviewToHiringRatioPercent}%
                </span>
              </div>

              <div className="bg-[#1E293B] border border-[#334155] rounded-[18px] p-5 space-y-4">
                <div className="text-center">
                  <div className="font-heading text-[28px] font-bold text-[#F8FAFC]">
                    {data.interviewToHiringRatioPercent}%
                  </div>
                  <div className="text-[12px] font-semibold text-[#CBD5E1]">
                    Offering Letter Signed / Total Interview Diputuskan
                  </div>
                </div>

                {/* 3-Zone Gauge Bar */}
                <div className="space-y-1.5">
                  <div className="relative flex gap-1 h-2.5">
                    <div className="w-[50%] rounded-l-[5px] bg-[#FCA5A5]" />
                    <div className="w-[25%] bg-[#FDE68A]" />
                    <div className="w-[25%] rounded-r-[5px] bg-[#86EFAC]" />
                    <div
                      className="absolute -top-1 w-2 h-4.5 rounded bg-[#F8FAFC] shadow transition-all duration-700 ease-out"
                      style={{ left: `calc(${ratioClamped}% - 4px)` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-bold font-mono-code">
                    <span className="text-[#FCA5A5]">0%</span>
                    <span className="text-[#FCD34D]">50%</span>
                    <span className="text-[#6EE7B7]">100%</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="h-12 bg-[#1E293B] border border-[#334155] rounded-[15px] flex items-center justify-center text-[13px] font-bold text-[#F8FAFC]">
                  OL Terbit: {data.olIssuedCount}
                </div>
                <div className="h-12 bg-[#1E293B] border border-[#334155] rounded-[15px] flex items-center justify-center text-[13px] font-bold text-[#22D3EE]">
                  OL Signed: {data.olSignedCount}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              {/* Traffic Light Summary Cards (RAHMA v1.0) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div
                  style={{ "--stagger": 0 } as React.CSSProperties}
                  className="animate-stagger-in card-interactive bg-[#ECFDF5] dark:bg-[#064E3B]/35 border border-[#A7F3D0] dark:border-[#059669]/50 rounded-[15px] p-5 space-y-2"
                >
                  <div className="font-heading text-[13px] font-bold text-[#065F46] dark:text-[#6EE7B7]">
                    Kontrak Aktif (Hijau)
                  </div>
                  <div className="font-heading text-[28px] font-bold tabular-nums text-[#065F46] dark:text-[#ECFDF5]">
                    {data.activeContractsCount} Aktif
                  </div>
                  <div className="text-[12px] font-semibold text-[#065F46] dark:text-[#A7F3D0]">
                    Total kandidat: {data.totalCandidates}
                  </div>
                </div>

                <div
                  style={{ "--stagger": 1 } as React.CSSProperties}
                  className="animate-stagger-in card-interactive bg-[#FFFBEB] dark:bg-[#78350F]/30 border border-[#FDE68A] dark:border-[#D97706]/50 rounded-[15px] p-5 space-y-2"
                >
                  <div className="font-heading text-[13px] font-bold text-[#92400E] dark:text-[#FCD34D]">
                    Rata-rata SLA (Kuning)
                  </div>
                  <div className="font-heading text-[28px] font-bold tabular-nums text-[#92400E] dark:text-[#FEF3C7]">
                    {data.avgTurnaroundSlaDays} Hari
                  </div>
                  <div className="text-[12px] font-semibold text-[#92400E] dark:text-[#FDE68A]">
                    Dari input kandidat hingga kontrak dikunci
                  </div>
                </div>

                <div
                  style={{ "--stagger": 2 } as React.CSSProperties}
                  className="animate-stagger-in card-interactive bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border border-[#FECACA] dark:border-[#DC2626]/50 rounded-[15px] p-5 space-y-2"
                >
                  <div className="font-heading text-[13px] font-bold text-[#991B1B] dark:text-[#FCA5A5]">
                    Expiring &le;30 Hari (Merah)
                  </div>
                  <div className="font-heading text-[28px] font-bold tabular-nums text-[#991B1B] dark:text-[#FEE2E2]">
                    {data.expiringSoonCount} Kontrak
                  </div>
                  <div className="text-[12px] font-semibold text-[#991B1B] dark:text-[#FECACA]">
                    Early Warning Offboarding
                  </div>
                </div>
              </div>

              {/* Early Warning List Card */}
              <div className="relative overflow-hidden bg-[#FFFDFD] dark:bg-[#0F172A] border border-[#FECACA] dark:border-[#334155] rounded-[15px] pl-6 pr-5 py-5 flex-1">
                <div
                  aria-hidden="true"
                  className="absolute left-0 top-0 bottom-0 w-[10px] bg-[#DC2626] rounded-l-[5px]"
                />
                <h2 className="font-heading text-[15px] font-bold text-[#991B1B] dark:text-[#FCA5A5]">
                  Early Warning — Kontrak Mendekati Masa Berakhir (&le; 30 Hari)
                </h2>
                {data.expiringSoonContracts.length === 0 ? (
                  <p className="text-[13px] font-medium text-[#334155] dark:text-[#CBD5E1] mt-3">
                    Tidak ada kontrak aktif yang berakhir dalam 30 hari ke depan.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-[#FECACA]/60 dark:divide-[#334155]">
                    {data.expiringSoonContracts.map((c) => (
                      <div
                        key={c.id}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <span className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-[#7DD3FC] mr-2">
                            {c.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedCandidateId(c.candidateId)}
                            className="font-bold text-[#0F172A] dark:text-[#F8FAFC] underline decoration-[#CBD5E1] hover:text-[#088491] dark:hover:text-[#22D3EE] hover:decoration-[#088491] cursor-pointer transition"
                          >
                            {c.candidateName}
                          </button>
                          <span className="text-xs text-[#334155] dark:text-[#CBD5E1] ml-2">
                            ({c.division})
                          </span>
                        </div>
                        <span className="font-mono-code text-xs font-bold text-[#991B1B] bg-[#FEE2E2] border border-[#FECACA] px-3 py-1 rounded-[15px]">
                          {c.daysRemaining} hari lagi ({c.endDate})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <ProjectMaintenanceDemandCard />

      {selectedCandidateId ? (
        <CandidateDetailModal
          candidateId={selectedCandidateId}
          onClose={() => setSelectedCandidateId(null)}
        />
      ) : null}
    </div>
  );
}
