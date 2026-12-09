import type { TaskPriority, TaskStatus } from "@prisma/client";
import { created, fail, handleApiError, ok } from "@/lib/api-response";
import { taskCreateSchema } from "@/lib/validators/tasks";
import { requireAuth } from "@/server/auth/guard";
import { TaskService } from "@/services/task-service";

export async function GET(req: Request) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "MENTOR",
      "INTERN",
      "EMPLOYEE",
      "ADMIN",
    ]);

    const url = new URL(req.url);
    const sp = url.searchParams;
    const isAdHocParam = sp.get("isAdHoc");

    const tasks = await TaskService.listTasks(
      { sub: user.sub, role: user.role, email: user.email },
      {
        internId: sp.get("internId"),
        mentorId: sp.get("mentorId"),
        division: sp.get("division"),
        priority: (sp.get("priority") as TaskPriority | null) || null,
        status: (sp.get("status") as TaskStatus | null) || null,
        isAdHoc:
          isAdHocParam === "true"
            ? true
            : isAdHocParam === "false"
              ? false
              : null,
        search: sp.get("search"),
      }
    );

    return ok(tasks);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "MENTOR",
      "EMPLOYEE",
      "ADMIN",
    ]);

    const body = await req.json().catch(() => null);
    const parsed = taskCreateSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Payload tugas tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const task = await TaskService.createTask(parsed.data, {
      sub: user.sub,
      role: user.role,
      email: user.email,
    });
    return created(task);
  } catch (err) {
    return handleApiError(err);
  }
}
