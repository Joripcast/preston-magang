import { created, fail, handleApiError } from "@/lib/api-response";
import { getAuthCookieOptions } from "@/lib/cookie-options";
import { registerSchema } from "@/lib/validators/auth";
import {
  AUTH_COOKIE_NAME,
  computePwdSig,
  hashPassword,
  signAuthToken,
} from "@/server/auth/jwt";
import { isPhase4Enabled } from "@/lib/canonical-rbac";
import { dispatchIdentitySync } from "@/lib/bridge";
import { prisma } from "@/server/db/prisma";
import { checkRateLimit, getClientIp } from "@/server/security/rate-limit";

export async function POST(req: Request) {
  try {
    if (process.env.NODE_ENV !== "test") {
      const rl = checkRateLimit(`register:${getClientIp(req)}`, 10, 60_000);
      if (!rl.allowed) {
        return fail(
          "RATE_LIMITED",
          "Terlalu banyak percobaan pendaftaran. Silakan coba lagi nanti.",
          429
        );
      }
    }
    const body = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return fail(
        "DUPLICATE_EMAIL",
        "Email sudah terdaftar. Silakan masuk menggunakan akun Anda.",
        409
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const pwdSig = computePwdSig(passwordHash);

    // Role is strictly locked to INTERN on public sign-up
    const user = await prisma.user.create({
      data: {
        email,
        fullName: parsed.data.fullName.trim(),
        passwordHash,
        pwdSig,
        role: "INTERN",
        canonicalRole: "INTERN",
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
      },
    });

    if (isPhase4Enabled()) {
      void dispatchIdentitySync({
        email: user.email,
        fullName: user.fullName,
        passwordHash,
        pwdSig,
        canonicalRole: "INTERN",
        isActive: true,
        invalidateSessions: false,
      });
    }

    const token = await signAuthToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      pwdSig,
    });

    const response = created({ token, user });
    response.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
