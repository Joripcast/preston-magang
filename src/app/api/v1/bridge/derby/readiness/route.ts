import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { prisma } from "@/server/db/prisma";
import { fetchDerbyInternReadiness } from "@/lib/derby-bridge-client";

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["HRD", "HR_MANAGER", "MENTOR", "ADMIN"]);
    const { searchParams } = new URL(req.url);
    const email = searchParams.get("email") ?? undefined;
    const internId = searchParams.get("internId") ?? undefined;

    const live = await fetchDerbyInternReadiness({ email, internId });
    if (live.available) {
      return ok(live);
    }

    // Fallback to PRESTON local persisted clearance snapshot if DERBY is offline
    const intern = await prisma.intern.findFirst({
      where: internId
        ? { id: internId }
        : email
          ? { user: { email: email.toLowerCase() } }
          : undefined,
      select: {
        exitClearanceStatus: true,
        exitClearanceChecksum: true,
        exitHandoverStatus: true,
        exitClearedAt: true,
      },
    });

    return ok({
      ...live,
      handoverStatus:
        intern?.exitHandoverStatus ??
        (intern?.exitClearanceStatus === "CLEARED"
          ? "VERIFIED_LOCKED"
          : "PENDING"),
      checksumSha256: intern?.exitClearanceChecksum ?? null,
      updatedAt: intern?.exitClearedAt?.toISOString() ?? null,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
