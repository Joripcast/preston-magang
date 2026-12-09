import type { Prisma, Role, TaskPriority, TaskStatus } from "@prisma/client";
import { DomainError } from "@/lib/api-response";
import type {
  TaskCreateInput,
  TaskStatusInput,
  TaskUpdateInput,
  TaskValidateInput,
} from "@/lib/validators/tasks";
import { prisma } from "@/server/db/prisma";
import { AuditService } from "@/server/services/audit.service";

export interface TaskActor {
  sub: string;
  role: Role;
  email: string;
}

export interface TaskFilterParams {
  internId?: string | null;
  mentorId?: string | null;
  division?: string | null;
  priority?: TaskPriority | null;
  isAdHoc?: boolean | null;
  status?: TaskStatus | null;
  search?: string | null;
}

const taskInclude = {
  intern: {
    select: {
      id: true,
      userId: true,
      mentorId: true,
      status: true,
      user: { select: { id: true, fullName: true, email: true } },
      candidate: { select: { division: true } },
    },
  },
  mentor: { select: { id: true, fullName: true, email: true } },
  creator: { select: { id: true, fullName: true, email: true, role: true } },
  validator: { select: { id: true, fullName: true, email: true } },
} satisfies Prisma.TaskInclude;

async function nextTaskCode(tx: Prisma.TransactionClient): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `TSK-${year}-`;
  const latest = await tx.task.findFirst({
    where: { code: { startsWith: prefix } },
    orderBy: { code: "desc" },
    select: { code: true },
  });
  const lastSeq = latest ? parseInt(latest.code.slice(prefix.length), 10) || 0 : 0;
  return `${prefix}${String(lastSeq + 1).padStart(4, "0")}`;
}

export class TaskService {
  static async listTasks(actor: TaskActor, filters: TaskFilterParams = {}) {
    const where: Prisma.TaskWhereInput = {};

    if (actor.role === "INTERN") {
      where.intern = { userId: actor.sub };
    } else if (actor.role === "MENTOR") {
      where.mentorId = actor.sub;
    } else if (actor.role === "EMPLOYEE") {
      where.createdBy = actor.sub;
    }

    if (filters.internId) where.internId = filters.internId;
    if (filters.mentorId && (actor.role === "HRD" || actor.role === "HR_MANAGER" || actor.role === "ADMIN")) {
      where.mentorId = filters.mentorId;
    }
    if (filters.priority) where.priority = filters.priority;
    if (filters.status) where.status = filters.status;
    if (typeof filters.isAdHoc === "boolean") where.isAdHoc = filters.isAdHoc;
    if (filters.division) {
      where.intern = {
        ...(where.intern as Prisma.InternWhereInput | undefined),
        candidate: { division: { contains: filters.division, mode: "insensitive" } },
      };
    }
    if (filters.search) {
      where.OR = [
        { code: { contains: filters.search, mode: "insensitive" } },
        { title: { contains: filters.search, mode: "insensitive" } },
        { category: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    return prisma.task.findMany({
      where,
      include: taskInclude,
      orderBy: [{ createdAt: "desc" }],
    });
  }

  static async getTaskById(taskId: string, actor: TaskActor) {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: taskInclude,
    });
    if (!task) {
      throw new DomainError("NOT_FOUND", "Tugas tidak ditemukan", 404);
    }

    if (actor.role === "INTERN" && task.intern.userId !== actor.sub) {
      throw new DomainError("FORBIDDEN", "Anda tidak dapat mengakses papan tugas peserta lain", 403);
    }
    if (actor.role === "MENTOR" && task.mentorId !== actor.sub) {
      throw new DomainError("FORBIDDEN", "Anda tidak ditugaskan sebagai mentor peserta ini", 403);
    }
    if (actor.role === "EMPLOYEE" && task.createdBy !== actor.sub) {
      throw new DomainError("FORBIDDEN", "Anda hanya dapat melihat tugas ad-hoc yang Anda ajukan", 403);
    }

    const auditTimeline = await prisma.auditEvent.findMany({
      where: { entityType: "TASK", entityId: task.id },
      orderBy: { createdAt: "desc" },
      include: {
        actor: { select: { id: true, fullName: true, role: true } },
      },
    });

    return { task, auditTimeline };
  }

  static async createTask(input: TaskCreateInput, actor: TaskActor) {
    if (actor.role === "INTERN") {
      throw new DomainError(
        "FORBIDDEN",
        "Pemagang tidak dapat membuat balok tugas baru secara langsung",
        403
      );
    }

    const intern = await prisma.intern.findUnique({
      where: { id: input.internId },
      include: { user: { select: { fullName: true } } },
    });
    if (!intern) {
      throw new DomainError("NOT_FOUND", "Data pemagang tidak ditemukan", 404);
    }

    if (actor.role === "MENTOR" && intern.mentorId !== actor.sub) {
      throw new DomainError(
        "FORBIDDEN",
        "Mentor hanya dapat membuat tugas untuk pemagang binaannya",
        403
      );
    }

    const isAdHoc = actor.role === "EMPLOYEE";
    const initialStatus: TaskStatus = isAdHoc
      ? "PENDING_VALIDATION"
      : input.status ?? "TODO";

    return prisma.$transaction(async (tx) => {
      const code = await nextTaskCode(tx);
      const task = await tx.task.create({
        data: {
          code,
          internId: intern.id,
          mentorId: intern.mentorId,
          createdBy: actor.sub,
          title: input.title.trim(),
          description: input.description ?? null,
          category: input.category?.trim() || (isAdHoc ? "Cross-Div" : "General"),
          status: initialStatus,
          priority: input.priority ?? "MEDIUM",
          colorHex: input.colorHex ?? (isAdHoc ? "#F68400" : "#007BC8"),
          isAdHoc,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          estimatedHours: input.estimatedHours ?? null,
          actualHours: input.actualHours ?? null,
        },
        include: taskInclude,
      });

      await AuditService.recordEvent(tx, {
        eventType: isAdHoc ? "TASK_AD_HOC_REQUESTED" : "TASK_CREATED",
        entityType: "TASK",
        entityId: task.id,
        actorId: actor.sub,
        payload: {
          code: task.code,
          internId: intern.id,
          mentorId: intern.mentorId,
          isAdHoc,
          status: task.status,
          colorHex: task.colorHex,
        },
      });

      return task;
    });
  }

  static async updateTask(
    taskId: string,
    input: TaskUpdateInput,
    actor: TaskActor
  ) {
    const existing = await prisma.task.findUnique({
      where: { id: taskId },
      include: { intern: true },
    });
    if (!existing) {
      throw new DomainError("NOT_FOUND", "Tugas tidak ditemukan", 404);
    }

    if (actor.role === "EMPLOYEE") {
      throw new DomainError("FORBIDDEN", "Pengaju ad-hoc tidak dapat mengubah tugas setelah dikirim", 403);
    }
    if (actor.role === "MENTOR" && existing.mentorId !== actor.sub) {
      throw new DomainError("FORBIDDEN", "Anda bukan mentor pemagang ini", 403);
    }
    if (actor.role === "INTERN") {
      if (existing.intern.userId !== actor.sub) {
        throw new DomainError("FORBIDDEN", "Akses ditolak", 403);
      }
      // INTERN may only update progressNotes and actualHours
      return prisma.task.update({
        where: { id: taskId },
        data: {
          ...(input.progressNotes !== undefined
            ? { progressNotes: input.progressNotes }
            : {}),
          ...(input.actualHours !== undefined
            ? { actualHours: input.actualHours }
            : {}),
        },
        include: taskInclude,
      });
    }

    return prisma.task.update({
      where: { id: taskId },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.category !== undefined
          ? { category: input.category.trim() }
          : {}),
        ...(input.colorHex !== undefined ? { colorHex: input.colorHex } : {}),
        ...(input.progressNotes !== undefined
          ? { progressNotes: input.progressNotes }
          : {}),
        ...(input.dueDate !== undefined
          ? { dueDate: input.dueDate ? new Date(input.dueDate) : null }
          : {}),
        ...(input.estimatedHours !== undefined
          ? { estimatedHours: input.estimatedHours }
          : {}),
        ...(input.actualHours !== undefined
          ? { actualHours: input.actualHours }
          : {}),
      },
      include: taskInclude,
    });
  }

  static async transitionStatus(
    taskId: string,
    input: TaskStatusInput,
    actor: TaskActor
  ) {
    const existing = await prisma.task.findUnique({
      where: { id: taskId },
      include: { intern: true },
    });
    if (!existing) {
      throw new DomainError("NOT_FOUND", "Tugas tidak ditemukan", 404);
    }

    if (actor.role === "EMPLOYEE") {
      throw new DomainError(
        "FORBIDDEN",
        "Pemohon lintas divisi tidak dapat memindahkan status balok tugas",
        403
      );
    }
    if (actor.role === "MENTOR" && existing.mentorId !== actor.sub) {
      throw new DomainError("FORBIDDEN", "Anda bukan mentor pemagang ini", 403);
    }
    if (actor.role === "INTERN") {
      if (existing.intern.userId !== actor.sub) {
        throw new DomainError("FORBIDDEN", "Akses ditolak", 403);
      }
      if (input.status === "DONE") {
        throw new DomainError(
          "FORBIDDEN",
          "Pemagang memindahkan tugas hingga IN_REVIEW; Mentor/HRD menetapkan DONE",
          403
        );
      }
    }

    // Strict Ad-Hoc Mentor Validation Gatekeeper
    if (existing.status === "PENDING_VALIDATION") {
      throw new DomainError(
        "AD_HOC_VALIDATION_REQUIRED",
        `Tugas ad-hoc ${existing.code} masih berstatus PENDING_VALIDATION dan wajib divalidasi Mentor terlebih dahulu`,
        422
      );
    }
    if (existing.status === "REJECTED") {
      throw new DomainError(
        "TASK_REJECTED",
        `Tugas ${existing.code} sudah ditolak dan tidak dapat dipindahkan`,
        409
      );
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.task.update({
        where: { id: taskId },
        data: {
          status: input.status,
          ...(input.progressNotes !== undefined
            ? { progressNotes: input.progressNotes }
            : {}),
          ...(input.actualHours !== undefined
            ? { actualHours: input.actualHours }
            : {}),
        },
        include: taskInclude,
      });

      await AuditService.recordEvent(tx, {
        eventType: "TASK_STATUS_CHANGED",
        entityType: "TASK",
        entityId: updated.id,
        actorId: actor.sub,
        payload: {
          code: updated.code,
          fromStatus: existing.status,
          toStatus: input.status,
        },
      });

      return updated;
    });
  }

  static async validateAdHocTask(
    taskId: string,
    input: TaskValidateInput,
    actor: TaskActor
  ) {
    if (actor.role !== "MENTOR") {
      throw new DomainError(
        "FORBIDDEN",
        "Hanya MENTOR yang berwenang memvalidasi permintaan tugas ad-hoc",
        403
      );
    }

    const existing = await prisma.task.findUnique({
      where: { id: taskId },
      include: { intern: true },
    });
    if (!existing) {
      throw new DomainError("NOT_FOUND", "Tugas tidak ditemukan", 404);
    }
    if (existing.mentorId !== actor.sub) {
      throw new DomainError(
        "FORBIDDEN",
        "Anda bukan mentor yang ditugaskan untuk pemagang ini",
        403
      );
    }
    if (!existing.isAdHoc || existing.status !== "PENDING_VALIDATION") {
      throw new DomainError(
        "INVALID_STATUS",
        `Tugas ${existing.code} tidak sedang menunggu validasi ad-hoc`,
        409
      );
    }

    const isApprove = input.action === "APPROVE";
    const nextStatus: TaskStatus = isApprove ? "TODO" : "REJECTED";

    return prisma.$transaction(async (tx) => {
      const updated = await tx.task.update({
        where: { id: taskId },
        data: {
          status: nextStatus,
          rejectionNotes: isApprove ? null : input.rejectionNotes!.trim(),
          validatedBy: actor.sub,
          validatedAt: new Date(),
        },
        include: taskInclude,
      });

      await AuditService.recordEvent(tx, {
        eventType: isApprove ? "TASK_AD_HOC_VALIDATED" : "TASK_AD_HOC_REJECTED",
        entityType: "TASK",
        entityId: updated.id,
        actorId: actor.sub,
        payload: {
          code: updated.code,
          action: input.action,
          rejectionNotes: isApprove ? null : input.rejectionNotes!.trim(),
        },
      });

      return updated;
    });
  }

  static async deleteTask(taskId: string, actor: TaskActor) {
    if (actor.role === "INTERN" || actor.role === "EMPLOYEE") {
      throw new DomainError(
        "FORBIDDEN",
        `Role ${actor.role} tidak diizinkan menghapus balok tugas`,
        403
      );
    }

    const existing = await prisma.task.findUnique({ where: { id: taskId } });
    if (!existing) {
      throw new DomainError("NOT_FOUND", "Tugas tidak ditemukan", 404);
    }
    if (actor.role === "MENTOR" && existing.mentorId !== actor.sub) {
      throw new DomainError("FORBIDDEN", "Anda bukan mentor pemagang ini", 403);
    }

    await prisma.task.delete({ where: { id: taskId } });
    return { deleted: true, id: taskId };
  }

  static async getWorkloadSummary() {
    const tasks = await prisma.task.findMany({
      where: { status: { not: "REJECTED" } },
      include: {
        intern: {
          select: {
            id: true,
            user: { select: { fullName: true } },
            candidate: { select: { division: true } },
          },
        },
        mentor: { select: { id: true, fullName: true } },
      },
    });

    const byIntern = new Map<
      string,
      {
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
    >();

    for (const t of tasks) {
      const cur = byIntern.get(t.internId) ?? {
        internId: t.internId,
        internName: t.intern.user.fullName,
        division: t.intern.candidate.division,
        totalTasks: 0,
        activeTasks: 0,
        doneTasks: 0,
        adHocTasks: 0,
        estimatedHours: 0,
        actualHours: 0,
      };
      cur.totalTasks += 1;
      if (t.status === "DONE") cur.doneTasks += 1;
      else cur.activeTasks += 1;
      if (t.isAdHoc) cur.adHocTasks += 1;
      cur.estimatedHours += Number(t.estimatedHours ?? 0);
      cur.actualHours += Number(t.actualHours ?? 0);
      byIntern.set(t.internId, cur);
    }

    return Array.from(byIntern.values());
  }

  static async getInternReportData(internId: string, actor: TaskActor) {
    const intern = await prisma.intern.findUnique({
      where: { id: internId },
      include: {
        user: { select: { fullName: true, email: true } },
        mentor: { select: { fullName: true } },
        candidate: { select: { division: true } },
      },
    });
    if (!intern) {
      throw new DomainError("NOT_FOUND", "Data pemagang tidak ditemukan", 404);
    }
    if (actor.role === "INTERN" && intern.userId !== actor.sub) {
      throw new DomainError("FORBIDDEN", "Akses ditolak", 403);
    }
    if (actor.role === "MENTOR" && intern.mentorId !== actor.sub) {
      throw new DomainError("FORBIDDEN", "Akses ditolak", 403);
    }

    const tasks = await prisma.task.findMany({
      where: { internId: intern.id },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });

    return { intern, tasks };
  }
}
