import { cookies, headers } from "next/headers";
import type { Role } from "@prisma/client";
import { DomainError } from "@/lib/api-response";
import {
  AUTH_COOKIE_NAME,
  verifyAuthToken,
  type JwtPayload,
} from "@/server/auth/jwt";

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
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new DomainError(
      "FORBIDDEN",
      `Role ${user.role} is not authorized for this action`,
      403
    );
  }
  return user;
}
