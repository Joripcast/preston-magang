"use client";

import { useState } from "react";
import { ArrowUpRight, Loader2 } from "lucide-react";

interface FleetApp {
  id: "RAHMA" | "PRESTON" | "DERBY";
  name: string;
  tagline: string;
  accentHex: string;
  active?: boolean;
}

const FLEET_APPS: FleetApp[] = [
  {
    id: "RAHMA",
    name: "RAHMA",
    tagline: "KPI & Governance",
    accentHex: "#0084D1",
  },
  {
    id: "PRESTON",
    name: "PRESTON",
    tagline: "Magang & Kontrak",
    accentHex: "#0A7B83",
    active: true,
  },
  {
    id: "DERBY",
    name: "DERBY",
    tagline: "Serah Terima",
    accentHex: "#D97706",
  },
];

export function GsiFleetAppSwitcher({
  onError,
}: {
  onError?: (message: string) => void;
}) {
  const [launching, setLaunching] = useState<FleetApp["id"] | null>(null);

  async function handleSwitch(app: FleetApp) {
    if (app.active || launching) return;
    setLaunching(app.id);
    try {
      const res = await fetch("/api/auth/sso-handoff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: app.id }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success || !json.data?.url) {
        throw new Error(
          json?.error?.message ?? `Gagal membuat token SSO untuk ${app.name}`
        );
      }
      window.location.assign(json.data.url as string);
    } catch (err) {
      setLaunching(null);
      onError?.(
        err instanceof Error
          ? err.message
          : `Tidak dapat terhubung ke ${app.name}`
      );
    }
  }

  return (
    <div className="rounded-[16px] bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] p-2 space-y-1.5">
      <div className="flex items-center justify-between px-1.5">
        <span className="text-[10px] font-mono-code font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
          GSI Fleet Switcher
        </span>
        <span className="text-[10px] font-semibold text-[#0A7B83] dark:text-[#22D3EE]">
          SSO 60d
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {FLEET_APPS.map((app) => {
          const isLoading = launching === app.id;
          return (
            <button
              key={app.id}
              type="button"
              disabled={Boolean(launching)}
              onClick={() => {
                void handleSwitch(app);
              }}
              title={
                app.active
                  ? `${app.name} (Aktif)`
                  : `Buka ${app.name} via SSO Handoff`
              }
              style={
                app.active
                  ? {
                      backgroundColor: app.accentHex,
                      borderColor: app.accentHex,
                    }
                  : undefined
              }
              className={`btn-tactile relative flex flex-col items-start justify-between rounded-[12px] px-2.5 py-2 border text-left transition cursor-pointer disabled:opacity-60 ${
                app.active
                  ? "text-white shadow-sm cursor-default"
                  : "bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#94A3B8] dark:hover:border-[#64748B]"
              }`}
            >
              <div className="w-full flex items-center justify-between gap-1">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: app.active ? "#FFFFFF" : app.accentHex,
                  }}
                />
                {app.active ? null : isLoading ? (
                  <Loader2 className="w-3 h-3 animate-spin text-[#64748B]" />
                ) : (
                  <ArrowUpRight className="w-3 h-3 text-[#64748B] dark:text-[#94A3B8]" />
                )}
              </div>
              <div className="mt-1.5 w-full">
                <div className="text-[10.5px] font-heading font-bold leading-tight truncate">
                  {app.name}
                </div>
                <div
                  className={`text-[9px] leading-tight truncate mt-0.5 ${
                    app.active
                      ? "text-white/85"
                      : "text-[#64748B] dark:text-[#94A3B8]"
                  }`}
                >
                  {app.tagline}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
