"use client";

import { use, useEffect, useState } from "react";
import { Printer } from "lucide-react";
import type { TaskItem } from "@/components/kanban/types";

export default function PrintTasksPage({
  params,
}: {
  params: Promise<{ internId: string }>;
}) {
  const { internId } = use(params);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [bwEco, setBwEco] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/tasks?internId=${internId}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setTasks(json.data ?? []);
      })
      .finally(() => setLoading(false));
  }, [internId]);

  const internName = tasks[0]?.intern.user.fullName ?? "Pemagang";
  const division = tasks[0]?.intern.candidate.division ?? "-";
  const mentorName = tasks[0]?.mentor.fullName ?? "-";

  return (
    <div
      data-print-mode={bwEco ? "bw-eco" : "standard"}
      className="min-h-[100dvh] bg-[#F1F5F9] py-8 px-4"
    >
      <div className="no-print max-w-4xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 bg-white border border-[#CBD5E1] rounded-[15px] p-4">
        <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={bwEco}
            onChange={(e) => setBwEco(e.target.checked)}
            className="rounded border-[#CBD5E1]"
          />
          Mode Polosan (Hitam-Putih Hemat Tinta)
        </label>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-[15px] bg-[#0F172A] text-xs font-bold text-white cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Cetak Laporan Aktivitas
        </button>
      </div>

      <article className="print-sheet max-w-4xl mx-auto bg-white border border-[#CBD5E1] rounded-[15px] p-8 text-[#0F172A]">
        <header className="border-b-2 border-[#0F172A] pb-4 mb-6">
          <h1 className="font-heading text-lg font-bold">
            PT GLOBAL SERVICE INDONESIA (GSI)
          </h1>
          <p className="text-xs text-[#334155]">
            PRESTON — Laporan Aktivitas Kanban &amp; Delegasi Tugas Pemagang
          </p>
        </header>

        <div className="mb-6 text-sm flex flex-wrap justify-between gap-2">
          <div>
            <strong>Peserta:</strong> {internName} ({division})
          </div>
          <div>
            <strong>Mentor:</strong> {mentorName}
          </div>
        </div>

        {loading ? (
          <div className="h-32 bg-[#F1F5F9] rounded-[15px] animate-pulse" />
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-[#0F172A] bg-[#F8FAFC]">
                <th className="py-2.5 px-2">Kode</th>
                <th className="py-2.5 px-2">Judul Tugas</th>
                <th className="py-2.5 px-2">Kategori</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2">Prioritas</th>
                <th className="py-2.5 px-2 text-right">Est / Aktual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td className="py-2.5 px-2 font-mono-code font-bold">
                    {t.code}
                  </td>
                  <td className="py-2.5 px-2 font-semibold">
                    {t.title}{" "}
                    {t.isAdHoc ? (
                      <span className="font-mono-code text-[10px] border border-[#0F172A] px-1.5 py-0.5 rounded">
                        AD-HOC
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2.5 px-2">
                    <span
                      className="px-2 py-0.5 rounded border border-[#0F172A] font-bold"
                      style={
                        bwEco
                          ? undefined
                          : { backgroundColor: t.colorHex, color: "#FFFFFF" }
                      }
                    >
                      {t.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 font-mono-code">{t.status}</td>
                  <td className="py-2.5 px-2 font-mono-code">{t.priority}</td>
                  <td className="py-2.5 px-2 font-mono-code text-right">
                    {Number(t.estimatedHours ?? 0)}j /{" "}
                    {Number(t.actualHours ?? 0)}j
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </article>
    </div>
  );
}
