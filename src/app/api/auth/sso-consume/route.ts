import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import {
  AUTH_COOKIE_NAME,
  computePwdSig,
  signAuthToken,
} from "@/server/auth/jwt";
import { getAuthCookieOptions } from "@/lib/cookie-options";
import { verifySsoHandoffToken } from "@/lib/bridge";
import { getRoleHomePath } from "@/lib/rbac";
import {
  isPhase4Enabled,
  mapCanonicalToPrestonRole,
  normalizeDivisionCode,
  type CanonicalRoleValue,
} from "@/lib/canonical-rbac";

export async function GET(req: Request) {
  if (!isPhase4Enabled()) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "Fitur Phase 4 (Unified SSO) belum diaktifkan.",
        },
      },
      { status: 403 }
    );
  }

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

  const target = (
    verified.claims.target_app ?? verified.claims.target
  )?.toUpperCase();
  if (target && target !== "PRESTON") {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Token SSO bukan untuk aplikasi PRESTON",
        },
      },
      { status: 401 }
    );
  }

  const jti = verified.claims.jti ?? verified.claims.nonce;
  if (!jti) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Nonce SSO (jti) tidak ditemukan pada token",
        },
      },
      { status: 401 }
    );
  }

  const existingNonce = await prisma.ssoConsumedNonce.findUnique({
    where: { jti },
  });
  if (existingNonce) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Token SSO sudah pernah digunakan (anti-replay)",
        },
      },
      { status: 401 }
    );
  }

  await prisma.ssoConsumedNonce.create({
    data: {
      jti,
      email: verified.claims.email.toLowerCase(),
      expiresAt: new Date(verified.claims.exp * 1000),
    },
  });

  const email = verified.claims.email.toLowerCase();
  let user = await prisma.user.findUnique({ where: { email } });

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

  // Sync canonical role & division code from SSO claims if provided
  const tokenCanonical = verified.claims.canonical_role as
    | CanonicalRoleValue
    | undefined;
  const tokenDivision = normalizeDivisionCode(verified.claims.division_code);
  if (tokenCanonical) {
    const mappedRole = mapCanonicalToPrestonRole(tokenCanonical, user.role);
    if (
      user.role !== mappedRole ||
      user.canonicalRole !== tokenCanonical ||
      user.divisionCode !== tokenDivision
    ) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          role: mappedRole,
          canonicalRole: tokenCanonical,
          divisionCode: tokenDivision,
        },
      });
    }
  }

  const jwt = await signAuthToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    pwdSig: user.pwdSig ?? computePwdSig(user.passwordHash),
  });

  const targetUrl = new URL(getRoleHomePath(user.role), req.url);
  const response = NextResponse.redirect(targetUrl);
  response.cookies.set(AUTH_COOKIE_NAME, jwt, getAuthCookieOptions());
  return response;
}
