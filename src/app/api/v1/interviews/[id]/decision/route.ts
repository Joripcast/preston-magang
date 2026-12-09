import { fail, handleApiError, ok } from "@/lib/api-response";
import { interviewDecisionSchema } from "@/lib/validators/recruitment";
import { requireAuth } from "@/server/auth/guard";
import { InterviewService } from "@/server/services/interview.service";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ["HRD"]);
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = interviewDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        "Keputusan interview (DITERIMA/DITOLAK) tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const result = await InterviewService.decide(id, parsed.data, user.sub);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
