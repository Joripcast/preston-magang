"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Grid3x3, Loader2, LogOut } from "lucide-react";
import type { Role } from "@prisma/client";
import {
  getFleetRolesForCanonical,
  mapPrestonRoleToCanonical,
} from "@/lib/canonical-rbac";

export interface FleetUrls {
  RAHMA: string;
  PRESTON: string;
  DERBY: string;
}

interface FleetAppMeta {
  id: "RAHMA" | "PRESTON" | "DERBY";
  name: string;
  tagline: string;
  accentHex: string;
  active?: boolean;
}

const FLEET_APPS: FleetAppMeta[] = [
  {
    id: "RAHMA",
    name: "RAHMA",
    tagline: "KPI Governance & Mitigasi PICA",
    accentHex: "#0084D1",
  },
  {
    id: "PRESTON",
    name: "PRESTON",
    tagline: "Rekrutmen, Kontrak & Kanban",
    accentHex: "#0A7B83",
    active: true,
  },
  {
    id: "DERBY",
    name: "DERBY",
    tagline: "Knowledge & Handover Vault",
    accentHex: "#D9810D",
  },
];

export async function launchFleetSso(
  target: "RAHMA" | "PRESTON" | "DERBY",
  nextPath?: string
): Promise<void> {
  const res = await fetch("/api/auth/sso-handoff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target, ...(nextPath ? { nextPath } : {}) }),
  });
  const json = await res.json();
  if (!res.ok || !json?.success || !json.data?.url) {
    throw new Error(
      json?.error?.message ?? `Gagal membuat token SSO untuk ${target}`
    );
  }
  window.location.assign(json.data.url as string);
}

export function GsiFleetAppSwitcher({
  userRole,
  fleetUrls,
  onError,
  onGlobalLogout,
}: {
  userRole: string;
  fleetUrls?: FleetUrls;
  onError?: (message: string) => void;
  onGlobalLogout?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [launching, setLaunching] = useState<FleetAppMeta["id"] | null>(null);
  const [health, setHealth] = useState<
    Record<FleetAppMeta["id"], "online" | "offline" | "checking">
  >({
    RAHMA: "checking",
    PRESTON: "online",
    DERBY: "checking",
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const canonical = mapPrestonRoleToCanonical(
    (userRole || "INTERN") as Role
  );
  const roleBadges = getFleetRolesForCanonical(canonical);

  const probeHealth = useCallback(async () => {
    try {
      const mRes = await fetch("/api/v1/fleet/manifest", {
        signal: AbortSignal.timeout(2200),
      });
      if (mRes.ok) {
        const mJson = (await mRes.json()) as {
          data?: {
            apps?: Array<{
              id: FleetAppMeta["id"];
              health?: { ok?: boolean };
            }>;
          };
        };
        const apps = mJson?.data?.apps;
        if (Array.isArray(apps) && apps.length > 0) {
          const next: Record<FleetAppMeta["id"], "online" | "offline"> = {
            RAHMA: "offline",
            PRESTON: "online",
            DERBY: "offline",
          };
          for (const a of apps) {
            if (a.id in next) {
              next[a.id] = a.health?.ok ? "online" : "offline";
            }
          }
          setHealth(next);
          return;
        }
      }
    } catch {
      // Fallback to direct /api/health probes
    }

    const urls: FleetUrls = fleetUrls ?? {
      RAHMA: "http://localhost:3456",
      PRESTON: window.location.origin,
      DERBY: "http://localhost:3001",
    };
    const next: Record<FleetAppMeta["id"], "online" | "offline"> = {
      RAHMA: "offline",
      PRESTON: "online",
      DERBY: "offline",
    };
    await Promise.all(
      (["RAHMA", "PRESTON", "DERBY"] as const).map(async (appId) => {
        const base = String(urls[appId] || "").replace(/\/+$/, "");
        if (!base) return;
        try {
          const res = await fetch(`${base}/api/health`, {
            signal: AbortSignal.timeout(1800),
          });
          next[appId] = res.ok ? "online" : "offline";
        } catch {
          next[appId] = "offline";
        }
      })
    );
    setHealth(next);
  }, [fleetUrls]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === "g") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  useEffect(() => {
    if (open) {
      void probeHealth();
    }
  }, [open, probeHealth]);

  async function handleSwitch(app: FleetAppMeta) {
    if (app.active || launching) {
      setOpen(false);
      return;
    }
    setLaunching(app.id);
    try {
      await launchFleetSso(app.id);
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
    <div ref={containerRef} className="no-print relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="GSI Fleet App Switcher (Alt+Shift+G)"
        className="btn-tactile w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-[14px] bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] hover:border-[#0A7B83] dark:hover:border-[#22D3EE] text-[12px] text-[#0F172A] dark:text-[#F8FAFC] transition cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 font-bold truncate">
          <Grid3x3 className="w-4 h-4 text-[#0A7B83] dark:text-[#22D3EE] shrink-0" />
          <span>GSI Fleet</span>
        </span>
        <kbd className="font-mono-code text-[10px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-[#64748B] dark:text-[#94A3B8]">
          Alt+Shift+G
        </kbd>
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="GSI Fleet Applications"
          className="mt-2 rounded-[16px] bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] shadow-xl p-2.5 space-y-2 z-50"
        >
          <div className="flex items-center justify-between px-1">
            <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              GSI Fleet Workspace
            </span>
            <span className="font-mono-code text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#ECFEFF] dark:bg-[#1E293B] text-[#0A7B83] dark:text-[#22D3EE]">
              SSO 60d
            </span>
          </div>

          <div className="space-y-1.5">
            {FLEET_APPS.map((app) => {
              const isLoading = launching === app.id;
              const status = health[app.id];
              return (
                <button
                  key={app.id}
                  type="button"
                  role="menuitem"
                  disabled={Boolean(launching)}
                  onClick={() => void handleSwitch(app)}
                  style={{ borderLeftColor: app.accentHex }}
                  className={`w-full text-left rounded-[14px] border border-l-4 px-3 py-2 flex items-center justify-between gap-2 transition ${
                    app.active
                      ? "bg-[#F0FDFA] dark:bg-[#1E293B] border-[#99F6E4] dark:border-[#475569]"
                      : "bg-[#F8FAFC] dark:bg-[#1E293B]/60 border-[#E2E8F0] dark:border-[#334155] hover:bg-white dark:hover:bg-[#1E293B] cursor-pointer"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="font-heading text-[12px] font-bold"
                        style={{ color: app.accentHex }}
                      >
                        {app.name}
                      </span>
                      <span
                        title={
                          status === "online"
                            ? "Layanan aktif"
                            : status === "checking"
                              ? "Memeriksa status..."
                              : "Layanan tidak merespons"
                        }
                        className={`w-2 h-2 rounded-full ${
                          status === "online"
                            ? "bg-[#16A34A]"
                            : status === "checking"
                              ? "bg-[#94A3B8]"
                              : "bg-[#D9810D]"
                        }`}
                      />
                    </div>
                    <div className="text-[10.5px] text-[#475569] dark:text-[#CBD5E1] truncate">
                      {app.tagline}
                    </div>
                    <span className="inline-block mt-1 font-mono-code text-[10px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-[#0F172A] dark:text-[#E2E8F0]">
                      {roleBadges[app.id]}
                    </span>
                  </div>

                  {app.active ? (
                    <span className="shrink-0 font-mono-code text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0A7B83] text-white">
                      Aktif
                    </span>
                  ) : isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#0A7B83] shrink-0" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {onGlobalLogout ? (
            <div className="pt-1.5 border-t border-[#E2E8F0] dark:border-[#334155]">
              <button
                type="button"
                onClick={onGlobalLogout}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-[10px] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#991B1B] text-[11px] font-bold text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] cursor-pointer transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar Serentak (Global Logout)</span>
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
