"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Upload } from "lucide-react";
import { CandidateDetailModal } from "@/components/CandidateDetailModal";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { StatusBadge } from "@/components/StatusBadge";
import { SignatureUploadModal } from "@/components/SignatureUploadModal";

interface InternRecord {
  id: string;
  candidateId: string;
  status: string;
  finalArchiveUrl: string | null;
  user?: { fullName: string; email: string };
  mentor: { fullName: string; email: string };
  candidate: {
    fullName?: string;
    division: string;
    track: { code: string; name: string };
    interview: {
      code: string;
      decision: string;
      offeringLetter: {
        id: string;
        code: string;
        status: string;
        isLocked: boolean;
        contract: {
          id: string;
          code: string;
          status: string;
          isLocked: boolean;
        } | null;
      } | null;
    } | null;
  };
}

export default function InternPortalPage() {
  const [records, setRecords] = useState<InternRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadTarget, setUploadTarget] = useState<{
    type: "OFFERING_LETTER" | "CONTRACT";
    id: string;
    code: string;
  } | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/interns");
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Gagal memuat profil");
      else setRecords(json.data ?? []);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const record = records[0];
  const ol = record?.candidate.interview?.offeringLetter;
  const contract = ol?.contract;

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber="05"
        title="Portal Pemagang (INTERN)"
        subtitle="Pantau progres seleksi, unduh Offering Letter & Kontrak Magang, serta unggah dokumen bertanda tangan"
        badgeText={record?.status ?? "CANDIDATE"}
      />

      {error ? (
        <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-5 py-3 text-[13px] font-semibold text-white">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-6 animate-pulse space-y-3">
          <div className="h-5 bg-[#E2E8F0] dark:bg-[#1E293B] rounded w-1/3" />
          <div className="h-16 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-[15px]" />
        </div>
      ) : !record ? (
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-12 text-center">
          <p className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Profil pemagang belum tersedia
          </p>
          <p className="text-[13px] text-[#334155] dark:text-[#CBD5E1] mt-1">
            Profil akan tertaut otomatis setelah HRD menetapkan status DITERIMA
            pada tahap interview.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Informasi Penempatan
              </h2>
              <StatusBadge status={record.status} />
            </div>
            <dl className="divide-y divide-[#E2E8F0] dark:divide-[#334155] text-sm">
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#334155] dark:text-[#CBD5E1] font-medium">
                  Nama Peserta
                </dt>
                <dd>
                  <button
                    type="button"
                    onClick={() => setSelectedCandidateId(record.candidateId)}
                    className="font-bold text-[#0F172A] dark:text-[#F8FAFC] underline decoration-[#CBD5E1] hover:text-[#088491] dark:hover:text-[#22D3EE] cursor-pointer"
                  >
                    {record.candidate.fullName ?? "Lihat Profil Lengkap"}
                  </button>
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#334155] dark:text-[#CBD5E1] font-medium">
                  Divisi
                </dt>
                <dd className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {record.candidate.division}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#334155] dark:text-[#CBD5E1] font-medium">
                  Jalur
                </dt>
                <dd className="font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                  {record.candidate.track.code}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#334155] dark:text-[#CBD5E1] font-medium">
                  PIC / Mentor
                </dt>
                <dd className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {record.mentor.fullName}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#334155] dark:text-[#CBD5E1] font-medium">
                  Kode Interview
                </dt>
                <dd className="font-mono-code font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {record.candidate.interview?.code}
                </dd>
              </div>
            </dl>
          </div>

          <div className="animate-stagger-in card-interactive bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-6 space-y-4">
            <h2 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Dokumen Penawaran &amp; Kontrak Saya
            </h2>

            {ol ? (
              <div className="border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {ol.code} (Offering Letter)
                  </div>
                  <div className="mt-1.5">
                    <StatusBadge status={ol.status} isLocked={ol.isLocked} />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {ol.isLocked ? (
                    <a
                      href={`/api/v1/offering-letters/${ol.id}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[15px] border border-[#088491] text-xs font-bold text-[#088491] hover:bg-[#ECFEFF]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Unduh
                    </a>
                  ) : null}
                  {ol.status === "LOCKED" ? (
                    <button
                      type="button"
                      onClick={() =>
                        setUploadTarget({
                          type: "OFFERING_LETTER",
                          id: ol.id,
                          code: ol.code,
                        })
                      }
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[15px] bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Unggah Signed
                    </button>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                Offering Letter sedang diproses oleh tim HC.
              </p>
            )}

            {contract ? (
              <div className="border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {contract.code} (Kontrak Magang)
                  </div>
                  <div className="mt-1.5">
                    <StatusBadge
                      status={contract.status}
                      isLocked={contract.isLocked}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {contract.isLocked ? (
                    <a
                      href={`/api/v1/contracts/${contract.id}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[15px] border border-[#088491] text-xs font-bold text-[#088491] hover:bg-[#ECFEFF]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Unduh
                    </a>
                  ) : null}
                  {contract.status === "LOCKED" ? (
                    <button
                      type="button"
                      onClick={() =>
                        setUploadTarget({
                          type: "CONTRACT",
                          id: contract.id,
                          code: contract.code,
                        })
                      }
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[15px] bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Unggah Signed
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {uploadTarget ? (
        <SignatureUploadModal
          documentType={uploadTarget.type}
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
