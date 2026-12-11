import { fail, handleApiError, ok } from "@/lib/api-response";
import { verifyBridgeSignature } from "@/lib/bridge";
import {
  isPhase4Enabled,
  mapCanonicalToPrestonRole,
  normalizeDivisionCode,
  type CanonicalRoleValue,
} from "@/lib/canonical-rbac";
import { computePwdSig } from "@/server/auth/jwt";
import { clearUserStatusCache } from "@/server/auth/guard";
import { prisma } from "@/server/db/prisma";

export async function POST(req: Request) {
  try {
    if (!isPhase4Enabled()) {
      return fail(
        "FORBIDDEN",
        "Fitur Phase 4 (Identity Sync) belum diaktifkan.",
        403
      );
    }

    const rawBody = await req.text();
    const verified = verifyBridgeSignature({ headers: req.headers, rawBody });
    if (!verified.ok) {
      return fail("UNAUTHORIZED", verified.reason, 401);
    }

    let body: {
      eventType?: string;
      user?: {
        email?: string;
        fullName?: string;
        nrp?: string | null;
        passwordHash?: string;
        pwdSig?: string;
        canonicalRole?: CanonicalRoleValue;
        divisionCode?: string | null;
        avatarUrl?: string | null;
        isActive?: boolean;
        invalidateSessions?: boolean;
      };
    };
    try {
      body = JSON.parse(rawBody || "{}");
    } catch {
      return fail("VALIDATION_ERROR", "Payload JSON tidak valid", 400);
    }

    const eventType = String(body.eventType ?? "").trim();
    const userPayload = body.user ?? {};
    const email = String(userPayload.email ?? "").trim().toLowerCase();
    if (!email) {
      return fail("VALIDATION_ERROR", "Email pengguna wajib diisi", 400);
    }

    const existingEvent = await prisma.processedBridgeEvent.findUnique({
      where: { eventId: verified.eventId },
    });
    if (existingEvent) {
      return ok({ idempotent: true });
    }

    if (eventType === "user.session.revoked") {
      const updated = await prisma.user.updateMany({
        where: { email },
        data: { minTokenIat: BigInt(Date.now()) },
      });
      if (updated.count > 0) {
        const u = await prisma.user.findUnique({
          where: { email },
          select: { id: true },
        });
        if (u) clearUserStatusCache(u.id);
      }
      await prisma.processedBridgeEvent.create({
        data: {
          eventId: verified.eventId,
          source: verified.source,
          eventType,
        },
      });
      return ok({ idempotent: false, email, revoked: true });
    }

    if (eventType !== "user.identity.synced") {
      return fail(
        "VALIDATION_ERROR",
        `Event type "${eventType}" tidak didukung`,
        400
      );
    }

    const canonicalRole: CanonicalRoleValue =
      userPayload.canonicalRole ?? "DIV_STAFF";
    const divisionCode = normalizeDivisionCode(userPayload.divisionCode);

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    const localRole = mapCanonicalToPrestonRole(
      canonicalRole,
      existingUser?.role ?? null
    );
    const nextHash =
      userPayload.passwordHash || existingUser?.passwordHash || "";
    const nextPwdSig =
      userPayload.pwdSig || (nextHash ? computePwdSig(nextHash) : null);
    const nextActive =
      typeof userPayload.isActive === "boolean"
        ? userPayload.isActive
        : existingUser?.isActive ?? true;
    const invalidate =
      Boolean(userPayload.invalidateSessions) ||
      Boolean(
        existingUser &&
          ((userPayload.passwordHash &&
            userPayload.passwordHash !== existingUser.passwordHash) ||
            existingUser.isActive !== nextActive)
      );

    const saved = existingUser
      ? await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            ...(userPayload.fullName?.trim()
              ? { fullName: userPayload.fullName.trim() }
              : {}),
            ...(userPayload.nrp !== undefined ? { nrp: userPayload.nrp || null } : {}),
            role: localRole,
            canonicalRole,
            divisionCode,
            ...(userPayload.passwordHash
              ? { passwordHash: userPayload.passwordHash }
              : {}),
            ...(nextPwdSig ? { pwdSig: nextPwdSig } : {}),
            ...(userPayload.avatarUrl !== undefined
              ? { avatarUrl: userPayload.avatarUrl }
              : {}),
            isActive: nextActive,
            ...(invalidate ? { minTokenIat: BigInt(Date.now()) } : {}),
          },
        })
      : await prisma.user.create({
          data: {
            email,
            fullName: userPayload.fullName?.trim() || email.split("@")[0],
            nrp: userPayload.nrp ?? null,
            passwordHash: nextHash,
            pwdSig: nextPwdSig,
            role: localRole,
            canonicalRole,
            divisionCode,
            avatarUrl: userPayload.avatarUrl ?? null,
            isActive: nextActive,
            ...(invalidate ? { minTokenIat: BigInt(Date.now()) } : {}),
          },
        });

    clearUserStatusCache(saved.id);

    await prisma.processedBridgeEvent.create({
      data: {
        eventId: verified.eventId,
        source: verified.source,
        eventType,
      },
    });

    return ok({
      idempotent: false,
      email: saved.email,
      localRole: saved.role,
      canonicalRole,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
