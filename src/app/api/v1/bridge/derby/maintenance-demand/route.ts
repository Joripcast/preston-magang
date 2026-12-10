import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { fetchDerbyMaintenanceDemand } from "@/lib/derby-bridge-client";

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["HRD", "HR_MANAGER", "MENTOR", "ADMIN"]);
    const result = await fetchDerbyMaintenanceDemand();
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
