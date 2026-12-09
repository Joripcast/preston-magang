import { z } from "zod";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { InternService } from "@/server/services/intern.service";

const archiveUrlSchema = z.object({
  finalArchiveUrl: z.string().url().nullable(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ["HRD", "MENTOR"]);
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = archiveUrlSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "URL arsip tidak valid", 400);
    }

    const updated = await InternService.updateFinalArchiveUrl(
      id,
      parsed.data.finalArchiveUrl,
      user.sub,
      user.role
    );
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
