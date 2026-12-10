import { z } from "zod";
import { DomainError, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import {
  getDerbyBaseUrl,
  getRahmaBaseUrl,
  signSsoHandoffToken,
  SSO_TOKEN_TTL_SECONDS,
} from "@/lib/bridge";

const handoffSchema = z.object({
  target: z.enum(["RAHMA", "DERBY", "PRESTON"]),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuth(req);
    const body = await req.json().catch(() => ({}));
    const parsed = handoffSchema.safeParse(body);
    if (!parsed.success) {
      throw new DomainError(
        "VALIDATION_ERROR",
        "Target aplikasi harus RAHMA, DERBY, atau PRESTON",
        400
      );
    }

    const { target } = parsed.data;
    const token = signSsoHandoffToken({
      sub: user.sub,
      email: user.email,
      role: user.role,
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

    const url = `${baseUrl}/api/auth/sso-consume?token=${encodeURIComponent(token)}`;
    return ok({
      target,
      url,
      expiresInSeconds: SSO_TOKEN_TTL_SECONDS,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
