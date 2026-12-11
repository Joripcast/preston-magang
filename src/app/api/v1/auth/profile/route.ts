import bcrypt from "bcryptjs";
import { z } from "zod";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { getAuthCookieOptions } from "@/lib/cookie-options";
import { clearUserStatusCache, requireAuth } from "@/server/auth/guard";
import {
  AUTH_COOKIE_NAME,
  computePwdSig,
  signAuthToken,
  verifyPassword,
} from "@/server/auth/jwt";
import {
  isPhase4Enabled,
  mapPrestonRoleToCanonical,
} from "@/lib/canonical-rbac";
import { dispatchIdentitySync } from "@/lib/bridge";
import { prisma } from "@/server/db/prisma";

const profilePatchSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter").max(255).optional(),
  jobTitle: z.string().trim().max(120).optional().nullable(),
  avatarUrl: z
    .string()
    .max(500_000, "Ukuran foto profil terlalu besar")
    .refine(
      (val) => val.startsWith("data:image/") || val.startsWith("https://"),
      "Format foto profil tidak valid"
    )
    .optional()
    .nullable(),
  email: z.string().trim().email("Format email tidak valid").optional(),
  currentPassword: z.string().min(1).optional(),
  newPassword: z
    .string()
    .min(8, "Kata sandi baru minimal 8 karakter")
    .max(100)
    .optional(),
});

export async function PATCH(req: Request) {
  try {
    if (isPhase4Enabled()) {
      return fail(
        "FORBIDDEN",
        "Perubahan profil, avatar, email & kata sandi dikelola terpusat di STAFFORD pada Phase 4.",
        403
      );
    }
    const authUser = await requireAuth(req);
    const body = await req.json().catch(() => null);
    const parsed = profilePatchSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Data profil tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const existing = await prisma.user.findUnique({
      where: { id: authUser.sub },
    });
    if (!existing) {
      return fail("NOT_FOUND", "Akun tidak ditemukan", 404);
    }

    const data: {
      fullName?: string;
      jobTitle?: string | null;
      avatarUrl?: string | null;
      email?: string;
      passwordHash?: string;
      pwdSig?: string;
      minTokenIat?: bigint;
    } = {};

    if (parsed.data.fullName !== undefined) {
      data.fullName = parsed.data.fullName;
    }
    if (parsed.data.jobTitle !== undefined) {
      data.jobTitle = parsed.data.jobTitle || null;
    }
    if (parsed.data.avatarUrl !== undefined) {
      data.avatarUrl = parsed.data.avatarUrl;
    }

    if (
      parsed.data.email &&
      parsed.data.email.toLowerCase() !== existing.email.toLowerCase()
    ) {
      const normalized = parsed.data.email.toLowerCase();
      const dup = await prisma.user.findUnique({ where: { email: normalized } });
      if (dup && dup.id !== existing.id) {
        return fail("CONFLICT", "Email sudah digunakan akun lain", 409);
      }
      data.email = normalized;
    }

    if (parsed.data.newPassword) {
      if (!parsed.data.currentPassword) {
        return fail(
          "VALIDATION_ERROR",
          "Kata sandi saat ini wajib diisi untuk mengganti kata sandi",
          400
        );
      }
      const valid = await verifyPassword(
        parsed.data.currentPassword,
        existing.passwordHash
      );
      if (!valid) {
        return fail("UNAUTHORIZED", "Kata sandi saat ini tidak sesuai", 401);
      }
      data.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
      data.pwdSig = computePwdSig(data.passwordHash);
      data.minTokenIat = BigInt(Date.now());
    }

    const updated = await prisma.user.update({
      where: { id: existing.id },
      data,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        canonicalRole: true,
        divisionCode: true,
        jobTitle: true,
        avatarUrl: true,
        passwordHash: true,
        pwdSig: true,
        isActive: true,
      },
    });

    clearUserStatusCache(updated.id);

    if (isPhase4Enabled()) {
      void dispatchIdentitySync({
        email: updated.email,
        fullName: updated.fullName,
        ...(data.passwordHash ? { passwordHash: updated.passwordHash } : {}),
        ...(updated.pwdSig ? { pwdSig: updated.pwdSig } : {}),
        canonicalRole:
          updated.canonicalRole ?? mapPrestonRoleToCanonical(updated.role),
        divisionCode: updated.divisionCode ?? null,
        avatarUrl: updated.avatarUrl ?? null,
        isActive: updated.isActive,
        invalidateSessions: Boolean(data.passwordHash),
      });
    }

    const token = await signAuthToken({
      sub: updated.id,
      email: updated.email,
      role: updated.role,
      fullName: updated.fullName,
      pwdSig: updated.pwdSig ?? computePwdSig(updated.passwordHash),
    });

    const { passwordHash: _omitHash, pwdSig: _omitSig, ...safeUpdated } = updated;
    const res = ok(safeUpdated);
    res.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
