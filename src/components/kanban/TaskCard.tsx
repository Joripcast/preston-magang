"use client";

import { ArrowLeft, ArrowRight, Clock, GripVertical, ShieldAlert } from "lucide-react";
import { getContrastTextColor } from "@/lib/color-contrast";
import type { TaskItem, TaskStatusType } from "./types";

const BOARD_FLOW: TaskStatusType[] = [
  "BACKLOG",
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "DONE",
];

const PRIORITY_BADGE: Record<string, string> = {
  URGENT: "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]",
  HIGH: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
  MEDIUM: "bg-[#ECFEFF] text-[#088491] border-[#A5F3FC]",
  LOW: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
};

export function TaskCard({
  task,
  role,
  onSelect,
  onMoveStatus,
  onDragStart,
}: {
  task: TaskItem;
  role: string;
  onSelect: (task: TaskItem) => void;
  onMoveStatus: (taskId: string, nextStatus: TaskStatusType) => void;
  onDragStart: (taskId: string) => void;
}) {
  const categoryFg = getContrastTextColor(task.colorHex);
  const canDrag =
    role !== "EMPLOYEE" &&
    task.status !== "PENDING_VALIDATION" &&
    task.status !== "REJECTED";

  const flowIndex = BOARD_FLOW.indexOf(task.status);
  const prevStatus = flowIndex > 0 ? BOARD_FLOW[flowIndex - 1] : null;
  const nextStatus =
    flowIndex >= 0 && flowIndex < BOARD_FLOW.length - 1
      ? BOARD_FLOW[flowIndex + 1]
      : null;
  const internBlockedDone = role === "INTERN" && nextStatus === "DONE";

  return (
    <div
      draggable={canDrag}
      title={canDrag ? "Seret untuk memindahkan" : undefined}
      onDragStart={() => canDrag && onDragStart(task.id)}
      className={`card-interactive animate-stagger-in group relative overflow-hidden bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[20px] pl-5 pr-4 py-3.5 h-full min-h-[186px] flex flex-col justify-between gap-2.5 hover:border-[#088491] dark:hover:border-[#22D3EE] hover:shadow-md ${
        canDrag ? "cursor-grab active:cursor-grabbing" : ""
      }`}
    >
      {/* Left-edge HEX accent strip (RAHMA v1.0) */}
      <div
        aria-hidden="true"
        className="absolute left-0 top-0 bottom-0 w-[10px]"
        style={{ backgroundColor: task.colorHex }}
      />

      <div className="space-y-2">
        {/* Row 1: Task Code + Grip + Priority */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 font-mono-code text-[11px] font-bold text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
            {canDrag ? (
              <GripVertical className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8] shrink-0" />
            ) : null}
            {task.code}
          </span>
          <span
            className={`px-2 py-0.5 rounded-[8px] border text-[10px] font-bold font-mono-code whitespace-nowrap ${
              PRIORITY_BADGE[task.priority] ?? PRIORITY_BADGE.MEDIUM
            }`}
          >
            {task.priority}
          </span>
        </div>

        {/* Row 2: Category + AD-HOC */}
        <div className="flex flex-wrap items-center gap-1.5 min-h-[22px]">
          <span
            className="inline-flex items-center px-2 py-0.5 rounded-[8px] text-[10.5px] font-bold whitespace-nowrap"
            style={{ backgroundColor: task.colorHex, color: categoryFg }}
          >
            {task.category}
          </span>
          {task.isAdHoc ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-[#FEF3C7] border border-[#FDE68A] text-[10px] font-bold text-[#92400E] whitespace-nowrap">
              <ShieldAlert className="w-3 h-3 shrink-0" />
              AD-HOC
            </span>
          ) : null}
        </div>

        {/* Row 3: Standardized Title */}
        <button
          type="button"
          onClick={() => onSelect(task)}
          className="text-left w-full font-heading text-[13.5px] font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#088491] dark:hover:text-[#22D3EE] leading-snug line-clamp-2 min-h-[2.4rem] cursor-pointer"
        >
          {task.title}
        </button>
      </div>

      <div className="space-y-2 pt-1">
        {/* Row 4: Intern + Due Date */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#334155] dark:text-[#CBD5E1]">
          <span className="font-semibold truncate">
            {task.intern.user.fullName}
          </span>
          {task.dueDate ? (
            <span className="inline-flex items-center gap-1 font-mono-code font-bold whitespace-nowrap shrink-0">
              <Clock className="w-3 h-3" />
              {task.dueDate.slice(0, 10)}
            </span>
          ) : null}
        </div>

        {/* Row 5: Accessible Keyboard & Quick-Action Transitions */}
        {canDrag && (prevStatus || (nextStatus && !internBlockedDone)) ? (
          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#334155] flex items-center justify-between gap-1.5">
            {prevStatus ? (
              <button
                type="button"
                aria-label={`Pindah ke ${prevStatus}`}
                onClick={() => onMoveStatus(task.id, prevStatus)}
                className="btn-tactile inline-flex items-center gap-1 text-[10.5px] font-bold text-[#334155] dark:text-[#CBD5E1] hover:text-[#088491] dark:hover:text-[#22D3EE] whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3 shrink-0" />
                {prevStatus.replace("_", " ")}
              </button>
            ) : (
              <span />
            )}

            {nextStatus && !internBlockedDone ? (
              <button
                type="button"
                aria-label={`Pindah ke ${nextStatus}`}
                onClick={() => onMoveStatus(task.id, nextStatus)}
                className="btn-tactile inline-flex items-center gap-1 text-[10.5px] font-bold text-[#088491] dark:text-[#22D3EE] hover:underline whitespace-nowrap cursor-pointer"
              >
                {nextStatus.replace("_", " ")}
                <ArrowRight className="w-3 h-3 shrink-0" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
