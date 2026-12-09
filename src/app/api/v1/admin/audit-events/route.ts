import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { AdminService } from "@/server/services/admin.service";

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const data = await AdminService.getAuditAndStorageStatus();
    return ok(data);
  } catch (err) {
    return handleApiError(err);
  }
}
