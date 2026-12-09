import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { OutboxWorkerService } from "@/server/services/outbox-worker.service";

export async function POST(req: Request) {
  try {
    await requireAuth(req, ["ADMIN", "HRD", "HR_MANAGER"]);
    const summary = await OutboxWorkerService.processPendingEvents(50);
    return ok(summary);
  } catch (err) {
    return handleApiError(err);
  }
}
