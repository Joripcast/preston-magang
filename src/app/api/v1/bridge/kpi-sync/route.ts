import { z } from "zod";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { OutboxWorkerService } from "@/server/services/outbox-worker.service";

const kpiSyncBodySchema = z
  .object({
    period: z
      .string()
      .regex(/^\d{4}-\d{2}$/, "Format periode harus YYYY-MM")
      .optional(),
    dispatchImmediately: z.boolean().optional(),
  })
  .optional();

export async function POST(req: Request) {
  try {
    await requireAuth(req, ["ADMIN", "HR_MANAGER"]);
    const body = await req.json().catch(() => ({}));
    const parsed = kpiSyncBodySchema.safeParse(body);
    const period = parsed.success ? parsed.data?.period : undefined;
    const dispatchImmediately =
      parsed.success && parsed.data?.dispatchImmediately !== undefined
        ? parsed.data.dispatchImmediately
        : true;

    const queued = await OutboxWorkerService.enqueueMonthlyKpiSnapshot(period);
    const dispatch = dispatchImmediately
      ? await OutboxWorkerService.dispatchBridgeOutbox(25)
      : null;

    return ok({ queued, dispatch });
  } catch (err) {
    return handleApiError(err);
  }
}
