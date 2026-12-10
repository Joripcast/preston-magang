import { cookies, headers } from "next/headers";
import type { Role } from "@prisma/client";
import { DomainError } from "@/lib/api-response";
import { prisma } from "@/server/db/prisma";
import {
  AUTH_COOKIE_NAME,
  verifyAuthToken,
  type JwtPayload,
} from "@/server/auth/jwt";

const USER_STATUS_TTL_MS = 15_000;
const userStatusCache = new Map<
  string,
  {
    isActive: boolean;
    role: Role;
    pwdSig: string | null;
    minTokenIat: bigint | null;
    expiresAt: number;
  }
>();

export function clearUserStatusCache(userId?: string) {
  if (userId) {
    userStatusCache.delete(userId);
  } else {
    userStatusCache.clear();
  }
}

async function checkActiveUserStatus(userId: string): Promise<{
  isActive: boolean;
  role: Role;
  pwdSig: string | null;
  minTokenIat: bigint | null;
} | null> {
  const now = Date.now();
  const cached = userStatusCache.get(userId);
  if (cached && cached.expiresAt > now) {
    return {
      isActive: cached.isActive,
      role: cached.role,
      pwdSig: cached.pwdSig,
      minTokenIat: cached.minTokenIat,
    };
  }

  if (userStatusCache.size > 2000) {
    for (const [k, v] of userStatusCache.entries()) {
      if (v.expiresAt <= now) userStatusCache.delete(k);
    }
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { isActive: true, role: true, pwdSig: true, minTokenIat: true },
    });
    if (!dbUser) return null;
    userStatusCache.set(userId, {
      isActive: dbUser.isActive,
      role: dbUser.role,
      pwdSig: dbUser.pwdSig,
      minTokenIat: dbUser.minTokenIat,
      expiresAt: now + USER_STATUS_TTL_MS,
    });
    return dbUser;
  } catch {
    return null;
  }
}

export async function getAuthUserFromRequest(
  req?: Request
): Promise<JwtPayload | null> {
  let token: string | undefined;

  if (req) {
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    }
  } else {
    const hdrs = await headers();
    const authHeader = hdrs.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    }
  }

  if (!token) {
    if (req) {
      const cookieHeader = req.headers.get("cookie") ?? "";
      const match = cookieHeader
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`));
      if (match) {
        token = decodeURIComponent(match.split("=")[1] ?? "");
      }
    } else {
      const cookieStore = await cookies();
      token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    }
  }

  if (!token) return null;
  return verifyAuthToken(token);
}

export async function requireAuth(
  req: Request,
  allowedRoles?: Role[]
): Promise<JwtPayload> {
  const user = await getAuthUserFromRequest(req);
  if (!user) {
    throw new DomainError("UNAUTHORIZED", "Authentication required", 401);
  }
  const dbStatus = await checkActiveUserStatus(user.sub);
  if (dbStatus) {
    if (!dbStatus.isActive) {
      throw new DomainError(
        "UNAUTHORIZED",
        "Akun Anda telah dinonaktifkan oleh administrator",
        401
      );
    }
    if (
      dbStatus.minTokenIat &&
      user.iat !== undefined &&
      BigInt(user.iat) * 1000n < dbStatus.minTokenIat
    ) {
      throw new DomainError(
        "UNAUTHORIZED",
        "Sesi Anda telah dicabut. Silakan login kembali.",
        401
      );
    }
    if (user.pwdSig && dbStatus.pwdSig && user.pwdSig !== dbStatus.pwdSig) {
      throw new DomainError(
        "UNAUTHORIZED",
        "Kata sandi akun telah berubah. Silakan login kembali.",
        401
      );
    }
    user.role = dbStatus.role;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new DomainError(
      "FORBIDDEN",
      `Role ${user.role} is not authorized for this action`,
      403
    );
  }
  return user;
}
