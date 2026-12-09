import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { AdminService } from "@/server/services/admin.service";

const updateTrackSchema = z.object({
  id: z.string().uuid(),
  isActive: z.boolean().optional(),
  complianceRules: z.record(z.unknown()).optional(),
});

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["ADMIN", "HRD", "HR_MANAGER"]);
    const tracks = await AdminService.listTracks();
    return ok(tracks);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const body = await req.json().catch(() => null);
    const parsed = updateTrackSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Payload track tidak valid", 400);
    }

    const updated = await AdminService.updateTrack(parsed.data.id, {
      isActive: parsed.data.isActive,
      complianceRules: parsed.data.complianceRules as
        | Prisma.InputJsonValue
        | undefined,
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
