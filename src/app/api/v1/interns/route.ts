import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { InternService } from "@/server/services/intern.service";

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
    const data = await InternService.listForUser(user.sub, user.role);
    return ok(data);
  } catch (err) {
    return handleApiError(err);
  }
}
