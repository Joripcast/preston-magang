import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { AnalyticsService } from "@/server/services/analytics.service";

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["HRD", "HR_MANAGER"]);
    const data = await AnalyticsService.getSummary(30);
    return ok(data);
  } catch (err) {
    return handleApiError(err);
  }
}
