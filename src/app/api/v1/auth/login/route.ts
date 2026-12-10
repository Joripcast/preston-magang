import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import {
  AUTH_COOKIE_NAME,
  computePwdSig,
  signAuthToken,
  verifyPassword,
} from "@/server/auth/jwt";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { getAuthCookieOptions } from "@/lib/cookie-options";
import { checkRateLimit, getClientIp } from "@/server/security/rate-limit";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    if (process.env.NODE_ENV !== "test") {
      const rl = checkRateLimit(`login:${getClientIp(req)}`, 20, 60_000);
      if (!rl.allowed) {
        return fail(
          "RATE_LIMITED",
          "Terlalu banyak percobaan login. Silakan coba lagi dalam 1 menit.",
          429
        );
      }
    }
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        "Email and password are required",
        400,
        parsed.error.flatten()
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });

    if (!user || !user.isActive) {
      return fail("UNAUTHORIZED", "Invalid email or password", 401);
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return fail("UNAUTHORIZED", "Invalid email or password", 401);
    }

    const token = await signAuthToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      pwdSig: user.pwdSig ?? computePwdSig(user.passwordHash),
    });

    const response = ok({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
