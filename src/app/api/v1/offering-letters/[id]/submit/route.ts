import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { OfferingLetterService } from "@/server/services/offering-letter.service";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req, ["HRD"]);
    const { id } = await context.params;
    const updated = await OfferingLetterService.submitForApproval(id);
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
