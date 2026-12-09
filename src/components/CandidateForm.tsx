"use client";

import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";

interface OptionItem {
  id: string;
  label: string;
}

const INPUT_BASE =
  "h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-4 text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#334155]/70 dark:placeholder:text-[#CBD5E1]/60 focus:border-[#088491] dark:focus:border-[#22D3EE] focus:outline-none transition";

const INPUT_ERR =
  "h-11 rounded-[15px] border border-[#DC2626] bg-[#FFFDFD] dark:bg-[#450A0A]/40 px-4 text-[13px] font-bold text-[#991B1B] dark:text-[#FCA5A5] focus:outline-none transition";

export function CandidateForm({
  mentors,
  tracks,
  onCreated,
}: {
  mentors: OptionItem[];
  tracks: OptionItem[];
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    identityNumber: "",
    identityType: "NIM" as "NIK" | "NIM",
    phone: "",
    division: "",
    mentorId: mentors[0]?.id ?? "",
    trackId: tracks[0]?.id ?? "",
    startDate: "",
    endDate: "",
    compensationAmount: "2500000",
    workingHours: "08:00 - 17:00 WIB (Senin-Jumat)",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (
      form.startDate &&
      form.endDate &&
      new Date(form.endDate) <= new Date(form.startDate)
    ) {
      setFieldErrors({
        endDate: ["Tanggal selesai harus lebih besar dari tanggal mulai"],
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/candidates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          mentorId: form.mentorId || mentors[0]?.id,
          trackId: form.trackId || tracks[0]?.id,
          compensationAmount: Number(form.compensationAmount),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Gagal menyimpan kandidat");
        if (json?.error?.details?.fieldErrors) {
          setFieldErrors(json.error.details.fieldErrors);
        }
        setLoading(false);
        return;
      }

      setForm((prev) => ({
        ...prev,
        fullName: "",
        email: "",
        identityNumber: "",
        phone: "",
        division: "",
      }));
      setLoading(false);
      onCreated();
    } catch {
      setError("Gagal terhubung ke server PRESTON");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="animate-modal-in bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-6 space-y-5"
    >
      <div className="border-b border-[#E2E8F0] dark:border-[#334155] pb-4">
        <h2 className="font-heading text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Input Data Kandidat &amp; Interview
        </h2>
        <p className="text-[12px] font-semibold text-[#334155] dark:text-[#CBD5E1] mt-0.5">
          Isi data kandidat satu kali; data otomatis mengalir ke Offering Letter dan Kontrak Magang.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Nama Lengkap
          </label>
          <input
            type="text"
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="Raka Mahendra"
            className={fieldErrors.fullName ? INPUT_ERR : INPUT_BASE}
          />
          {fieldErrors.fullName ? (
            <span className="text-xs font-bold text-[#DC2626]">
              {fieldErrors.fullName[0]}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Email
          </label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="raka.mahendra@kampus.ac.id"
            className={fieldErrors.email ? INPUT_ERR : INPUT_BASE}
          />
          {fieldErrors.email ? (
            <span className="text-xs font-bold text-[#DC2626]">
              {fieldErrors.email[0]}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Jenis &amp; Nomor Identitas
          </label>
          <div className="flex gap-2">
            <select
              value={form.identityType}
              onChange={(e) =>
                setForm({
                  ...form,
                  identityType: e.target.value as "NIK" | "NIM",
                })
              }
              className="h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3 text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#088491] focus:outline-none"
            >
              <option value="NIM">NIM</option>
              <option value="NIK">NIK</option>
            </select>
            <input
              type="text"
              required
              value={form.identityNumber}
              onChange={(e) =>
                setForm({ ...form, identityNumber: e.target.value })
              }
              placeholder="21060120140099"
              className={`${INPUT_BASE} flex-1 font-mono-code`}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Nomor Telepon
          </label>
          <input
            type="text"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="081284719283"
            className={`${INPUT_BASE} font-mono-code`}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Divisi Penempatan
          </label>
          <input
            type="text"
            required
            value={form.division}
            onChange={(e) => setForm({ ...form, division: e.target.value })}
            placeholder="Digital Solution — Engineering"
            className={INPUT_BASE}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            PIC / Mentor
          </label>
          <select
            required
            value={form.mentorId || mentors[0]?.id || ""}
            onChange={(e) => setForm({ ...form, mentorId: e.target.value })}
            className={INPUT_BASE}
          >
            {mentors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Jalur Program (Policy Router)
          </label>
          <select
            required
            value={form.trackId || tracks[0]?.id || ""}
            onChange={(e) => setForm({ ...form, trackId: e.target.value })}
            className={INPUT_BASE}
          >
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Kompensasi / Uang Saku (IDR / Bulan)
          </label>
          <input
            type="number"
            min={0}
            required
            value={form.compensationAmount}
            onChange={(e) =>
              setForm({ ...form, compensationAmount: e.target.value })
            }
            className={`${INPUT_BASE} font-mono-code`}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Tanggal Mulai Magang
          </label>
          <input
            type="date"
            required
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            className={`${INPUT_BASE} font-mono-code`}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label
            className={`text-[12px] font-bold ${
              fieldErrors.endDate
                ? "text-[#DC2626]"
                : "text-[#0F172A] dark:text-[#F8FAFC]"
            }`}
          >
            Tanggal Selesai Magang
          </label>
          <input
            type="date"
            required
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            className={`${
              fieldErrors.endDate ? INPUT_ERR : INPUT_BASE
            } font-mono-code`}
          />
          {fieldErrors.endDate ? (
            <span className="text-xs font-bold text-[#DC2626]">
              {fieldErrors.endDate[0]}
            </span>
          ) : null}
        </div>

        <div className="md:col-span-2 flex flex-col gap-2">
          <label className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Jam Kerja
          </label>
          <input
            type="text"
            required
            value={form.workingHours}
            onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
            className={INPUT_BASE}
          />
        </div>
      </div>

      {error ? (
        <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-4 py-2.5 text-[13px] font-semibold text-white">
          {error}
        </div>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 h-11 px-5 rounded-[15px] bg-[#088491] text-[13px] font-bold text-white hover:bg-[#066A74] active:scale-[0.98] disabled:opacity-60 transition cursor-pointer"
        >
          <UserPlus className="w-4 h-4" strokeWidth={1.75} />
          {loading ? "Menyimpan..." : "Simpan Kandidat & Mulai Interview"}
        </button>
      </div>
    </form>
  );
}
