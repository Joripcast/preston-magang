import crypto from "node:crypto";

export const BRIDGE_MAX_SKEW_SECONDS = 300; // 5 minutes
export const SSO_TOKEN_TTL_SECONDS = 60; // 60 seconds

export function getBridgeSecret(): string {
  const secret = process.env.GSI_BRIDGE_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < 32) {
      throw new Error(
        "GSI_BRIDGE_SECRET wajib diset (minimal 32 karakter) pada lingkungan produksi"
      );
    }
    return secret;
  }
  return secret || "gsi-fleet-bridge-dev-secret-change-in-production-32chars";
}

export function getDerbyBaseUrl(): string {
  return (process.env.DERBY_BASE_URL || "http://localhost:3001").replace(
    /\/+$/,
    ""
  );
}

export function getRahmaBaseUrl(): string {
  return (process.env.RAHMA_BASE_URL || "http://localhost:3456").replace(
    /\/+$/,
    ""
  );
}

export function computeBridgeSignature(
  timestamp: string,
  eventId: string,
  rawBody: string,
  secret = getBridgeSecret()
): string {
  const canonical = `${timestamp}.${eventId}.${rawBody}`;
  return crypto.createHmac("sha256", secret).update(canonical).digest("hex");
}

export function buildBridgeHeaders(
  rawBody: string,
  options?: {
    source?: string;
    timestamp?: string;
    eventId?: string;
    secret?: string;
  }
): Record<string, string> {
  const source = options?.source ?? "PRESTON";
  const timestamp =
    options?.timestamp ?? Math.floor(Date.now() / 1000).toString();
  const eventId = options?.eventId ?? crypto.randomUUID();
  const signature = computeBridgeSignature(
    timestamp,
    eventId,
    rawBody,
    options?.secret ?? getBridgeSecret()
  );

  return {
    "Content-Type": "application/json",
    "X-GSI-Source": source,
    "X-GSI-Timestamp": timestamp,
    "X-GSI-Event-Id": eventId,
    "X-GSI-Signature": signature,
  };
}

function parseTimestampMs(raw: string): number | null {
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    return trimmed.length <= 10 ? num * 1000 : num;
  }
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(
      Buffer.from(a, "utf8"),
      Buffer.from(b, "utf8")
    );
  } catch {
    return false;
  }
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const cleanA = a.replace(/^sha256=/i, "").trim().toLowerCase();
  const cleanB = b.replace(/^sha256=/i, "").trim().toLowerCase();
  return timingSafeStringEqual(cleanA, cleanB);
}

export type BridgeVerificationResult =
  | {
      ok: true;
      source: string;
      timestamp: string;
      eventId: string;
    }
  | {
      ok: false;
      reason: string;
    };

export function verifyBridgeSignature(params: {
  rawBody: string;
  headers: Headers | Record<string, string | undefined>;
  maxSkewSeconds?: number;
  nowMs?: number;
  secret?: string;
}): BridgeVerificationResult {
  const getHeader = (name: string): string | undefined => {
    if (params.headers instanceof Headers) {
      return params.headers.get(name) ?? undefined;
    }
    const lower = name.toLowerCase();
    for (const [k, v] of Object.entries(params.headers)) {
      if (k.toLowerCase() === lower) return v;
    }
    return undefined;
  };

  const source = getHeader("X-GSI-Source")?.trim();
  const timestamp = getHeader("X-GSI-Timestamp")?.trim();
  const eventId = getHeader("X-GSI-Event-Id")?.trim();
  const signature = getHeader("X-GSI-Signature")?.trim();

  if (!source || !timestamp || !eventId || !signature) {
    return {
      ok: false,
      reason:
        "Header wajib X-GSI-Source, X-GSI-Timestamp, X-GSI-Event-Id, dan X-GSI-Signature tidak lengkap",
    };
  }

  const tsMs = parseTimestampMs(timestamp);
  if (tsMs === null) {
    return { ok: false, reason: "Format X-GSI-Timestamp tidak valid" };
  }

  const maxSkewMs = (params.maxSkewSeconds ?? BRIDGE_MAX_SKEW_SECONDS) * 1000;
  const nowMs = params.nowMs ?? Date.now();
  if (Math.abs(nowMs - tsMs) > maxSkewMs) {
    return {
      ok: false,
      reason: "X-GSI-Timestamp kedaluwarsa (melebihi toleransi 5 menit)",
    };
  }

  const expected = computeBridgeSignature(
    timestamp,
    eventId,
    params.rawBody,
    params.secret ?? getBridgeSecret()
  );

  if (!timingSafeHexEqual(signature, expected)) {
    return { ok: false, reason: "Tanda tangan HMAC-SHA256 tidak valid" };
  }

  return { ok: true, source, timestamp, eventId };
}

export interface SsoHandoffClaims {
  jti?: string;
  sub?: string;
  email: string;
  role: string;
  canonical_role?: string;
  division_code?: string | null;
  fullName: string;
  full_name?: string;
  nrp?: string | null;
  avatar_url?: string | null;
  source: string;
  target: "RAHMA" | "PRESTON" | "DERBY";
  target_app?: "RAHMA" | "PRESTON" | "DERBY";
  iat: number;
  exp: number;
  nonce?: string;
}

export function signSsoHandoffToken(
  claims: Omit<SsoHandoffClaims, "iat" | "exp">,
  ttlSeconds = SSO_TOKEN_TTL_SECONDS,
  secret = getBridgeSecret()
): string {
  const iat = Math.floor(Date.now() / 1000);
  const jti = claims.jti ?? claims.nonce ?? crypto.randomUUID();
  const fullClaims: SsoHandoffClaims = {
    ...claims,
    jti,
    sub: claims.sub ?? claims.email,
    nonce: jti,
    target_app: claims.target_app ?? claims.target,
    iat,
    exp: iat + ttlSeconds,
  };
  const encodedPayload = Buffer.from(
    JSON.stringify(fullClaims),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${sig}`;
}

export function verifySsoHandoffToken(
  token: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  secret = getBridgeSecret()
): { ok: true; claims: SsoHandoffClaims } | { ok: false; reason: string } {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, reason: "Format SSO token tidak valid" };
  }

  const [encodedPayload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  if (!timingSafeStringEqual(sig, expectedSig)) {
    return { ok: false, reason: "Tanda tangan SSO token tidak valid" };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as SsoHandoffClaims;
    if (!parsed.email || typeof parsed.exp !== "number") {
      return { ok: false, reason: "Klaim SSO token tidak lengkap" };
    }
    if (nowSeconds > parsed.exp) {
      return { ok: false, reason: "SSO token telah kedaluwarsa (> 60 detik)" };
    }
    return { ok: true, claims: parsed };
  } catch {
    return { ok: false, reason: "Payload SSO token rusak" };
  }
}

export async function sendFleetBridgeEvent(
  targetBaseUrl: string,
  path: string,
  payloadObj: Record<string, unknown>,
  eventId = crypto.randomUUID()
) {
  const baseUrl = String(targetBaseUrl || "").trim().replace(/\/+$/, "");
  const secret = getBridgeSecret();
  if (!baseUrl || !secret) return { ok: false, skipped: true };

  const rawBody = JSON.stringify(payloadObj);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = computeBridgeSignature(timestamp, eventId, rawBody, secret);

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-GSI-Source": "PRESTON",
        "X-GSI-Timestamp": timestamp,
        "X-GSI-Event-Id": eventId,
        "X-GSI-Signature": signature,
      },
      body: rawBody,
      signal: AbortSignal.timeout(4000),
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function dispatchIdentitySync(userPayload: {
  email: string;
  fullName?: string;
  passwordHash?: string;
  pwdSig?: string;
  canonicalRole: string;
  divisionCode?: string | null;
  avatarUrl?: string | null;
  isActive?: boolean;
  invalidateSessions?: boolean;
}) {
  const targets = [getRahmaBaseUrl(), getDerbyBaseUrl()].filter(Boolean);
  const eventId = crypto.randomUUID();
  const payload = { eventType: "user.identity.synced", user: userPayload };
  return Promise.all(
    targets.map((url) =>
      sendFleetBridgeEvent(url, "/api/v1/bridge/identity-sync", payload, eventId)
    )
  );
}

export async function dispatchGlobalLogout(email: string) {
  const targets = [getRahmaBaseUrl(), getDerbyBaseUrl()].filter(Boolean);
  const eventId = crypto.randomUUID();
  const payload = {
    eventType: "user.session.revoked",
    user: { email: email.trim().toLowerCase(), revokedAt: Date.now() },
  };
  return Promise.all(
    targets.map((url) =>
      sendFleetBridgeEvent(url, "/api/v1/bridge/identity-sync", payload, eventId)
    )
  );
}
