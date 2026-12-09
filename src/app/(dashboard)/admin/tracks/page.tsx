"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { StatusBadge } from "@/components/StatusBadge";

interface TrackRow {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  complianceRules: Record<string, unknown>;
}

export default function AdminTracksPage() {
  const [tracks, setTracks] = useState<TrackRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadTracks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/admin/tracks");
      const json = await res.json();
      if (!res.ok)
        setError(json?.error?.message ?? "Gagal memuat jalur program");
      else setTracks(json.data ?? []);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  async function toggleTrack(track: TrackRow) {
    setBusyId(track.id);
    setError(null);
    const prev = tracks;
    setTracks((cur) =>
      cur.map((t) => (t.id === track.id ? { ...t, isActive: !t.isActive } : t))
    );
    try {
      const res = await fetch("/api/v1/admin/tracks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: track.id, isActive: !track.isActive }),
      });
      const json = await res.json();
      if (!res.ok) {
        setTracks(prev);
        setError(json?.error?.message ?? "Gagal memperbarui track");
      } else if (json?.data) {
        setTracks((cur) =>
          cur.map((t) => (t.id === track.id ? (json.data as TrackRow) : t))
        );
      }
    } catch {
      setTracks(prev);
      setError("Gagal terhubung ke server PRESTON");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber="08"
        title="Konfigurasi Jalur Program (program_tracks)"
        subtitle="Policy & Compliance Router • v1 Aktif: GSI_REGULER • Fase 2 Ready: MBKM & KEMNAKER"
        badgeText={`${tracks.length} Tracks`}
      />

      {error ? (
        <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-5 py-3 text-[13px] font-semibold text-white">
          {error}
        </div>
      ) : null}

      <div className="space-y-4">
        {loading ? (
          <div className="h-32 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] animate-pulse" />
        ) : (
          tracks.map((t) => (
            <div
              key={t.id}
              className="relative overflow-hidden bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] pl-6 pr-5 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div
                aria-hidden="true"
                className={`absolute left-0 top-0 bottom-0 w-[10px] rounded-l-[5px] ${
                  t.isActive ? "bg-[#16A34A]" : "bg-[#334155]"
                }`}
              />

              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck
                    className="w-4 h-4 text-[#088491] dark:text-[#22D3EE]"
                    strokeWidth={1.75}
                  />
                  <span className="font-mono-code text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {t.code}
                  </span>
                  <StatusBadge status={t.isActive ? "ACTIVE" : "PENDING"} />
                </div>
                <div className="text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]">
                  {t.name}
                </div>
                <pre className="text-xs font-mono-code bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] rounded-[15px] p-3.5 overflow-x-auto text-[#0F172A] dark:text-[#7DD3FC]">
                  {JSON.stringify(t.complianceRules, null, 2)}
                </pre>
              </div>

              <button
                type="button"
                disabled={busyId === t.id}
                onClick={() => toggleTrack(t)}
                className="btn-tactile h-11 px-5 rounded-[15px] bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E2E8F0] cursor-pointer shrink-0"
              >
                {t.isActive ? "Nonaktifkan Jalur" : "Aktifkan Jalur"}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
