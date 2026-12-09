"use client";

import { useMemo, useState } from "react";
import { GripVertical, LayoutGrid, List, Search } from "lucide-react";
import { getContrastTextColor } from "@/lib/color-contrast";
import { TaskCard } from "./TaskCard";
import type { TaskItem, TaskStatusType } from "./types";

const COLUMNS: { key: TaskStatusType; label: string; accent: string }[] = [
  { key: "BACKLOG", label: "Backlog", accent: "bg-[#64748B]" },
  { key: "TODO", label: "To Do", accent: "bg-[#088491]" },
  { key: "IN_PROGRESS", label: "In Progress", accent: "bg-[#F68400]" },
  { key: "IN_REVIEW", label: "In Review", accent: "bg-[#7C3AED]" },
  { key: "DONE", label: "Done", accent: "bg-[#16A34A]" },
];

export function KanbanBoard({
  tasks,
  role,
  onSelectTask,
  onMoveStatus,
}: {
  tasks: TaskItem[];
  role: string;
  onSelectTask: (task: TaskItem) => void;
  onMoveStatus: (taskId: string, nextStatus: TaskStatusType) => void;
}) {
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatusType | null>(null);

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [adHocFilter, setAdHocFilter] = useState("ALL");
  const [internFilter, setInternFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "DUE_ASC" | "PRIORITY">(
    "NEWEST"
  );

  const internOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tasks) {
      map.set(t.internId, t.intern.user.fullName);
    }
    return Array.from(map.entries());
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter)
        return false;
      if (adHocFilter === "AD_HOC" && !t.isAdHoc) return false;
      if (adHocFilter === "REGULAR" && t.isAdHoc) return false;
      if (internFilter !== "ALL" && t.internId !== internFilter) return false;
      if (!q) return true;
      return (
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.intern.user.fullName.toLowerCase().includes(q) ||
        t.mentor.fullName.toLowerCase().includes(q) ||
        t.intern.candidate.division.toLowerCase().includes(q)
      );
    });

    if (sortBy === "DUE_ASC") {
      return [...list].sort((a, b) =>
        (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")
      );
    }
    if (sortBy === "PRIORITY") {
      const rank: Record<string, number> = {
        URGENT: 0,
        HIGH: 1,
        MEDIUM: 2,
        LOW: 3,
      };
      return [...list].sort(
        (a, b) => (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9)
      );
    }
    return list;
  }, [tasks, search, priorityFilter, adHocFilter, internFilter, sortBy]);

  const pendingAdHoc = filtered.filter(
    (t) => t.status === "PENDING_VALIDATION"
  );

  return (
    <div className="space-y-5">
      {/* Search, Filter, Sort & View Toggle Toolbar */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] p-4 flex flex-col xl:flex-row gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#334155] dark:text-[#CBD5E1] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode tugas, judul, pemagang, mentor, atau divisi..."
            className="w-full h-11 pl-10 pr-4 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#088491] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2.5">
          {internOptions.length > 1 ? (
            <select
              aria-label="Filter pemagang"
              value={internFilter}
              onChange={(e) => setInternFilter(e.target.value)}
              className="h-11 px-3.5 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="ALL">Semua Pemagang</option>
              {internOptions.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          ) : null}

          <select
            aria-label="Filter prioritas"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-11 px-3.5 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <option value="ALL">Semua Prioritas</option>
            <option value="URGENT">URGENT</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>

          <select
            aria-label="Filter tipe tugas"
            value={adHocFilter}
            onChange={(e) => setAdHocFilter(e.target.value)}
            className="h-11 px-3.5 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <option value="ALL">Reguler &amp; Ad-Hoc</option>
            <option value="AD_HOC">Ad-Hoc Saja</option>
            <option value="REGULAR">Reguler Saja</option>
          </select>

          <select
            aria-label="Urutkan tugas"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "NEWEST" | "DUE_ASC" | "PRIORITY")
            }
            className="h-11 px-3.5 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <option value="NEWEST">Urutkan: Terbaru</option>
            <option value="DUE_ASC">Urutkan: Tenggat Terdekat</option>
            <option value="PRIORITY">Urutkan: Prioritas</option>
          </select>

          <div className="inline-flex rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`btn-tactile whitespace-nowrap h-11 px-3.5 inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                viewMode === "kanban"
                  ? "bg-[#088491] text-white"
                  : "bg-white dark:bg-[#1E293B] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#334155]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`btn-tactile whitespace-nowrap h-11 px-3.5 inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-[#088491] text-white"
                  : "bg-white dark:bg-[#1E293B] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#334155]"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List / Timeline
            </button>
          </div>
        </div>
      </div>

      {/* Ad-Hoc Validation Staging Lane */}
      {pendingAdHoc.length > 0 ? (
        <div className="bg-[#FFFBEB] dark:bg-[#1E293B] border border-[#FDE68A] dark:border-[#F68400] rounded-[15px] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold text-[#92400E] dark:text-[#FCD34D]">
              Antrean Validasi Mentor — Permintaan Ad-Hoc ({pendingAdHoc.length})
            </h3>
            <span className="text-[11px] font-semibold text-[#92400E] dark:text-[#CBD5E1]">
              Terkunci hingga disetujui Mentor pemagang terkait
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 items-stretch">
            {pendingAdHoc.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                role={role}
                onSelect={onSelectTask}
                onMoveStatus={onMoveStatus}
                onDragStart={setDraggedId}
              />
            ))}
          </div>
        </div>
      ) : null}

      {viewMode === "kanban" ? (
        <div className="space-y-3">
          {role !== "EMPLOYEE" ? (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-[15px] bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-[12px] text-[#334155] dark:text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                <GripVertical className="w-4 h-4 text-[#088491] dark:text-[#22D3EE]" />
                Seret untuk memindahkan
              </span>
              <span className="text-[11px] font-medium">
                Tarik balok tugas ke kolom tujuan atau gunakan tombol panah di bawah kartu
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4 items-stretch">
          {COLUMNS.map((col, colIdx) => {
            const colTasks = filtered.filter((t) => t.status === col.key);
            const isOver = dragOverCol === col.key;
            return (
              <div
                key={col.key}
                style={{ "--stagger": colIdx } as React.CSSProperties}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.key);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverCol(null);
                  if (draggedId) {
                    onMoveStatus(draggedId, col.key);
                    setDraggedId(null);
                  }
                }}
                className={`animate-stagger-in flex flex-col rounded-[22px] border p-3.5 space-y-3 min-h-[320px] transition-all duration-200 ${
                  isOver
                    ? "bg-[#ECFEFF] dark:bg-[#1E293B] border-[#088491] dark:border-[#22D3EE] scale-[1.01] shadow-md"
                    : "bg-white/80 dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155]"
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.accent}`} />
                    <span className="font-heading text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F8FAFC]">
                      {col.label}
                    </span>
                  </div>
                  <span className="font-mono-code tabular-nums text-xs font-bold px-2 py-0.5 rounded-[8px] bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-[#334155] dark:text-[#CBD5E1]">
                    {colTasks.length}
                  </span>
                </div>

                <div className="flex-1 flex flex-col gap-3">
                  {colTasks.length === 0 ? (
                    <div className="flex-1 min-h-[186px] flex items-center justify-center rounded-[15px] border border-dashed border-[#CBD5E1] dark:border-[#334155] p-5 text-center text-[11px] font-medium text-[#334155] dark:text-[#CBD5E1]">
                      Belum ada balok tugas
                    </div>
                  ) : (
                    colTasks.map((t) => (
                      <TaskCard
                        key={t.id}
                        task={t}
                        role={role}
                        onSelect={onSelectTask}
                        onMoveStatus={onMoveStatus}
                        onDragStart={setDraggedId}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </div>
      ) : (
        <div className="animate-fade-in bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] text-[11px] font-bold text-[#334155] dark:text-[#CBD5E1] uppercase">
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Tugas</th>
                <th className="px-4 py-3">Pemagang</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Tenggat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
              {filtered.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => onSelectTask(t)}
                  className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 cursor-pointer"
                >
                  <td className="px-4 py-3 font-mono-code text-xs font-bold">
                    {t.code}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {t.title}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#334155] dark:text-[#CBD5E1]">
                    {t.intern.user.fullName}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="px-2.5 py-0.5 rounded-[8px] text-[11px] font-bold"
                      style={{
                        backgroundColor: t.colorHex,
                        color: getContrastTextColor(t.colorHex),
                      }}
                    >
                      {t.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono-code text-xs font-bold">
                    {t.status}
                  </td>
                  <td className="px-4 py-3 font-mono-code text-xs">
                    {t.dueDate ? t.dueDate.slice(0, 10) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
