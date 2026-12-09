import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  fullName: string;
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

export async function signAuthToken(payload: JwtPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    role: payload.role,
    fullName: payload.fullName,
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
  return bcrypt.compare(password, hash);
}
