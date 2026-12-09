import { handleApiError, ok } from "@/lib/api-response";
import { getSignatureService } from "@/server/adapters/signature/manual-signature.service";
import { requireAuth } from "@/server/auth/guard";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ["HRD"]);
    const { id } = await context.params;
    await getSignatureService().verifyPendingSignature(
      "OFFERING_LETTER",
      id,
      user.sub
    );
    return ok({ status: "SIGNED" });
  } catch (err) {
    return handleApiError(err);
  }
}
