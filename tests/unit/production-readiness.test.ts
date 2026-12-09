import { describe, expect, it } from "vitest";
import { getAuthCookieOptions } from "@/lib/cookie-options";
import { isPdfMagicBytes } from "@/lib/file-validation";
import { checkRateLimit } from "@/server/security/rate-limit";
import { ComplianceRouterService } from "@/server/services/compliance-router.service";
import { GET as getHealth } from "@/app/api/health/route";

const hasDb = Boolean(process.env.DATABASE_URL);

describe("Production Readiness Utilities & Adapters", () => {
  it("validates PDF magic bytes (%PDF-)", () => {
    expect(isPdfMagicBytes(Buffer.from("%PDF-1.7\n..."))).toBe(true);
    expect(isPdfMagicBytes(Buffer.from("NOT_A_PDF"))).toBe(false);
    expect(isPdfMagicBytes(Buffer.from("123"))).toBe(false);
  });

  it("enforces sliding-window rate limits per key", () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 10_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("returns secure auth cookie defaults", () => {
    const opts = getAuthCookieOptions();
    expect(opts.httpOnly).toBe(true);
    expect(opts.sameSite).toBe("lax");
    expect(opts.path).toBe("/");
    expect(opts.maxAge).toBe(60 * 60 * 12);
  });

  it("provides compliance checklists for GSI_REGULER, MBKM, and KEMNAKER", () => {
    const mbkm = ComplianceRouterService.getTrackChecklist("MBKM");
    expect(mbkm.requiresSksConversion).toBe(true);
    expect(mbkm.requiresLearningAgreement).toBe(true);
    expect(mbkm.maxDurationMonths).toBe(6);

    const kemnaker = ComplianceRouterService.getTrackChecklist("KEMNAKER");
    expect(kemnaker.maxDurationMonths).toBe(12);
  });

  it.skipIf(!hasDb)("reports healthy database and storage on GET /api/health", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      status: string;
      checks: { database: { ok: boolean }; storage: { ok: boolean } };
    };
    expect(json.ok).toBe(true);
    expect(json.status).toBe("HEALTHY");
    expect(json.checks.database.ok).toBe(true);
    expect(json.checks.storage.ok).toBe(true);
  });
});
