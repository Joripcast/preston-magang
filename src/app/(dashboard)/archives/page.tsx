"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { BookOpen, ExternalLink, FolderPlus, Search } from "lucide-react";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";

interface InternArchiveRow {
  id: string;
  finalArchiveUrl: string;
  user: { fullName: string };
  mentor: { fullName: string };
  candidate: { division: string; startDate: string; endDate: string };
}

interface CustomArchiveRow {
  id: string;
  entityType: string;
  filePath: string;
  tags: string[];
  createdAt: string;
  creator: { fullName: string; role: string };
}

export default function ArchivesPage() {
  const [internArchives, setInternArchives] = useState<InternArchiveRow[]>([]);
  const [customArchives, setCustomArchives] = useState<CustomArchiveRow[]>([]);
  const [role, setRole] = useState("EMPLOYEE");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [filePath, setFilePath] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [archRes, meRes] = await Promise.all([
        fetch("/api/v1/archives"),
        fetch("/api/v1/auth/me"),
      ]);
      const [archJson, meJson] = await Promise.all([archRes.json(), meRes.json()]);
      if (archRes.ok && archJson.data) {
        setInternArchives(archJson.data.internArchives ?? []);
        setCustomArchives(archJson.data.customArchives ?? []);
      }
      if (meRes.ok && meJson.data?.role) {
        setRole(meJson.data.role);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const tags = tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch("/api/v1/archives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, filePath, tags }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Gagal menyimpan arsip");
      } else {
        setCustomArchives((cur) => [json.data, ...cur]);
        setTitle("");
        setFilePath("");
        setTagsRaw("");
        setShowForm(false);
      }
    } finally {
      setSaving(false);
    }
  }

  const q = search.trim().toLowerCase();
  const filteredInterns = useMemo(
    () =>
      internArchives.filter(
        (a) =>
          !q ||
          a.user.fullName.toLowerCase().includes(q) ||
          a.candidate.division.toLowerCase().includes(q) ||
          a.mentor.fullName.toLowerCase().includes(q)
      ),
    [internArchives, q]
  );

  const filteredCustom = useMemo(
    () =>
      customArchives.filter(
        (a) =>
          !q ||
          a.entityType.toLowerCase().includes(q) ||
          a.creator.fullName.toLowerCase().includes(q) ||
          (Array.isArray(a.tags) &&
            a.tags.some((t) => String(t).toLowerCase().includes(q)))
      ),
    [customArchives, q]
  );

  const canCreate = role !== "EMPLOYEE" && role !== "INTERN";

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber="10"
        title="Repositori Knowledge Transfer"
        subtitle="Arsip laporan akhir, riset, dan dokumentasi proyek pemagang PT Global Service Indonesia"
        badgeText={`${internArchives.length + customArchives.length} Arsip`}
        action={
          canCreate ? (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="btn-tactile inline-flex items-center gap-2 h-10 px-5 rounded-[14px] bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              {showForm ? "Tutup Form" : "+ Tambah Arsip"}
            </button>
          ) : null
        }
      />

      {showForm ? (
        <form
          onSubmit={handleCreate}
          className="animate-modal-in bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-5 space-y-4 shadow-xs"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul proyek / riset"
              className="h-11 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-sm"
            />
            <input
              type="url"
              required
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              placeholder="https://sharepoint.gsi.co.id/..."
              className="h-11 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-sm font-mono-code"
            />
            <input
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="Tag (pisah koma, mis: Frontend, React)"
              className="h-11 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-sm"
            />
          </div>
          {error ? (
            <div className="text-xs font-bold text-[#DC2626]">{error}</div>
          ) : null}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="btn-tactile h-10 px-5 rounded-full bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] cursor-pointer"
            >
              {saving ? "Menyimpan..." : "Simpan ke Repositori"}
            </button>
          </div>
        </form>
      ) : null}

      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-4 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-[#334155] dark:text-[#CBD5E1] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul arsip, nama pemagang, mentor, divisi, atau tag..."
            className="w-full h-11 pl-10 pr-4 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="h-40 rounded-[22px] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCustom.map((item) => (
            <div
              key={item.id}
              className="card-interactive bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-5 flex flex-col justify-between gap-3 shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                  <BookOpen className="w-4 h-4" />
                  ARSIP PROYEK
                </div>
                <h3 className="font-heading text-base font-bold">{item.entityType}</h3>
                <div className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                  Diunggah oleh {item.creator.fullName} ({item.creator.role})
                </div>
                {Array.isArray(item.tags) && item.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full bg-[#ECFEFF] dark:bg-[#1E293B] text-[10.5px] font-bold text-[#088491] dark:text-[#22D3EE]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
              <a
                href={item.filePath}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#088491] dark:text-[#22D3EE] hover:underline"
              >
                Buka Dokumen Arsip
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}

          {filteredInterns.map((item) => (
            <div
              key={item.id}
              className="card-interactive bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-5 flex flex-col justify-between gap-3 shadow-xs"
            >
              <div className="space-y-1.5">
                <div className="text-xs font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                  KNOWLEDGE TRANSFER PEMAGANG
                </div>
                <h3 className="font-heading text-base font-bold">{item.user.fullName}</h3>
                <div className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                  {item.candidate.division} · Mentor: {item.mentor.fullName}
                </div>
              </div>
              <a
                href={item.finalArchiveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#088491] dark:text-[#22D3EE] hover:underline"
              >
                Buka Arsip Pemagang
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
