"use client";

import { useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { FileUp, X } from "lucide-react";

export function SignatureUploadModal({
  documentType,
  documentId,
  documentCode,
  onClose,
  onSuccess,
}: {
  documentType: "OFFERING_LETTER" | "CONTRACT";
  documentId: string;
  documentCode: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const endpointBase =
    documentType === "OFFERING_LETTER" ? "offering-letters" : "contracts";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!file) {
      setError("Pilih file PDF bertanda tangan terlebih dahulu.");
      return;
    }
    if (file.type && file.type !== "application/pdf") {
      setError("Format file wajib berupa PDF (application/pdf).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran file PDF maksimal 10 MB.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(
        `/api/v1/${endpointBase}/${documentId}/signature`,
        {
          method: "POST",
          body: formData,
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(
          json?.error?.message ?? "Gagal mengunggah dokumen bertanda tangan."
        );
        setLoading(false);
        return;
      }

      onSuccess();
      onClose();
    } catch {
      setError("Terjadi kesalahan jaringan saat mengunggah PDF.");
      setLoading(false);
    }
  }

  const modalNode = (
    <div className="animate-fade-in fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
      <div className="animate-modal-in w-full max-w-md bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[24px] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
              {documentCode}
            </p>
            <h3 className="font-heading text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
              Unggah Berkas Bertanda Tangan
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[8px] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="signed-pdf"
              className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              File PDF Bertanda Tangan (Maks. 10 MB)
            </label>
            <input
              id="signed-pdf"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-[#1E293B] dark:text-[#E2E8F0] file:mr-3 file:h-9 file:px-4 file:rounded-[15px] file:border file:border-[#CBD5E1] dark:file:border-[#475569] file:text-[12px] file:font-bold file:bg-[#F1F5F9] dark:file:bg-[#1E293B] file:text-[#0F172A] dark:file:text-[#F8FAFC] hover:file:bg-[#E2E8F0] cursor-pointer"
            />
          </div>

          {error ? (
            <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-4 py-2.5 text-[13px] font-semibold text-white">
              {error}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-[15px] bg-[#F1F5F9] border border-[#CBD5E1] text-[13px] font-bold text-[#0F172A] hover:bg-[#E2E8F0] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-[15px] bg-[#088491] text-[13px] font-bold text-white hover:bg-[#066A74] active:scale-[0.98] disabled:opacity-60 transition cursor-pointer"
            >
              <FileUp className="w-4 h-4" strokeWidth={1.75} />
              {loading ? "Mengunggah..." : "Unggah PDF"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalNode, document.body);
}
