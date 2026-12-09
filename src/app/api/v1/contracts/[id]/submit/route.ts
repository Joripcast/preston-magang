import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { ContractService } from "@/server/services/contract.service";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req, ["HRD"]);
    const { id } = await context.params;
    const updated = await ContractService.submitForApproval(id);
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
