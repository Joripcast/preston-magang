"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Check, Trash2, X } from "lucide-react";
import { isValidHex } from "@/lib/color-contrast";
import { HexColorPicker } from "./HexColorPicker";
import type { InternOption, TaskItem, TaskPriorityType } from "./types";

const PRESET_HEX = [
  "#088491",
  "#0D9488",
  "#16A34A",
  "#F68400",
  "#DC2626",
  "#7C3AED",
  "#FEF08A",
  "#0F172A",
];

interface AuditEntry {
  id: string;
  eventType: string;
  createdAt: string;
  actor: { fullName: string; role: string };
}

export function TaskDrawer({
  mode,
  task,
  role,
  interns,
  onClose,
  onSaved,
}: {
  mode: "create" | "detail";
  task: TaskItem | null;
  role: string;
  interns: InternOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [internId, setInternId] = useState(
    task?.internId ?? interns[0]?.id ?? ""
  );
  const [category, setCategory] = useState(
    task?.category ?? (role === "EMPLOYEE" ? "Cross-Div" : "Frontend")
  );
  const [priority, setPriority] = useState<TaskPriorityType>(
    task?.priority ?? "MEDIUM"
  );
  const [colorHex, setColorHex] = useState(
    task?.colorHex ?? (role === "EMPLOYEE" ? "#F68400" : "#088491")
  );
  const [dueDate, setDueDate] = useState(
    task?.dueDate ? task.dueDate.slice(0, 10) : ""
  );
  const [estimatedHours, setEstimatedHours] = useState(
    task?.estimatedHours ? String(task.estimatedHours) : ""
  );
  const [actualHours, setActualHours] = useState(
    task?.actualHours ? String(task.actualHours) : ""
  );
  const [progressNotes, setProgressNotes] = useState(task?.progressNotes ?? "");
  const [rejectionNotes, setRejectionNotes] = useState("");
  const [auditTimeline, setAuditTimeline] = useState<AuditEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === "detail" && task) {
      fetch(`/api/tasks/${task.id}`)
        .then((r) => r.json())
        .then((json) => {
          if (json.success && json.data?.auditTimeline) {
            setAuditTimeline(json.data.auditTimeline);
          }
        })
        .catch(() => {});
    }
  }, [mode, task]);

  const validHex = isValidHex(colorHex);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!validHex) {
      setError("Format warna HEX wajib #RRGGBB (contoh: #088491)");
      return;
    }

    setBusy(true);
    try {
      if (mode === "create") {
        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            description: description || null,
            internId: internId || interns[0]?.id,
            category,
            priority,
            colorHex,
            dueDate: dueDate ? new Date(dueDate).toISOString() : null,
            estimatedHours: estimatedHours ? Number(estimatedHours) : null,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json?.error?.message ?? "Gagal membuat tugas");
          setBusy(false);
          return;
        }
      } else if (task) {
        const res = await fetch(`/api/tasks/${task.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            role === "INTERN"
              ? {
                  progressNotes: progressNotes || null,
                  actualHours: actualHours ? Number(actualHours) : null,
                }
              : {
                  title,
                  description: description || null,
                  category,
                  priority,
                  colorHex,
                  progressNotes: progressNotes || null,
                  dueDate: dueDate ? new Date(dueDate).toISOString() : null,
                  estimatedHours: estimatedHours
                    ? Number(estimatedHours)
                    : null,
                  actualHours: actualHours ? Number(actualHours) : null,
                }
          ),
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json?.error?.message ?? "Gagal menyimpan perubahan");
          setBusy(false);
          return;
        }
      }

      onSaved();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  async function handleValidate(action: "APPROVE" | "REJECT") {
    if (!task) return;
    setError(null);
    if (action === "REJECT" && !rejectionNotes.trim()) {
      setError("Catatan penolakan wajib diisi saat menolak tugas ad-hoc.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          rejectionNotes: action === "REJECT" ? rejectionNotes : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Gagal memvalidasi tugas ad-hoc");
        setBusy(false);
        return;
      }
      onSaved();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!task) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
      if (res.ok) {
        onSaved();
        onClose();
      } else {
        const json = await res.json();
        setError(json?.error?.message ?? "Gagal menghapus tugas");
      }
    } finally {
      setBusy(false);
    }
  }

  const canEditFull =
    mode === "create" ||
    role === "HRD" ||
    role === "HR_MANAGER" ||
    role === "MENTOR" ||
    role === "ADMIN";

  const modalNode = (
    <div
      onClick={onClose}
      className="animate-fade-in fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[24px] p-6 space-y-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#334155] pb-4">
          <div>
            <p className="text-xs font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
              {mode === "create"
                ? role === "EMPLOYEE"
                  ? "PERMINTAAN AD-HOC LINTAS DIVISI"
                  : "BALOK TUGAS BARU"
                : task?.code}
            </p>
            <h2 className="font-heading text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
              {mode === "create"
                ? role === "EMPLOYEE"
                  ? "Ajukan Tugas Ad-Hoc"
                  : "Buat Tugas Kanban"
                : "Detail & Kontrol Tugas"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-[10px] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mentor Gatekeeper Panel for PENDING_VALIDATION */}
        {mode === "detail" &&
        task?.isAdHoc &&
        task.status === "PENDING_VALIDATION" &&
        role === "MENTOR" ? (
          <div className="bg-[#FFFBEB] dark:bg-[#1E293B] border border-[#FDE68A] dark:border-[#F68400] rounded-[15px] p-4 space-y-3">
            <div className="font-heading text-sm font-bold text-[#92400E] dark:text-[#FCD34D]">
              Validasi Mentor (Ad-Hoc Gatekeeper)
            </div>
            <p className="text-xs text-[#92400E] dark:text-[#CBD5E1]">
              Diajukan oleh <strong>{task.creator.fullName}</strong>. Setujui
              untuk memindahkan ke TODO, atau tolak dengan alasan jelas.
            </p>
            <textarea
              rows={2}
              value={rejectionNotes}
              onChange={(e) => setRejectionNotes(e.target.value)}
              placeholder="Alasan penolakan (wajib diisi jika menolak)..."
              className="w-full rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleValidate("APPROVE")}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[15px] bg-[#16A34A] text-xs font-bold text-white cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Setujui ke TODO
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleValidate("REJECT")}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[15px] bg-[#DC2626] text-xs font-bold text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Tolak Ad-Hoc
              </button>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSave} className="space-y-4">
          {mode === "create" ? (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Pemagang Tujuan
              </label>
              <select
                required
                value={internId}
                onChange={(e) => setInternId(e.target.value)}
                className="h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3.5 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {interns.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.fullName} — {i.division}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Judul Tugas
            </label>
            <input
              type="text"
              required
              disabled={!canEditFull}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-4 text-sm text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Deskripsi
            </label>
            <textarea
              rows={3}
              disabled={!canEditFull}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Kategori
              </label>
              <input
                type="text"
                disabled={!canEditFull}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-4 text-sm text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Prioritas
              </label>
              <select
                disabled={!canEditFull}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriorityType)}
                className="h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Tenggat (Due Date)
              </label>
              <input
                type="date"
                disabled={!canEditFull}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-4 text-sm font-mono-code text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Estimasi / Aktual (Jam)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  disabled={!canEditFull}
                  placeholder="Est"
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(e.target.value)}
                  className="w-1/2 h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3 text-sm font-mono-code text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60"
                />
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  disabled={role === "EMPLOYEE"}
                  placeholder="Aktual"
                  value={actualHours}
                  onChange={(e) => setActualHours(e.target.value)}
                  className="w-1/2 h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-3 text-sm font-mono-code text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60"
                />
              </div>
            </div>
          </div>

          {/* Draggable HEX Color Picker + WCAG Contrast Preview */}
          <HexColorPicker
            value={colorHex}
            category={category}
            disabled={!canEditFull}
            presets={PRESET_HEX}
            onChange={setColorHex}
          />

          {mode === "detail" ? (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Catatan Progres / Tautan Hasil
              </label>
              <textarea
                rows={2}
                disabled={role === "EMPLOYEE"}
                value={progressNotes}
                onChange={(e) => setProgressNotes(e.target.value)}
                placeholder="Tambahkan ringkasan progres atau link PR/dokumen..."
                className="rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-4 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
          ) : null}

          {error ? (
            <div className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-4 py-2.5 text-xs font-semibold text-white">
              {error}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 pt-2">
            {mode === "detail" &&
            task &&
            role !== "INTERN" &&
            role !== "EMPLOYEE" ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 h-11 px-4 rounded-[15px] bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#991B1B] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Hapus
              </button>
            ) : (
              <span />
            )}

            {role !== "EMPLOYEE" || mode === "create" ? (
              <button
                type="submit"
                disabled={busy}
                className="h-11 px-6 rounded-[15px] bg-[#088491] text-xs font-bold text-white hover:bg-[#066A74] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                {busy
                  ? "Menyimpan..."
                  : mode === "create"
                    ? "Simpan Tugas"
                    : "Simpan Perubahan"}
              </button>
            ) : null}
          </div>
        </form>

        {/* Audit Events Timeline */}
        {mode === "detail" && auditTimeline.length > 0 ? (
          <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#334155] space-y-2.5">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#334155] dark:text-[#CBD5E1]">
              Audit Trail (audit_events)
            </h3>
            <div className="space-y-2">
              {auditTimeline.map((ev) => (
                <div
                  key={ev.id}
                  className="text-xs flex items-center justify-between bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[10px] px-3 py-2"
                >
                  <div>
                    <span className="font-mono-code font-bold text-[#088491] dark:text-[#22D3EE] mr-2">
                      {ev.eventType}
                    </span>
                    <span className="text-[#334155] dark:text-[#CBD5E1]">
                      oleh {ev.actor.fullName}
                    </span>
                  </div>
                  <span className="font-mono-code text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                    {ev.createdAt.slice(0, 16).replace("T", " ")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalNode, document.body);
}
