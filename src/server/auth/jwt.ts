import crypto from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  fullName: string;
  pwdSig?: string;
  iat?: number;
}

const getSecret = () => {
  const envSecret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!envSecret || envSecret.length < 32) {
      throw new Error(
        "JWT_SECRET wajib diset (minimal 32 karakter) pada lingkungan produksi"
      );
    }
    return new TextEncoder().encode(envSecret);
  }
  const secret =
    envSecret || "preston-gsi-dev-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
};

export const AUTH_COOKIE_NAME = "preston_token";

export function computePwdSig(passwordHash: string): string {
  return crypto
    .createHash("sha256")
    .update(String(passwordHash || ""))
    .digest("hex")
    .slice(0, 16);
}

export async function signAuthToken(payload: JwtPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    role: payload.role,
    fullName: payload.fullName,
    ...(payload.pwdSig ? { pwdSig: payload.pwdSig } : {}),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSecret());
}

export async function verifyAuthToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.sub || !payload.role || !payload.email) {
      return null;
    }
    return {
      sub: payload.sub,
      email: String(payload.email),
      role: payload.role as Role,
      fullName: String(payload.fullName ?? ""),
      pwdSig: typeof payload.pwdSig === "string" ? payload.pwdSig : undefined,
      iat: typeof payload.iat === "number" ? payload.iat : undefined,
    };
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  if (!hash || typeof hash !== "string") return false;
  if (/^\$2[aby]\$\d{2}\$/.test(hash)) {
    return bcrypt.compare(password, hash);
  }
  const normalized = hash.startsWith("scrypt:") ? hash.slice(7) : hash;
  const [salt, expectedHex] = normalized.split(":");
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
