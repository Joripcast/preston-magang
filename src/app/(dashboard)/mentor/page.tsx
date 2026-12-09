"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { CandidateDetailModal } from "@/components/CandidateDetailModal";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { StatusBadge } from "@/components/StatusBadge";

interface MentorIntern {
  id: string;
  candidateId: string;
  status: string;
  finalArchiveUrl: string | null;
  user: { fullName: string; email: string };
  candidate: {
    division: string;
    startDate: string;
    endDate: string;
    track: { code: string };
  };
  contract: { code: string; status: string } | null;
}

export default function MentorPortalPage() {
  const [interns, setInterns] = useState<MentorIntern[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/interns");
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Gagal memuat pemagang");
      else setInterns(json.data ?? []);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveArchiveUrl(id: string, current: string | null) {
    const url = window.prompt(
      "Masukkan URL Arsip Knowledge Transfer (opsional):",
      current ?? "https://"
    );
    if (url === null) return;
    const res = await fetch(`/api/v1/interns/${id}/archive-url`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ finalArchiveUrl: url.trim() || null }),
    });
    if (res.ok) loadData();
  }

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber="06"
        title="Daftar Pemagang Binaan"
        subtitle="Pantau periode kontrak aktif pemagang yang ditugaskan & tautan Knowledge Transfer Archive"
        badgeText={`${interns.length} Pemagang`}
      />

      {error ? (
        <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-5 py-3 text-[13px] font-semibold text-white">
          {error}
        </div>
      ) : null}

      <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            <div className="h-5 bg-[#E2E8F0] dark:bg-[#1E293B] rounded w-1/3" />
            <div className="h-12 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-[15px]" />
          </div>
        ) : interns.length === 0 ? (
          <div className="p-12 text-center text-sm font-medium text-[#334155] dark:text-[#CBD5E1]">
            Belum ada pemagang yang ditugaskan kepada Anda.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
            {interns.map((item) => (
              <div
                key={item.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCandidateId(item.candidateId)}
                      className="font-heading font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#088491] dark:hover:text-[#22D3EE] hover:underline cursor-pointer"
                    >
                      {item.user.fullName}
                    </button>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                    {item.candidate.division} · {item.candidate.track.code} ·{" "}
                    <span className="font-mono-code font-bold">
                      {item.candidate.startDate.slice(0, 10)} s/d{" "}
                      {item.candidate.endDate.slice(0, 10)}
                    </span>
                  </div>
                  {item.finalArchiveUrl ? (
                    <a
                      href={item.finalArchiveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#088491] dark:text-[#22D3EE] underline mt-1"
                    >
                      Arsip Knowledge Transfer
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => saveArchiveUrl(item.id, item.finalArchiveUrl)}
                  className="btn-tactile h-10 px-4 rounded-[15px] bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E2E8F0] cursor-pointer"
                >
                  Set Tautan Arsip
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedCandidateId ? (
        <CandidateDetailModal
          candidateId={selectedCandidateId}
          onClose={() => setSelectedCandidateId(null)}
        />
      ) : null}
    </div>
  );
}
