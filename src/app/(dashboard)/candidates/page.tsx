"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, FilePlus2, KeyRound, Search, XCircle } from "lucide-react";
import { CandidateForm } from "@/components/CandidateForm";
import { CandidateDetailModal } from "@/components/CandidateDetailModal";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { StatusBadge } from "@/components/StatusBadge";
import { ProjectMaintenanceDemandCard } from "@/components/bridge/ProjectMaintenanceDemandCard";

interface CandidateRow {
  id: string;
  fullName: string;
  email: string;
  division: string;
  identityType: string;
  identityNumber: string;
  mentor: { fullName: string };
  track: { code: string };
  interview: {
    id: string;
    code: string;
    decision: "PENDING" | "DITERIMA" | "DITOLAK";
    score: number | null;
    offeringLetter: { id: string; code: string; status: string } | null;
  } | null;
}

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [mentors, setMentors] = useState<{ id: string; label: string }[]>([]);
  const [tracks, setTracks] = useState<{ id: string; label: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [provisionedInfo, setProvisionedInfo] = useState<{
    email: string;
    temporaryPassword: string;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "NAME_ASC" | "NAME_DESC" | "CODE_ASC">("NEWEST");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [candRes, mentorRes, trackRes] = await Promise.all([
        fetch("/api/v1/candidates"),
        fetch("/api/v1/mentors"),
        fetch("/api/v1/admin/tracks"),
      ]);
      const [candJson, mentorJson, trackJson] = await Promise.all([
        candRes.json(),
        mentorRes.json(),
        trackRes.json(),
      ]);

      if (!candRes.ok) {
        setError(candJson?.error?.message ?? "Gagal memuat daftar kandidat");
        setLoading(false);
        return;
      }

      setCandidates(candJson.data ?? []);
      setMentors(
        (mentorJson.data ?? []).map((m: { id: string; fullName: string }) => ({
          id: m.id,
          label: m.fullName,
        }))
      );
      setTracks(
        (trackJson.data ?? [])
          .filter((t: { isActive: boolean }) => t.isActive)
          .map((t: { id: string; code: string; name: string }) => ({
            id: t.id,
            label: `${t.code} — ${t.name}`,
          }))
      );
    } catch {
      setError("Gagal terhubung ke server PRESTON");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = candidates.filter((c) => {
      const decision = c.interview?.decision ?? "PENDING";
      if (statusFilter !== "ALL" && decision !== statusFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.identityNumber.toLowerCase().includes(q) ||
        c.division.toLowerCase().includes(q) ||
        (c.interview?.code ?? "").toLowerCase().includes(q) ||
        c.mentor.fullName.toLowerCase().includes(q)
      );
    });

    if (sortBy === "NAME_ASC") {
      return [...list].sort((a, b) => a.fullName.localeCompare(b.fullName));
    }
    if (sortBy === "NAME_DESC") {
      return [...list].sort((a, b) => b.fullName.localeCompare(a.fullName));
    }
    if (sortBy === "CODE_ASC") {
      return [...list].sort((a, b) =>
        (a.interview?.code ?? "").localeCompare(b.interview?.code ?? "")
      );
    }
    return list;
  }, [candidates, searchQuery, statusFilter, sortBy]);

  async function decideInterview(
    interviewId: string,
    decision: "DITERIMA" | "DITOLAK"
  ) {
    setActionBusy(interviewId);
    setError(null);
    try {
      const res = await fetch(`/api/v1/interviews/${interviewId}/decision`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          score: decision === "DITERIMA" ? 88 : 52,
          notes:
            decision === "DITERIMA"
              ? "Lulus evaluasi teknis dan budaya GSI"
              : "Belum memenuhi kualifikasi posisi saat ini",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Gagal menyimpan keputusan interview");
      } else {
        if (json.data?.provisionedInternAccount) {
          setProvisionedInfo(json.data.provisionedInternAccount);
        }
        await loadData();
      }
    } finally {
      setActionBusy(null);
    }
  }

  async function generateOfferingLetter(interviewId: string) {
    setActionBusy(interviewId);
    setError(null);
    try {
      const res = await fetch("/api/v1/offering-letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interviewId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(
          json?.error?.message ?? "Gagal membuat draf Offering Letter"
        );
      } else {
        await loadData();
      }
    } finally {
      setActionBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber="01"
        title="Kandidat & Keputusan Interview"
        subtitle="Isi data kandidat cukup sekali di sini — data otomatis dipakai untuk Offering Letter dan Kontrak"
        badgeText={`${candidates.length} Kandidat`}
        action={
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="btn-tactile inline-flex items-center justify-center h-10 px-5 rounded-[14px] bg-[#088491] text-[13px] font-bold text-white hover:bg-[#066A74] transition cursor-pointer"
          >
            {showForm ? "Tutup Form" : "+ Tambah Kandidat"}
          </button>
        }
      />

      {provisionedInfo ? (
        <div className="rounded-[15px] border border-[#86EFAC] bg-[#ECFDF5] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <KeyRound
              className="w-5 h-5 text-[#065F46] mt-0.5"
              strokeWidth={1.75}
            />
            <div>
              <p className="font-heading text-sm font-bold text-[#065F46]">
                Akun Portal Pemagang sudah siap dibagikan
              </p>
              <p className="text-xs text-[#065F46] mt-0.5 font-mono-code font-bold">
                Email: {provisionedInfo.email} · Kata Sandi Sementara:{" "}
                {provisionedInfo.temporaryPassword}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setProvisionedInfo(null)}
            className="text-xs font-bold text-[#065F46] underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      ) : null}

      {showForm ? (
        <CandidateForm
          mentors={mentors}
          tracks={tracks}
          onCreated={() => {
            setShowForm(false);
            loadData();
          }}
        />
      ) : null}

      {error ? (
        <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-5 py-3 text-[13px] font-semibold text-white">
          {error}
        </div>
      ) : null}

      {/* Search, Filter & Sort Toolbar (RAHMA v1.0) */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#334155] dark:text-[#CBD5E1] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama kandidat, email, NIK/NIM, kode interview, atau divisi..."
            className="w-full h-11 pl-10 pr-4 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#334155]/70 dark:placeholder:text-[#CBD5E1]/60 focus:border-[#088491] dark:focus:border-[#22D3EE] focus:outline-none transition"
          />
        </div>
        <select
          aria-label="Filter status keputusan"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-11 px-4 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#088491] focus:outline-none"
        >
          <option value="ALL">Semua Status</option>
          <option value="PENDING">Menunggu Keputusan</option>
          <option value="DITERIMA">Diterima</option>
          <option value="DITOLAK">Tidak Lolos</option>
        </select>
        <select
          aria-label="Urutkan kandidat"
          value={sortBy}
          onChange={(e) =>
            setSortBy(
              e.target.value as "NEWEST" | "NAME_ASC" | "NAME_DESC" | "CODE_ASC"
            )
          }
          className="h-11 px-4 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#088491] focus:outline-none"
        >
          <option value="NEWEST">Urutkan: Terbaru</option>
          <option value="NAME_ASC">Urutkan: Nama A–Z</option>
          <option value="NAME_DESC">Urutkan: Nama Z–A</option>
          <option value="CODE_ASC">Urutkan: Kode Dokumen</option>
        </select>
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            <div className="h-5 bg-[#E2E8F0] dark:bg-[#1E293B] rounded w-1/3" />
            <div className="h-12 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-[15px]" />
            <div className="h-12 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-[15px]" />
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {candidates.length === 0
                ? "Belum ada kandidat terdaftar"
                : "Tidak ada kandidat yang sesuai dengan filter pencarian"}
            </p>
            <p className="text-[13px] text-[#334155] dark:text-[#CBD5E1]">
              {candidates.length === 0
                ? "Klik tombol Tambah Kandidat untuk memulai proses rekrutmen."
                : "Coba ubah kata kunci atau reset filter status."}
            </p>
            {candidates.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("ALL");
                }}
                className="mt-2 inline-flex items-center h-9 px-4 rounded-[15px] bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
              >
                Reset Pencarian
              </button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] text-[11px] font-bold text-[#334155] dark:text-[#CBD5E1] uppercase tracking-wider">
                  <th className="px-5 py-3.5">Kode Interview</th>
                  <th className="px-5 py-3.5">Kandidat</th>
                  <th className="px-5 py-3.5">Divisi &amp; Mentor</th>
                  <th className="px-5 py-3.5">Keputusan</th>
                  <th className="px-5 py-3.5">Offering Letter</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#334155] text-sm">
                {filteredCandidates.map((c, idx) => (
                  <tr
                    key={c.id}
                    style={{ "--stagger": Math.min(idx, 10) } as React.CSSProperties}
                    className="animate-stagger-in hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 transition-colors duration-150"
                  >
                    <td className="px-5 py-4 font-mono-code text-xs font-bold text-[#0F172A] dark:text-[#7DD3FC] whitespace-nowrap">
                      {c.interview?.code ?? "-"}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setSelectedCandidateId(c.id)}
                        className="font-bold text-left text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#088491] dark:hover:text-[#22D3EE] hover:underline cursor-pointer"
                      >
                        {c.fullName}
                      </button>
                      <div className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                        {c.email} · {c.identityType} {c.identityNumber}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-[#1E293B] dark:text-[#E2E8F0]">
                        {c.division}
                      </div>
                      <div className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                        Mentor: {c.mentor.fullName}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        status={c.interview?.decision ?? "PENDING"}
                      />
                    </td>
                    <td className="px-5 py-4">
                      {c.interview?.offeringLetter ? (
                        <div className="space-y-1">
                          <span className="font-mono-code text-xs font-bold text-[#088491] dark:text-[#22D3EE] block">
                            {c.interview.offeringLetter.code}
                          </span>
                          <StatusBadge
                            status={c.interview.offeringLetter.status}
                          />
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                          Belum dibuat
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {c.interview?.decision === "PENDING" ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={actionBusy === c.interview.id}
                            onClick={() =>
                              decideInterview(c.interview!.id, "DITERIMA")
                            }
                            className="inline-flex items-center gap-1 h-9 px-3.5 rounded-[15px] bg-[#16A34A] text-xs font-bold text-white hover:bg-[#15803D] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Terima
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy === c.interview.id}
                            onClick={() =>
                              decideInterview(c.interview!.id, "DITOLAK")
                            }
                            className="inline-flex items-center gap-1 h-9 px-3.5 rounded-[15px] bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Tolak
                          </button>
                        </div>
                      ) : c.interview?.decision === "DITERIMA" &&
                        !c.interview.offeringLetter ? (
                        <button
                          type="button"
                          disabled={actionBusy === c.interview.id}
                          onClick={() =>
                            generateOfferingLetter(c.interview!.id)
                          }
                          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[15px] bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] cursor-pointer"
                        >
                          <FilePlus2 className="w-3.5 h-3.5" />
                          Buat Offering Letter
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                          {c.interview?.offeringLetter
                            ? "Lanjut ke Penawaran"
                            : "Tidak Lolos"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
