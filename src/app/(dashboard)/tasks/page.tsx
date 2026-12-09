"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Plus, Printer } from "lucide-react";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { KanbanBoard } from "@/components/kanban/KanbanBoard";
import { TaskDrawer } from "@/components/kanban/TaskDrawer";
import { WorkloadSummary } from "@/components/kanban/WorkloadSummary";
import type {
  InternOption,
  TaskItem,
  TaskStatusType,
} from "@/components/kanban/types";

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [interns, setInterns] = useState<InternOption[]>([]);
  const [role, setRole] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerState, setDrawerState] = useState<{
    open: boolean;
    mode: "create" | "detail";
    task: TaskItem | null;
  }>({ open: false, mode: "create", task: null });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tasksRes, internsRes, meRes] = await Promise.all([
        fetch("/api/tasks"),
        fetch("/api/v1/interns"),
        fetch("/api/v1/auth/me"),
      ]);
      const [tasksJson, internsJson, meJson] = await Promise.all([
        tasksRes.json(),
        internsRes.json(),
        meRes.json(),
      ]);

      if (!tasksRes.ok) {
        setError(tasksJson?.error?.message ?? "Gagal memuat papan tugas");
      } else {
        setTasks(tasksJson.data ?? []);
      }

      if (internsRes.ok && Array.isArray(internsJson.data)) {
        setInterns(
          internsJson.data.map(
            (i: {
              id: string;
              user?: { fullName: string };
              candidate?: { division: string; fullName?: string };
              mentor?: { fullName: string };
            }) => ({
              id: i.id,
              fullName:
                i.user?.fullName ?? i.candidate?.fullName ?? "Pemagang",
              division: i.candidate?.division ?? "-",
              mentorName: i.mentor?.fullName ?? "-",
            })
          )
        );
      }

      if (meRes.ok && meJson.data?.role) {
        setRole(meJson.data.role);
      }
    } catch {
      setError("Gagal terhubung ke server PRESTON");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshTasksOnly = useCallback(async () => {
    try {
      const res = await fetch("/api/tasks");
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Gagal memuat papan tugas");
      } else {
        setTasks(json.data ?? []);
      }
    } catch {
      setError("Gagal terhubung ke server PRESTON");
    }
  }, []);

  async function handleMoveStatus(taskId: string, nextStatus: TaskStatusType) {
    setError(null);
    const prev = tasks;
    setTasks((cur) =>
      cur.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t))
    );

    try {
      const res = await fetch(`/api/tasks/${taskId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setTasks(prev);
        setError(json?.error?.message ?? "Gagal memindahkan status tugas");
      } else if (json?.data) {
        setTasks((cur) =>
          cur.map((t) => (t.id === taskId ? (json.data as TaskItem) : t))
        );
      }
    } catch {
      setTasks(prev);
      setError("Gagal terhubung ke server PRESTON");
    }
  }

  const activeExportInternId = interns[0]?.id ?? tasks[0]?.internId;

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        sectionNumber="09"
        title="Kanban Board & Delegasi Tugas (Oper Balok)"
        subtitle="Kelola balok tugas pemagang, kode warna HEX, serta validasi permintaan ad-hoc lintas divisi"
        badgeText={`${tasks.length} Tugas`}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            {activeExportInternId && role !== "EMPLOYEE" ? (
              <>
                <a
                  href={`/api/tasks/export-pdf?internId=${activeExportInternId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-tactile whitespace-nowrap inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-white dark:bg-[#1E293B] border border-[#088491] dark:border-[#22D3EE] text-xs font-bold text-[#088491] dark:text-[#22D3EE]"
                >
                  <Download className="w-4 h-4" />
                  Ekspor PDF
                </a>
                <Link
                  href={`/print/tasks/${activeExportInternId}`}
                  className="btn-tactile whitespace-nowrap inline-flex items-center gap-1.5 h-10 px-4 rounded-[15px] bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <Printer className="w-4 h-4" />
                  Mode Polosan
                </Link>
              </>
            ) : null}

            {role !== "INTERN" ? (
              <button
                type="button"
                onClick={() =>
                  setDrawerState({ open: true, mode: "create", task: null })
                }
                className="btn-tactile whitespace-nowrap inline-flex items-center gap-1.5 h-10 px-5 rounded-[15px] bg-[#088491] text-[13px] font-bold text-white hover:bg-[#066A74] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {role === "EMPLOYEE" ? "Ajukan Ad-Hoc" : "Buat Tugas"}
              </button>
            ) : null}
          </div>
        }
      />

      {error ? (
        <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-5 py-3 text-[13px] font-semibold text-white">
          {error}
        </div>
      ) : null}

      {role === "HRD" || role === "HR_MANAGER" || role === "ADMIN" ? (
        <WorkloadSummary />
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-64 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px]"
            />
          ))}
        </div>
      ) : (
        <KanbanBoard
          tasks={tasks}
          role={role}
          onSelectTask={(task) =>
            setDrawerState({ open: true, mode: "detail", task })
          }
          onMoveStatus={handleMoveStatus}
        />
      )}

      {drawerState.open ? (
        <TaskDrawer
          mode={drawerState.mode}
          task={drawerState.task}
          role={role}
          interns={interns}
          onClose={() =>
            setDrawerState({ open: false, mode: "create", task: null })
          }
          onSaved={refreshTasksOnly}
        />
      ) : null}
    </div>
  );
}
