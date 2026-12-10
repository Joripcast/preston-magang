import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { AUTH_COOKIE_NAME, signAuthToken } from "@/server/auth/jwt";
import { getAuthCookieOptions } from "@/lib/cookie-options";
import { verifySsoHandoffToken } from "@/lib/bridge";

function getWorkspacePath(role: string): string {
  switch (role) {
    case "INTERN":
      return "/intern";
    case "MENTOR":
      return "/mentor";
    case "EMPLOYEE":
      return "/tasks";
    case "ADMIN":
      return "/admin";
    case "HR_MANAGER":
      return "/analytics";
    default:
      return "/candidates";
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token") ?? "";

  const verified = verifySsoHandoffToken(token);
  if (!verified.ok) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: verified.reason },
      },
      { status: 401 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: verified.claims.email.toLowerCase() },
  });

  if (!user || !user.isActive) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Akun aktif tidak ditemukan di PRESTON",
        },
      },
      { status: 401 }
    );
  }

  const jwt = await signAuthToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
  });

  const targetUrl = new URL(getWorkspacePath(user.role), req.url);
  const response = NextResponse.redirect(targetUrl);
  response.cookies.set(AUTH_COOKIE_NAME, jwt, getAuthCookieOptions());
  return response;
}
