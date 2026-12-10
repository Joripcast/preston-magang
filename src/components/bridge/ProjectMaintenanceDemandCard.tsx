"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, RefreshCw, Wrench } from "lucide-react";
import type { DerbyMaintenanceItem } from "@/lib/derby-bridge-client";

export function ProjectMaintenanceDemandCard() {
  const [items, setItems] = useState<DerbyMaintenanceItem[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);

  const loadDemand = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/bridge/derby/maintenance-demand");
      const json = await res.json();
      if (json?.success && json.data) {
        setAvailable(Boolean(json.data.available));
        setItems(Array.isArray(json.data.items) ? json.data.items : []);
      } else {
        setAvailable(false);
        setItems([]);
      }
    } catch {
      setAvailable(false);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDemand();
  }, [loadDemand]);

  return (
    <section className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[18px] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-[12px] bg-[#FFFBEB] dark:bg-[#451A03]/40 border border-[#FDE68A] dark:border-[#92400E] flex items-center justify-center text-[#D97706]">
            <Wrench className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-heading text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Project Maintenance Demand (Radar DERBY)
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Aplikasi internal berstatus <span className="font-mono-code font-bold">NEEDS_MAINTAINER</span> atau{" "}
              <span className="font-mono-code font-bold">HANDOVER_PENDING</span> sebagai acuan rekrutmen berikutnya
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadDemand()}
          disabled={loading}
          className="btn-tactile inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[12px] bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Muat Ulang
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-[14px] bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155]"
            />
          ))}
        </div>
      ) : !available ? (
        <div className="rounded-[14px] border border-[#FDE68A] dark:border-[#92400E] bg-[#FFFBEB]/70 dark:bg-[#451A03]/25 px-4 py-3 text-xs font-semibold text-[#92400E] dark:text-[#FCD34D] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Radar DERBY belum terhubung (pastikan service DERBY berjalan pada{" "}
            <span className="font-mono-code">DERBY_BASE_URL</span>).
          </span>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[14px] border border-[#A7F3D0] dark:border-[#059669]/40 bg-[#ECFDF5] dark:bg-[#064E3B]/25 px-4 py-3 text-xs font-semibold text-[#065F46] dark:text-[#6EE7B7]">
          Semua aplikasi internal di DERBY saat ini memiliki maintainer aktif.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((app) => (
            <div
              key={app.id}
              className="rounded-[14px] border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-heading text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                    {app.appName}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    {app.division ?? "Digital Solution"}
                  </div>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-mono-code font-bold ${
                    app.status === "NEEDS_MAINTAINER"
                      ? "bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]"
                      : "bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]"
                  }`}
                >
                  {app.status}
                </span>
              </div>

              {app.techStack && app.techStack.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {app.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2 py-0.5 rounded-full bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-[10px] font-semibold text-[#0A7B83] dark:text-[#22D3EE]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              ) : null}

              {app.url ? (
                <a
                  href={app.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0A7B83] dark:text-[#22D3EE] hover:underline"
                >
                  Lihat di DERBY
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
