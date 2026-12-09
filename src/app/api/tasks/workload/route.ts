import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { TaskService } from "@/services/task-service";

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["HRD", "HR_MANAGER", "ADMIN"]);
    const summary = await TaskService.getWorkloadSummary();
    return ok(summary);
  } catch (err) {
    return handleApiError(err);
  }
}
