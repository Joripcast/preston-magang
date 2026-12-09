import { z } from "zod";
import { created, fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { OfferingLetterService } from "@/server/services/offering-letter.service";

const createOlSchema = z.object({
  interviewId: z.string().uuid(),
});

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["HRD", "HR_MANAGER", "ADMIN"]);
    const data = await OfferingLetterService.list();
    return ok(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth(req, ["HRD"]);
    const body = await req.json().catch(() => null);
    const parsed = createOlSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "interviewId wajib diisi", 400);
    }

    const ol = await OfferingLetterService.createFromInterview(
      parsed.data.interviewId,
      user.sub
    );
    return created(ol);
  } catch (err) {
    return handleApiError(err);
  }
}
