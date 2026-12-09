import { fail, handleApiError, ok } from "@/lib/api-response";
import { taskValidateSchema } from "@/lib/validators/tasks";
import { requireAuth } from "@/server/auth/guard";
import { TaskService } from "@/services/task-service";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ["MENTOR"]);
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = taskValidateSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Payload validasi tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const updated = await TaskService.validateAdHocTask(id, parsed.data, {
      sub: user.sub,
      role: user.role,
      email: user.email,
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
