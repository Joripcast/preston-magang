"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FolderPlus,
  Loader2,
  Search,
  ThumbsUp,
} from "lucide-react";
import { launchFleetSso } from "@/components/GsiFleetAppSwitcher";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { StatusBadge } from "@/components/StatusBadge";
import type { DerbyKnowledgeTransferCitation } from "@/lib/derby-bridge-client";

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

const DOC_TYPE_LABELS: Record<string, string> = {
  ALL: "Semua Kategori",
  RESEARCH_PAPER: "Hasil Penelitian",
  TECH_ARTICLE: "Artikel Teknis",
  INTERN_REPORT: "Laporan Proyek Magang",
  SOP_CASE_STUDY: "Studi Kasus & SOP",
  ARCHITECTURE_NOTE: "Catatan Arsitektur",
};

export default function ArchivesPage() {
  const [internArchives, setInternArchives] = useState<InternArchiveRow[]>([]);
  const [customArchives, setCustomArchives] = useState<CustomArchiveRow[]>([]);
  const [derbyItems, setDerbyItems] = useState<DerbyKnowledgeTransferCitation[]>([]);
  const [derbyAvailable, setDerbyAvailable] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [docTypeFilter, setDocTypeFilter] = useState("ALL");
  const [role, setRole] = useState("EMPLOYEE");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [filePath, setFilePath] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [launchingDerby, setLaunchingDerby] = useState(false);
  const [derbyBaseUrl, setDerbyBaseUrl] = useState("http://localhost:3001");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [archRes, meRes, manifestRes] = await Promise.all([
        fetch("/api/v1/archives"),
        fetch("/api/v1/auth/me"),
        fetch("/api/v1/fleet/manifest").catch(() => null),
      ]);
      const [archJson, meJson] = await Promise.all([archRes.json(), meRes.json()]);
      if (archRes.ok && archJson.data) {
        setInternArchives(archJson.data.internArchives ?? []);
        setCustomArchives(archJson.data.customArchives ?? []);
        setDerbyItems(archJson.data.derbyKnowledge?.items ?? []);
        setDerbyAvailable(Boolean(archJson.data.derbyKnowledge?.available));
      }
      if (meRes.ok && meJson.data?.role) {
        setRole(meJson.data.role);
      }
      if (manifestRes && manifestRes.ok) {
        const manifestJson = await manifestRes.json();
        const derbyApp = (
          manifestJson?.data?.apps as Array<{ id: string; url: string }> | undefined
        )?.find((a) => a.id === "DERBY");
        if (derbyApp?.url) setDerbyBaseUrl(derbyApp.url.replace(/\/+$/, ""));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleOpenDerbyKnowledgeTransfer() {
    setLaunchingDerby(true);
    setError(null);
    try {
      await launchFleetSso("DERBY", "/app/knowledge-transfer");
    } catch {
      window.open(`${derbyBaseUrl}/app/knowledge-transfer`, "_blank", "noopener,noreferrer");
      setLaunchingDerby(false);
    }
  }

  useEffect(() => {
    void loadData();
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

  const filteredDerby = useMemo(
    () =>
      derbyItems.filter((item) => {
        if (docTypeFilter !== "ALL" && item.docType !== docTypeFilter) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          (item.author?.name ?? "").toLowerCase().includes(q) ||
          (item.divisionCode ?? "").toLowerCase().includes(q) ||
          (item.cohortTrack ?? "").toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q))
        );
      }),
    [derbyItems, docTypeFilter, q]
  );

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
  const totalCount = derbyItems.length + internArchives.length + customArchives.length;

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber="10"
        title="Repositori Knowledge Transfer"
        subtitle="Menyitasi langsung repositori Knowledge Transfer DERBY di PRESTON — buka DERBY hanya jika perlu rincian penuh"
        badgeText={`${totalCount} Dokumen`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={launchingDerby}
              onClick={() => void handleOpenDerbyKnowledgeTransfer()}
              className="btn-tactile inline-flex items-center gap-2 h-10 px-4 rounded-[14px] border border-[#D97706] text-xs font-bold text-[#B45309] dark:text-[#FBBF24] bg-[#FFFBEB] dark:bg-[#451A03]/40 hover:bg-[#FEF3C7] disabled:opacity-60 cursor-pointer"
            >
              {launchingDerby ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ArrowUpRight className="w-4 h-4" />
              )}
              Buka Rincian di DERBY
            </button>
            {canCreate ? (
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="btn-tactile inline-flex items-center gap-2 h-10 px-4 rounded-[14px] bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                {showForm ? "Tutup Form" : "+ Tambah Tautan"}
              </button>
            ) : null}
          </div>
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

      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-4 shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#334155] dark:text-[#CBD5E1] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul riset/artikel, penulis, pemagang, mentor, divisi, atau tag..."
            className="w-full h-11 pl-10 pr-4 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] text-sm"
          />
        </div>
        <select
          value={docTypeFilter}
          onChange={(e) => setDocTypeFilter(e.target.value)}
          aria-label="Filter kategori dokumen DERBY"
          className="h-11 rounded-[16px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
        >
          {Object.entries(DOC_TYPE_LABELS).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-40 rounded-[22px] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] animate-pulse" />
      ) : (
        <div className="space-y-6">
          {/* Cited DERBY Knowledge Transfer Repository */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono-code font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24]">
                <BookOpen className="w-4 h-4" />
                Sitasi Repositori Knowledge Transfer DERBY ({filteredDerby.length})
              </div>
              <span
                className={`text-[11px] font-mono-code font-semibold px-2.5 py-0.5 rounded-full ${
                  derbyAvailable
                    ? "bg-[#DCFCE7] text-[#15803D] dark:bg-[#14532D]/50 dark:text-[#86EFAC]"
                    : "bg-[#FEF3C7] text-[#B45309] dark:bg-[#451A03]/60 dark:text-[#FDE68A]"
                }`}
              >
                {derbyAvailable
                  ? `Live Sync: ${derbyBaseUrl}`
                  : "DERBY Bridge Tidak Tersedia — Menampilkan Arsip Lokal"}
              </span>
            </div>

            {filteredDerby.length === 0 ? (
              <div className="rounded-[18px] border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-6 text-xs text-[#64748B]">
                {derbyAvailable
                  ? "Belum ada dokumen Knowledge Transfer di DERBY yang cocok dengan pencarian/filter."
                  : "Tidak dapat mengambil sitasi dari DERBY saat ini. Pastikan server DERBY aktif."}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredDerby.map((item) => {
                  const isExpanded = expandedId === item.id;
                  return (
                    <article
                      key={item.id}
                      className="card-interactive bg-white dark:bg-[#0F172A] border border-[#F59E0B]/35 dark:border-[#78350F] rounded-[22px] p-5 flex flex-col justify-between gap-3 shadow-xs"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-code font-bold text-[#B45309] dark:text-[#FBBF24]">
                            <BookOpen className="w-3.5 h-3.5" />
                            {DOC_TYPE_LABELS[item.docType] ?? item.docType}
                            {item.divisionCode ? ` · ${item.divisionCode}` : ""}
                            {item.cohortTrack ? ` · ${item.cohortTrack}` : ""}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>

                        <h3 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {item.title}
                        </h3>

                        <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                          {item.summary}
                        </p>

                        <div className="text-[11.5px] text-[#475569] dark:text-[#94A3B8]">
                          Penulis: <span className="font-semibold">{item.author?.name ?? "Tim GSI"}</span>
                          {item.verifiedBy?.name ? ` · Diverifikasi: ${item.verifiedBy.name}` : ""}
                          {item.cohortBatch ? ` · Batch: ${item.cohortBatch}` : ""}
                        </div>

                        {item.tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {item.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-2.5 py-0.5 rounded-full bg-[#FFFBEB] dark:bg-[#451A03]/50 border border-[#FDE68A] dark:border-[#92400E] text-[10.5px] font-bold text-[#B45309] dark:text-[#FCD34D]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        {isExpanded ? (
                          <div className="mt-2 rounded-[14px] border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] p-3.5 text-xs text-[#1E293B] dark:text-[#E2E8F0] whitespace-pre-wrap leading-relaxed">
                            {item.contentMd}
                          </div>
                        ) : null}
                      </div>

                      <div className="pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#088491] dark:text-[#22D3EE] hover:underline cursor-pointer"
                          >
                            {isExpanded ? (
                              <>
                                Tutup Ringkasan <ChevronUp className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                Baca Isi Lengkap <ChevronDown className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono-code text-[#64748B]">
                            <ThumbsUp className="w-3 h-3" /> {item.upvotes}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          {item.externalUrl ? (
                            <a
                              href={item.externalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:underline"
                            >
                              Lampiran <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => void handleOpenDerbyKnowledgeTransfer()}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309] dark:text-[#FBBF24] hover:underline cursor-pointer"
                          >
                            Rincian di DERBY <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Local PRESTON Archives */}
          {(filteredCustom.length > 0 || filteredInterns.length > 0) ? (
            <section className="space-y-3">
              <div className="text-xs font-mono-code font-bold uppercase tracking-wider text-[#088491] dark:text-[#22D3EE]">
                Arsip &amp; Tautan Lokal PRESTON ({filteredCustom.length + filteredInterns.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCustom.map((item) => (
                  <div
                    key={item.id}
                    className="card-interactive bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-5 flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
                        <BookOpen className="w-4 h-4" />
                        ARSIP PROYEK LOKAL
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
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
