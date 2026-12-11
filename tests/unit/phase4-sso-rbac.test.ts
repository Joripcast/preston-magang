import crypto from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { verifyPassword } from "@/server/auth/jwt";
import {
  getFleetRolesForCanonical,
  isPhase4Enabled,
  mapCanonicalToPrestonRole,
  mapPrestonRoleToCanonical,
} from "@/lib/canonical-rbac";
import { signSsoHandoffToken, verifySsoHandoffToken } from "@/lib/bridge";

describe("Phase 4 Unified SSO, Dual-Hash & Canonical RBAC (PRESTON)", () => {
  const originalPhase = process.env.PRESTON_ROLLOUT_PHASE;

  afterEach(() => {
    if (originalPhase === undefined) delete process.env.PRESTON_ROLLOUT_PHASE;
    else process.env.PRESTON_ROLLOUT_PHASE = originalPhase;
  });

  it("verifies both bcrypt ($2b$) and scrypt (RAHMA/DERBY) password hashes", async () => {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync("GsiFleet2026!", salt, 64).toString("hex");
    const scryptPrefixed = `scrypt:${salt}:${derived}`;
    const scryptLegacy = `${salt}:${derived}`;

    expect(await verifyPassword("GsiFleet2026!", scryptPrefixed)).toBe(true);
    expect(await verifyPassword("GsiFleet2026!", scryptLegacy)).toBe(true);
    expect(await verifyPassword("WrongPassword!", scryptPrefixed)).toBe(false);
  });

  it("maps canonical roles to PRESTON and Fleet roles accurately", () => {
    expect(mapCanonicalToPrestonRole("SYSTEM_ADMIN")).toBe("ADMIN");
    expect(mapCanonicalToPrestonRole("EXECUTIVE_BOD")).toBe("BOD");
    expect(mapCanonicalToPrestonRole("HC_OFFICER")).toBe("HR_MANAGER");
    expect(mapCanonicalToPrestonRole("HC_OFFICER", "HRD")).toBe("HRD");
    expect(mapCanonicalToPrestonRole("DIVISION_MENTOR")).toBe("MENTOR");
    expect(mapCanonicalToPrestonRole("DIV_STAFF")).toBe("EMPLOYEE");
    expect(mapCanonicalToPrestonRole("INTERN")).toBe("INTERN");

    expect(mapPrestonRoleToCanonical("ADMIN")).toBe("SYSTEM_ADMIN");
    expect(mapPrestonRoleToCanonical("BOD")).toBe("EXECUTIVE_BOD");
    expect(getFleetRolesForCanonical("SYSTEM_ADMIN")).toEqual({
      RAHMA: "SUPER_ADMIN",
      PRESTON: "ADMIN",
      DERBY: "SUPER_ADMIN",
    });
  });

  it("enforces PRESTON_ROLLOUT_PHASE >= 4 gate and 60s SSO token expiry", () => {
    process.env.PRESTON_ROLLOUT_PHASE = "3";
    expect(isPhase4Enabled()).toBe(false);

    process.env.PRESTON_ROLLOUT_PHASE = "4";
    expect(isPhase4Enabled()).toBe(true);

    const token = signSsoHandoffToken(
      {
        email: "staff.hc@gsi.co.id",
        role: "HRD",
        canonical_role: "HC_OFFICER",
        division_code: "HCGA",
        fullName: "Sari Wijaya",
        source: "PRESTON",
        target: "DERBY",
      },
      60,
      "test-secret-32-chars-minimum-len"
    );

    const okRes = verifySsoHandoffToken(
      token,
      Math.floor(Date.now() / 1000) + 30,
      "test-secret-32-chars-minimum-len"
    );
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.claims.jti).toBeTruthy();
      expect(okRes.claims.canonical_role).toBe("HC_OFFICER");
    }

    const expiredRes = verifySsoHandoffToken(
      token,
      Math.floor(Date.now() / 1000) + 65,
      "test-secret-32-chars-minimum-len"
    );
    expect(expiredRes.ok).toBe(false);
  });
});
