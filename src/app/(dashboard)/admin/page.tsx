"use client";

import { useEffect, useState } from "react";
import { HardDrive, Shield } from "lucide-react";
import { CandidateDetailModal } from "@/components/CandidateDetailModal";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { StatusBadge } from "@/components/StatusBadge";

export default function AdminPage() {
  const [users, setUsers] = useState<
    {
      id: string;
      fullName: string;
      email: string;
      role: string;
      isActive: boolean;
      internProfile?: { candidateId: string } | null;
    }[]
  >([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null
  );
  const [tracks, setTracks] = useState<
    {
      id: string;
      code: string;
      name: string;
      isActive: boolean;
      complianceRules: unknown;
    }[]
  >([]);
  const [audit, setAudit] = useState<{
    events: {
      id: string;
      eventType: string;
      entityType: string;
      processStatus: string;
      createdAt: string;
      actor: { fullName: string };
    }[];
    storageHealth: { ok: boolean; provider: string; details?: string };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/v1/admin/users").then((r) => r.json()),
      fetch("/api/v1/admin/tracks").then((r) => r.json()),
      fetch("/api/v1/admin/audit-events").then((r) => r.json()),
    ])
      .then(([u, t, a]) => {
        if (!u.success || !t.success || !a.success) {
          setError("Sebagian data administrasi gagal dimuat.");
        }
        setUsers(u.data ?? []);
        setTracks(t.data ?? []);
        setAudit(a.data ?? null);
      })
      .catch(() => setError("Gagal terhubung ke server administrasi PRESTON."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber="07"
        title="Administrasi Sistem PRESTON"
        subtitle="Manajemen Pengguna & Role • Policy Tracks • Storage Adapter & Audit Events Outbox"
        badgeText={`Storage: ${audit?.storageHealth?.provider ?? "LOCAL"}`}
      />

      {error ? (
        <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-5 py-3 text-[13px] font-semibold text-white">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="h-44 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-[#088491] dark:text-[#22D3EE]" />
                Storage Adapter Status
              </h2>
              <StatusBadge
                status={audit?.storageHealth?.ok ? "ACTIVE" : "DITOLAK"}
              />
            </div>
            <p className="text-xs font-mono-code text-[#334155] dark:text-[#CBD5E1]">
              Provider: {audit?.storageHealth?.provider ?? "LOCAL"} —{" "}
              {audit?.storageHealth?.details}
            </p>

            <h3 className="font-heading text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] pt-3 border-t border-[#E2E8F0] dark:border-[#334155]">
              Policy &amp; Compliance Tracks
            </h3>
            <div className="space-y-2">
              {tracks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between text-xs border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] px-3.5 py-2.5"
                >
                  <div>
                    <span className="font-mono-code font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {t.code}
                    </span>
                    <span className="text-[#334155] dark:text-[#CBD5E1] ml-2">
                      {t.name}
                    </span>
                  </div>
                  <StatusBadge status={t.isActive ? "ACTIVE" : "PENDING"} />
                </div>
              ))}
            </div>
          </div>

          <div className="animate-stagger-in card-interactive bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-6 space-y-4">
            <h2 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#088491] dark:text-[#22D3EE]" />
              Pengguna Terdaftar ({users.length})
            </h2>
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#334155] max-h-64 overflow-y-auto text-xs">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="py-2.5 flex items-center justify-between"
                >
                  <div>
                    {u.internProfile?.candidateId ? (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCandidateId(u.internProfile!.candidateId)
                        }
                        className="font-bold text-left text-[#0F172A] dark:text-[#F8FAFC] underline decoration-[#CBD5E1] hover:text-[#088491] dark:hover:text-[#22D3EE] cursor-pointer"
                      >
                        {u.fullName}
                      </button>
                    ) : (
                      <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {u.fullName}
                      </div>
                    )}
                    <div className="text-[#334155] dark:text-[#CBD5E1]">
                      {u.email}
                    </div>
                  </div>
                  <span className="font-mono-code font-bold px-2.5 py-1 rounded-[8px] bg-[#ECFEFF] dark:bg-[#1E293B] border border-[#A5F3FC] dark:border-[#475569] text-[#088491] dark:text-[#22D3EE]">
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-6 space-y-4">
            <h2 className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Audit Events Outbox (Terbaru)
            </h2>
            {!audit?.events?.length ? (
              <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                Belum ada event tercatat di audit_events.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#334155] text-xs">
                {audit.events.map((ev) => (
                  <div
                    key={ev.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code font-bold text-[#088491] dark:text-[#22D3EE] bg-[#ECFEFF] dark:bg-[#1E293B] border border-[#A5F3FC] dark:border-[#475569] px-2.5 py-0.5 rounded-[8px]">
                        {ev.eventType}
                      </span>
                      <span className="font-semibold text-[#1E293B] dark:text-[#E2E8F0]">
                        {ev.entityType}
                      </span>
                      <span className="text-[#334155] dark:text-[#CBD5E1]">
                        oleh {ev.actor.fullName}
                      </span>
                    </div>
                    <span className="font-mono-code text-[#334155] dark:text-[#CBD5E1]">
                      {ev.processStatus} · {ev.createdAt.slice(0, 19)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {selectedCandidateId ? (
        <CandidateDetailModal
          candidateId={selectedCandidateId}
          onClose={() => setSelectedCandidateId(null)}
        />
      ) : null}
    </div>
  );
}
