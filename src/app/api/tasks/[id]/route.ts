import { fail, handleApiError, ok } from "@/lib/api-response";
import { taskUpdateSchema } from "@/lib/validators/tasks";
import { requireAuth } from "@/server/auth/guard";
import { TaskService } from "@/services/task-service";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "MENTOR",
      "INTERN",
      "EMPLOYEE",
      "ADMIN",
    ]);
    const { id } = await context.params;
    const data = await TaskService.getTaskById(id, {
      sub: user.sub,
      role: user.role,
      email: user.email,
    });
    return ok(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "MENTOR",
      "INTERN",
      "ADMIN",
    ]);
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = taskUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Payload pembaruan tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const updated = await TaskService.updateTask(id, parsed.data, {
      sub: user.sub,
      role: user.role,
      email: user.email,
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "MENTOR",
      "ADMIN",
    ]);
    const { id } = await context.params;
    const result = await TaskService.deleteTask(id, {
      sub: user.sub,
      role: user.role,
      email: user.email,
    });
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
