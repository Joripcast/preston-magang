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
  type CanonicalRoleValue,
} from "@/lib/canonical-rbac";
import { upsertPrestonUserFromSsoClaims } from "@/lib/sso-user-upsert";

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

  const upserted = await upsertPrestonUserFromSsoClaims({
    email: verified.claims.email,
    fullName: verified.claims.full_name as string | undefined,
    nrp: (verified.claims.nrp as string | null | undefined) ?? null,
    avatarUrl: (verified.claims.avatar_url as string | null | undefined) ?? null,
    canonical_role: verified.claims.canonical_role as CanonicalRoleValue | undefined,
    division_code: verified.claims.division_code,
  });

  if (upserted.inactive || !upserted.user) {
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
  const user = upserted.user;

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
