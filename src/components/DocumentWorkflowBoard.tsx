"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Award,
  Check,
  Download,
  FileCheck,
  FilePlus2,
  Lock,
  Printer,
  Search,
  Send,
  Upload,
  X,
} from "lucide-react";
import { PageHeaderBanner } from "./PageHeaderBanner";
import { StatusBadge } from "./StatusBadge";
import { SignatureUploadModal } from "./SignatureUploadModal";
import { CandidateDetailModal } from "./CandidateDetailModal";

interface DocumentItem {
  id: string;
  code: string;
  status: string;
  isLocked: boolean;
  approvalNotes: string | null;
  fileUrl: string | null;
  interview?: { candidate?: { id: string } };
  offeringLetter?: { interview?: { candidate?: { id: string } } };
  snapshotData: {
    candidateName: string;
    candidateEmail: string;
    division: string;
    mentorName: string;
    startDate: string;
    endDate: string;
    compensationAmount: number;
  };
  contract?: { id: string; code: string; status: string } | null;
  intern?: {
    id: string;
    status: string;
    exitClearanceStatus: string;
    exitClearanceChecksum: string | null;
    exitHandoverStatus: string | null;
  } | null;
}

function getAccentColor(status: string): string {
  switch (status) {
    case "SIGNED":
    case "APPROVED":
      return "bg-[#16A34A]";
    case "PENDING_APPROVAL":
    case "PENDING_SIGNATURE_VERIFICATION":
    case "REVISION_NEEDED":
      return "bg-[#F68400]";
    case "LOCKED":
      return "bg-[#0F172A] dark:bg-[#22D3EE]";
    default:
      return "bg-[#088491]";
  }
}

export function DocumentWorkflowBoard({
  kind,
  title,
  subtitle,
}: {
  kind: "OFFERING_LETTER" | "CONTRACT";
  title: string;
  subtitle: string;
}) {
  const [items, setItems] = useState<DocumentItem[]>([]);
  const [role, setRole] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<DocumentItem | null>(null);
  const [rejectNotes, setRejectNotes] = useState("");
  const [uploadTarget, setUploadTarget] = useState<DocumentItem | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "NAME_ASC" | "CODE_ASC">("NEWEST");

  const apiBase =
    kind === "OFFERING_LETTER"
      ? "/api/v1/offering-letters"
      : "/api/v1/contracts";
  const printType = kind === "OFFERING_LETTER" ? "offering-letter" : "contract";

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docsRes, meRes] = await Promise.all([
        fetch(apiBase),
        fetch("/api/v1/auth/me"),
      ]);
      const [docsJson, meJson] = await Promise.all([
        docsRes.json(),
        meRes.json(),
      ]);
      if (!docsRes.ok) {
        setError(docsJson?.error?.message ?? "Gagal memuat daftar dokumen");
      } else {
        setItems(docsJson.data ?? []);
      }
      if (meRes.ok && meJson.data?.role) {
        setRole(meJson.data.role);
      }
    } catch {
      setError("Gagal terhubung ke server PRESTON");
    } finally {
      setLoading(false);
    }
  }, [apiBase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((doc) => {
      if (statusFilter !== "ALL" && doc.status !== statusFilter) return false;
      if (!q) return true;
      return (
        doc.code.toLowerCase().includes(q) ||
        doc.snapshotData.candidateName.toLowerCase().includes(q) ||
        doc.snapshotData.division.toLowerCase().includes(q) ||
        doc.snapshotData.mentorName.toLowerCase().includes(q)
      );
    });
    if (sortBy === "NAME_ASC") {
      return [...list].sort((a, b) =>
        a.snapshotData.candidateName.localeCompare(b.snapshotData.candidateName)
      );
    }
    if (sortBy === "CODE_ASC") {
      return [...list].sort((a, b) => a.code.localeCompare(b.code));
    }
    return list;
  }, [items, searchQuery, statusFilter, sortBy]);

  async function submitDraft(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/${id}/submit`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Gagal mengajukan draf");
      else await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function approveDoc(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE" }),
      });
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Gagal menyetujui dokumen");
      else await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function confirmReject() {
    if (!rejectTarget) return;
    if (!rejectNotes.trim()) {
      setError("Catatan revisi wajib diisi saat menolak dokumen.");
      return;
    }
    setBusyId(rejectTarget.id);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/${rejectTarget.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REJECT", notes: rejectNotes }),
      });
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Gagal menolak dokumen");
      else {
        setRejectTarget(null);
        setRejectNotes("");
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function verifySignature(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/${id}/signature/verify`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok)
        setError(json?.error?.message ?? "Gagal memverifikasi tanda tangan");
      else await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function createContractFromOl(offeringLetterId: string) {
    setBusyId(offeringLetterId);
    setError(null);
    try {
      const res = await fetch("/api/v1/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offeringLetterId }),
      });
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Gagal membuat draf kontrak magang");
      else await loadData();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber={kind === "OFFERING_LETTER" ? "02" : "03"}
        title={title}
        subtitle={subtitle}
        badgeText={`${items.length} Dokumen`}
      />

      {error ? (
        <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-5 py-3 text-[13px] font-semibold text-white">
          {error}
        </div>
      ) : null}

      {/* Search, Filter & Sort Toolbar (RAHMA v1.0) */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-4 flex flex-col md:flex-row gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#334155] dark:text-[#CBD5E1] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama peserta, kode dokumen, divisi, atau mentor..."
            className="w-full h-11 pl-10 pr-4 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#334155]/70 dark:placeholder:text-[#CBD5E1]/60 focus:border-[#088491] dark:focus:border-[#22D3EE] focus:outline-none transition"
          />
        </div>
        <select
          aria-label="Filter status dokumen"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-11 px-4 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#088491] focus:outline-none"
        >
          <option value="ALL">Semua Status</option>
          <option value="DRAFT">Draf</option>
          <option value="PENDING_APPROVAL">Menunggu Persetujuan</option>
          <option value="REVISION_NEEDED">Perlu Revisi</option>
          <option value="LOCKED">Terkunci (Siap TTD)</option>
          <option value="PENDING_SIGNATURE_VERIFICATION">Perlu Cek TTD</option>
          <option value="SIGNED">Sudah Ditandatangani</option>
        </select>
        <select
          aria-label="Urutkan dokumen"
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as "NEWEST" | "NAME_ASC" | "CODE_ASC")
          }
          className="h-11 px-4 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#088491] focus:outline-none"
        >
          <option value="NEWEST">Urutkan: Terbaru</option>
          <option value="NAME_ASC">Urutkan: Nama A–Z</option>
          <option value="CODE_ASC">Urutkan: Kode Dokumen</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px]"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-12 text-center space-y-2">
          <p className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {items.length === 0
              ? "Belum ada dokumen tersedia"
              : "Tidak ada dokumen yang sesuai dengan pencarian"}
          </p>
          <p className="text-[13px] text-[#334155] dark:text-[#CBD5E1]">
            {items.length === 0
              ? "Dokumen dibuat otomatis dari tahap sebelumnya yang telah lulus gatekeeper."
              : "Coba ubah kata kunci atau reset filter status."}
          </p>
          {items.length > 0 ? (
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
        <div className="space-y-4">
          {filteredItems.map((doc, idx) => (
            <div
              key={doc.id}
              style={{ "--stagger": Math.min(idx, 10) } as React.CSSProperties}
              className="animate-stagger-in card-interactive relative overflow-hidden bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] pl-6 pr-5 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-xs hover:shadow-md"
            >
              <div
                aria-hidden="true"
                className={`absolute left-0 top-0 bottom-0 w-[10px] rounded-l-[5px] ${getAccentColor(
                  doc.status
                )}`}
              />

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono-code text-[12px] font-bold text-[#0F172A] dark:text-[#7DD3FC] bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] px-2.5 py-0.5 rounded-[8px]">
                    {doc.code}
                  </span>
                  <StatusBadge status={doc.status} isLocked={doc.isLocked} />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const cid =
                      doc.interview?.candidate?.id ??
                      doc.offeringLetter?.interview?.candidate?.id;
                    if (cid) setSelectedCandidateId(cid);
                  }}
                  className="font-heading text-[16px] font-bold text-left text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#088491] dark:hover:text-[#22D3EE] hover:underline cursor-pointer"
                >
                  {doc.snapshotData.candidateName}
                </button>
                <div className="text-[13px] font-medium text-[#334155] dark:text-[#CBD5E1]">
                  {doc.snapshotData.division} · Mentor:{" "}
                  {doc.snapshotData.mentorName} · Periode:{" "}
                  <span className="font-mono-code font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {doc.snapshotData.startDate} s/d {doc.snapshotData.endDate}
                  </span>
                </div>
                {doc.approvalNotes && doc.status === "REVISION_NEEDED" ? (
                  <div className="mt-2 rounded-[15px] border border-[#FECACA] bg-[#FFFDFD] dark:bg-[#450A0A]/40 px-3.5 py-2 text-[12px] font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                    <span className="font-bold">Catatan Revisi:</span>{" "}
                    {doc.approvalNotes}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {role === "HRD" &&
                (doc.status === "DRAFT" || doc.status === "REVISION_NEEDED") ? (
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => submitDraft(doc.id)}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-[#088491] text-[12px] font-bold text-white hover:bg-[#066A74] active:scale-[0.98] cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Ajukan Approval
                  </button>
                ) : null}

                {role === "HR_MANAGER" && doc.status === "PENDING_APPROVAL" ? (
                  <>
                    <button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => approveDoc(doc.id)}
                      className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-[#16A34A] text-[12px] font-bold text-white hover:bg-[#15803D] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Setujui &amp; Kunci
                    </button>
                    <button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => {
                        setRejectTarget(doc);
                        setRejectNotes("");
                      }}
                      className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-[#FEF2F2] border border-[#FCA5A5] text-[12px] font-bold text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Tolak / Revisi
                    </button>
                  </>
                ) : null}

                {doc.isLocked ? (
                  <>
                    <a
                      href={`${apiBase}/${doc.id}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-white dark:bg-[#1E293B] border border-[#088491] dark:border-[#22D3EE] text-[12px] font-bold text-[#088491] dark:text-[#22D3EE] hover:bg-[#ECFEFF]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Unduh PDF
                    </a>
                    <Link
                      href={`/print/${printType}/${doc.id}`}
                      className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E2E8F0]"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Cetak / Polosan
                    </Link>

                    {kind === "CONTRACT" && doc.status === "SIGNED" && doc.intern ? (
                      doc.intern.exitClearanceStatus === "CLEARED" &&
                      doc.intern.exitClearanceChecksum ? (
                        <a
                          href={`/api/v1/interns/${doc.intern.id}/certificate`}
                          target="_blank"
                          rel="noreferrer"
                          title={`SHA-256 Verified: ${doc.intern.exitClearanceChecksum}`}
                          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-[#0A7B83] text-[12px] font-bold text-white hover:bg-[#08636A]"
                        >
                          <Award className="w-3.5 h-3.5" />
                          Sertifikat Kelulusan (PDF)
                        </a>
                      ) : (
                        <span
                          title="Terkunci: Menunggu webhook derby.handover.verified dengan SHA-256 checksum berstatus VERIFIED & LOCKED dari DERBY"
                          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-[#FFFBEB] dark:bg-[#451A03]/40 border border-[#FDE68A] dark:border-[#92400E] text-[12px] font-bold text-[#92400E] dark:text-[#FCD34D] cursor-not-allowed"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          Sertifikat Terkunci (Menunggu DERBY)
                        </span>
                      )
                    ) : null}
                  </>
                ) : null}

                {role === "HRD" && doc.status === "LOCKED" ? (
                  <button
                    type="button"
                    onClick={() => setUploadTarget(doc)}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-[#0F172A] dark:bg-[#22D3EE] text-[12px] font-bold text-white dark:text-[#0F172A] hover:opacity-90 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Unggah PDF Bertanda Tangan
                  </button>
                ) : null}

                {role === "HRD" &&
                doc.status === "PENDING_SIGNATURE_VERIFICATION" ? (
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => verifySignature(doc.id)}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-[#16A34A] text-[12px] font-bold text-white hover:bg-[#15803D] cursor-pointer"
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    Verifikasi Tanda Tangan
                  </button>
                ) : null}

                {kind === "OFFERING_LETTER" &&
                role === "HRD" &&
                doc.status === "SIGNED" &&
                !doc.contract ? (
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => createContractFromOl(doc.id)}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-[#088491] text-[12px] font-bold text-white hover:bg-[#066A74] cursor-pointer"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    Terbitkan Kontrak Magang
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && typeof document !== "undefined"
        ? createPortal(
            <div className="animate-fade-in fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
              <div className="animate-modal-in w-full max-w-md bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[24px] p-6 shadow-2xl space-y-4">
                <h3 className="font-heading text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Tolak / Minta Revisi ({rejectTarget.code})
                </h3>
                <div className="flex flex-col gap-2">
                  <label className="text-[12px] font-bold text-[#DC2626]">
                    Catatan Revisi (Wajib Diisi)
                  </label>
                  <textarea
                    rows={3}
                    value={rejectNotes}
                    onChange={(e) => setRejectNotes(e.target.value)}
                    placeholder="Jelaskan bagian yang perlu diperbaiki oleh HRD..."
                    className="rounded-[15px] border border-[#DC2626] bg-[#FFFDFD] dark:bg-[#1E293B] px-3.5 py-2.5 text-[13px] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRejectTarget(null)}
                    className="h-11 px-5 rounded-[15px] bg-[#F1F5F9] border border-[#CBD5E1] text-[13px] font-bold text-[#0F172A] cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={confirmReject}
                    className="h-11 px-5 rounded-[15px] bg-[#DC2626] text-[13px] font-bold text-white hover:bg-[#B91C1C] cursor-pointer"
                  >
                    Kirim Revisi
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {uploadTarget ? (
        <SignatureUploadModal
          documentType={kind}
          documentId={uploadTarget.id}
          documentCode={uploadTarget.code}
          onClose={() => setUploadTarget(null)}
          onSuccess={loadData}
        />
      ) : null}

      {selectedCandidateId ? (
        <CandidateDetailModal
          candidateId={selectedCandidateId}
          onClose={() => setSelectedCandidateId(null)}
        />
      ) : null}
    </div>
  );
}
