import { z } from "zod";
import { DomainError, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import {
  getDerbyBaseUrl,
  getRahmaBaseUrl,
  signSsoHandoffToken,
  SSO_TOKEN_TTL_SECONDS,
} from "@/lib/bridge";
import {
  isPhase4Enabled,
  mapPrestonRoleToCanonical,
} from "@/lib/canonical-rbac";
import { prisma } from "@/server/db/prisma";

const handoffSchema = z.object({
  target: z.enum(["RAHMA", "DERBY", "PRESTON"]).optional(),
  targetApp: z.enum(["RAHMA", "DERBY", "PRESTON"]).optional(),
  nextPath: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  try {
    if (!isPhase4Enabled()) {
      throw new DomainError(
        "FORBIDDEN",
        "Fitur Phase 4 (Unified SSO) belum diaktifkan.",
        403
      );
    }
    const user = await requireAuth(req);
    const body = await req.json().catch(() => ({}));
    const parsed = handoffSchema.safeParse(body);
    const target = parsed.success
      ? parsed.data.target ?? parsed.data.targetApp
      : undefined;
    if (!target) {
      throw new DomainError(
        "VALIDATION_ERROR",
        "Target aplikasi harus RAHMA, DERBY, atau PRESTON",
        400
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.sub },
      select: { canonicalRole: true, divisionCode: true },
    });

    const token = signSsoHandoffToken({
      sub: user.sub,
      email: user.email,
      role: user.role,
      canonical_role:
        dbUser?.canonicalRole ?? mapPrestonRoleToCanonical(user.role),
      division_code: dbUser?.divisionCode ?? null,
      fullName: user.fullName,
      source: "PRESTON",
      target,
    });

    const baseUrl =
      target === "RAHMA"
        ? getRahmaBaseUrl()
        : target === "DERBY"
          ? getDerbyBaseUrl()
          : "";

    const rawNext = parsed.success ? parsed.data.nextPath?.trim() : undefined;
    const safeNext =
      rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
        ? rawNext
        : undefined;

    const url = `${baseUrl}/api/auth/sso-consume?token=${encodeURIComponent(token)}${
      safeNext ? `&next=${encodeURIComponent(safeNext)}` : ""
    }`;
    return ok({
      target,
      url,
      expiresInSeconds: SSO_TOKEN_TTL_SECONDS,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
