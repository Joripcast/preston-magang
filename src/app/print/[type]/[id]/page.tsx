"use client";

import { useEffect, useState, use } from "react";
import { Printer } from "lucide-react";

interface PrintDoc {
  code: string;
  status: string;
  approvedAt: string | null;
  snapshotData: {
    candidateName: string;
    candidateEmail: string;
    identityType: string;
    identityNumber: string;
    division: string;
    mentorName: string;
    trackCode: string;
    startDate: string;
    endDate: string;
    compensationAmount: number;
    workingHours: string;
    customNotes?: string | null;
  };
}

export default function PrintDocumentPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = use(params);
  const [doc, setDoc] = useState<PrintDoc | null>(null);
  const [bwEco, setBwEco] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const endpoint =
      type === "offering-letter"
        ? `/api/v1/offering-letters/${id}`
        : `/api/v1/contracts/${id}`;
    fetch(endpoint)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) setError(json?.error?.message ?? "Dokumen tidak ditemukan");
        else setDoc(json.data);
      })
      .catch(() => setError("Gagal memuat dokumen cetak"));
  }, [type, id]);

  const title =
    type === "offering-letter"
      ? "SURAT PENAWARAN PEMAGANGAN (OFFERING LETTER)"
      : "PERJANJIAN PEMAGANGAN (PKWT / KONTRAK)";

  return (
    <div
      data-print-mode={bwEco ? "bw-eco" : "standard"}
      className="min-h-[100dvh] bg-slate-100 py-8 px-4"
    >
      <div className="no-print max-w-3xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={bwEco}
            onChange={(e) => setBwEco(e.target.checked)}
            className="rounded border-slate-300 text-teal-700"
          />
          Mode Cetak Hitam-Putih Hemat Tinta (&ldquo;Polosan&rdquo;)
        </label>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Cetak Dokumen
        </button>
      </div>

      {error ? (
        <div className="max-w-3xl mx-auto bg-white border border-rose-200 rounded-xl p-6 text-sm text-rose-800">
          {error}
        </div>
      ) : !doc ? (
        <div className="max-w-3xl mx-auto bg-white rounded-xl p-8 animate-pulse space-y-4">
          <div className="h-6 bg-slate-200 rounded w-1/2" />
          <div className="h-4 bg-slate-100 rounded w-full" />
          <div className="h-4 bg-slate-100 rounded w-3/4" />
        </div>
      ) : (
        <article className="print-sheet max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-10 shadow-sm text-slate-900">
          <header className="border-b-2 border-slate-900 pb-4 mb-6">
            <h1 className="text-lg font-bold tracking-tight">
              PT GLOBAL SERVICE INDONESIA (GSI)
            </h1>
            <p className="text-xs text-slate-600">
              Digital Solution &amp; Human Capital — Dokumen Resmi Nirkertas PRESTON
            </p>
          </header>

          <div className="text-center mb-8">
            <h2 className="text-base font-bold uppercase tracking-wide">
              {title}
            </h2>
            <p className="text-xs font-mono-code text-slate-600 mt-1">
              Nomor: {doc.code} · Status: {doc.status}
            </p>
          </div>

          <dl className="divide-y divide-slate-200 text-sm">
            {[
              ["Nama Lengkap", doc.snapshotData.candidateName],
              [
                `Identitas (${doc.snapshotData.identityType})`,
                doc.snapshotData.identityNumber,
              ],
              ["Email", doc.snapshotData.candidateEmail],
              ["Jalur Program", doc.snapshotData.trackCode],
              ["Divisi Penempatan", doc.snapshotData.division],
              ["PIC / Mentor", doc.snapshotData.mentorName],
              [
                "Periode Magang",
                `${doc.snapshotData.startDate} s/d ${doc.snapshotData.endDate}`,
              ],
              ["Jam Kerja", doc.snapshotData.workingHours],
              [
                "Kompensasi",
                new Intl.NumberFormat("id-ID", {
                  style: "currency",
                  currency: "IDR",
                  maximumFractionDigits: 0,
                }).format(doc.snapshotData.compensationAmount) + " / bulan",
              ],
            ].map(([label, val]) => (
              <div
                key={label}
                className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2"
              >
                <dt className="font-medium text-slate-600">{label}</dt>
                <dd className="sm:col-span-2 font-medium text-slate-900">
                  {val}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-16 grid grid-cols-2 gap-12 text-center text-xs">
            <div className="pt-14 border-t border-slate-400">
              Pihak Pertama (PT GSI — Head HC)
            </div>
            <div className="pt-14 border-t border-slate-400">
              Pihak Kedua ({doc.snapshotData.candidateName})
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
