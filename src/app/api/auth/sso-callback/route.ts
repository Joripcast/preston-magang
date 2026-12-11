import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import {
  AUTH_COOKIE_NAME,
  computePwdSig,
  signAuthToken,
} from "@/server/auth/jwt";
import { getAuthCookieOptions } from "@/lib/cookie-options";
import {
  computeBridgeSignature,
  getBridgeSecret,
  verifySsoHandoffToken,
} from "@/lib/bridge";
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
          message: "Fitur Phase 4 (STAFFORD SSO Callback) belum diaktifkan.",
        },
      },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token") ?? "";
  if (!token) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Token SSO tidak ditemukan" },
      },
      { status: 401 }
    );
  }

  let claims: {
    email: string;
    fullName?: string | null;
    nrp?: string | null;
    avatarUrl?: string | null;
    canonical_role?: CanonicalRoleValue;
    division_code?: string | null;
  } | null = null;

  const staffordUrl = (process.env.STAFFORD_BASE_URL ?? "")
    .trim()
    .replace(/\/+$/, "");
  if (staffordUrl) {
    try {
      const rawBody = JSON.stringify({ token, targetApp: "PRESTON" });
      const ts = String(Math.floor(Date.now() / 1000));
      const evtId = crypto.randomUUID();
      const sig = computeBridgeSignature(ts, evtId, rawBody, getBridgeSecret());
      const exRes = await fetch(`${staffordUrl}/api/sso/exchange`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-GSI-Source": "PRESTON",
          "X-GSI-Timestamp": ts,
          "X-GSI-Event-Id": evtId,
          "X-GSI-Signature": sig,
        },
        body: rawBody,
        signal: AbortSignal.timeout(3000),
      });
      if (exRes.ok) {
        const exJson = (await exRes.json()) as {
          success?: boolean;
          data?: {
            user?: {
              email?: string;
              fullName?: string | null;
              nrp?: string | null;
              avatarUrl?: string | null;
              canonicalRole?: CanonicalRoleValue;
              divisionCode?: string | null;
            };
          };
        };
        if (exJson?.success && exJson?.data?.user?.email) {
          claims = {
            email: exJson.data.user.email,
            fullName: exJson.data.user.fullName,
            nrp: exJson.data.user.nrp ?? null,
            avatarUrl: exJson.data.user.avatarUrl ?? null,
            canonical_role: exJson.data.user.canonicalRole,
            division_code: exJson.data.user.divisionCode,
          };
        }
      } else if (exRes.status === 401) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "UNAUTHORIZED",
              message: "Token SSO ditolak atau kedaluwarsa di STAFFORD",
            },
          },
          { status: 401 }
        );
      }
    } catch {
      // Fallback to local HMAC verification if STAFFORD HTTP is unreachable
    }
  }

  if (!claims) {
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
          error: { code: "UNAUTHORIZED", message: "Nonce SSO (jti) tidak ditemukan" },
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
          error: { code: "UNAUTHORIZED", message: "Token SSO sudah dipakai" },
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
    claims = {
      email: verified.claims.email,
      fullName: verified.claims.full_name as string | undefined,
      nrp: (verified.claims.nrp as string | null | undefined) ?? null,
      avatarUrl: (verified.claims.avatar_url as string | null | undefined) ?? null,
      canonical_role: verified.claims.canonical_role as
        | CanonicalRoleValue
        | undefined,
      division_code: verified.claims.division_code,
    };
  }

  const upserted = await upsertPrestonUserFromSsoClaims(claims);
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
