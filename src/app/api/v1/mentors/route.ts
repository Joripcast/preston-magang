import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { AdminService } from "@/server/services/admin.service";

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["HRD", "HR_MANAGER", "ADMIN"]);
    const mentors = await AdminService.listMentors();
    return ok(mentors);
  } catch (err) {
    return handleApiError(err);
  }
}
