import { created, fail, handleApiError, ok } from "@/lib/api-response";
import { candidateInputSchema } from "@/lib/validators/recruitment";
import { requireAuth } from "@/server/auth/guard";
import { CandidateService } from "@/server/services/candidate.service";

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["HRD", "HR_MANAGER", "ADMIN"]);
    const data = await CandidateService.list();
    return ok(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth(req, ["HRD"]);
    const body = await req.json().catch(() => null);
    const parsed = candidateInputSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        "Data kandidat tidak lengkap atau tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const result = await CandidateService.createWithInterview(
      parsed.data,
      user.sub
    );
    return created(result);
  } catch (err) {
    return handleApiError(err);
  }
}
