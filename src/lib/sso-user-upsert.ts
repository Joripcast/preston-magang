import crypto from "node:crypto";
import { prisma } from "@/server/db/prisma";
import { computePwdSig } from "@/server/auth/jwt";
import {
  mapCanonicalToPrestonRole,
  normalizeDivisionCode,
  type CanonicalRoleValue,
} from "@/lib/canonical-rbac";

export interface PrestonSsoClaims {
  email: string;
  fullName?: string | null;
  nrp?: string | null;
  avatarUrl?: string | null;
  canonical_role?: CanonicalRoleValue;
  division_code?: string | null;
}

export async function upsertPrestonUserFromSsoClaims(claims: PrestonSsoClaims) {
  const email = claims.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && !existing.isActive) {
    return { inactive: true as const, user: null };
  }

  const tokenCanonical = claims.canonical_role ?? existing?.canonicalRole ?? null;
  const tokenDivision = normalizeDivisionCode(claims.division_code ?? existing?.divisionCode);
  const mappedRole = claims.canonical_role
    ? mapCanonicalToPrestonRole(claims.canonical_role, existing?.role ?? null)
    : (existing?.role ?? "EMPLOYEE");
  const nextName =
    claims.fullName?.trim() || existing?.fullName || email.split("@")[0] || "User";
  const nextNrp =
    claims.nrp !== undefined ? claims.nrp || null : (existing?.nrp ?? null);
  const nextAvatar =
    claims.avatarUrl !== undefined
      ? claims.avatarUrl || null
      : (existing?.avatarUrl ?? null);

  if (existing) {
    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        fullName: nextName,
        nrp: nextNrp,
        avatarUrl: nextAvatar,
        role: mappedRole,
        canonicalRole: tokenCanonical,
        divisionCode: tokenDivision,
      },
    });
    return { inactive: false as const, user: updated };
  }

  const randomPassword = crypto.randomBytes(24).toString("hex");
  const passwordHash = `sso:${crypto.createHash("sha256").update(randomPassword).digest("hex")}`;
  const pwdSig = computePwdSig(passwordHash);

  const created = await prisma.user.create({
    data: {
      email,
      fullName: nextName,
      nrp: nextNrp,
      avatarUrl: nextAvatar,
      passwordHash,
      pwdSig,
      role: mappedRole,
      canonicalRole: tokenCanonical,
      divisionCode: tokenDivision,
      isActive: true,
    },
  });
  return { inactive: false as const, user: created };
}
