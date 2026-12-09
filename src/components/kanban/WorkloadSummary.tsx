"use client";

import { useEffect, useState } from "react";

interface WorkloadItem {
  internId: string;
  internName: string;
  division: string;
  totalTasks: number;
  activeTasks: number;
  doneTasks: number;
  adHocTasks: number;
  estimatedHours: number;
  actualHours: number;
}

export function WorkloadSummary() {
  const [items, setItems] = useState<WorkloadItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/tasks/workload")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setItems(json.data ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="h-28 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] animate-pulse" />
    );
  }

  if (items.length === 0) return null;

  return (
    <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-5 space-y-4 shadow-xs">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Distribusi Beban Kerja Pemagang (Workload Balance)
        </h2>
        <span className="text-xs font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
          {items.length} Pemagang Aktif
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((w, idx) => {
          const pct =
            w.totalTasks > 0
              ? Math.round((w.doneTasks / w.totalTasks) * 100)
              : 0;
          return (
            <div
              key={w.internId}
              style={{ "--stagger": idx } as React.CSSProperties}
              className="animate-stagger-in card-interactive bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[15px] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {w.internName}
                </div>
                <span className="font-mono-code text-xs font-bold text-[#088491] dark:text-[#22D3EE]">
                  {pct}%
                </span>
              </div>
              <div className="text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                {w.division}
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#0F172A] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#088491] dark:bg-[#22D3EE] transition-all duration-500 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono-code text-[#334155] dark:text-[#CBD5E1]">
                <span>
                  {w.activeTasks} aktif · {w.doneTasks} selesai ({w.adHocTasks}{" "}
                  ad-hoc)
                </span>
                <span>
                  {w.actualHours}/{w.estimatedHours}j
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
