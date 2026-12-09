import { fail, handleApiError, ok } from "@/lib/api-response";
import { approvalActionSchema } from "@/lib/validators/recruitment";
import { requireAuth } from "@/server/auth/guard";
import { OfferingLetterService } from "@/server/services/offering-letter.service";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ["HR_MANAGER"]);
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = approvalActionSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Payload review tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const updated = await OfferingLetterService.review(id, parsed.data, user.sub);
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
