import crypto from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { computeBridgeSignature, signSsoHandoffToken } from "@/lib/bridge";
import { POST as identitySync } from "@/app/api/v1/bridge/identity-sync/route";
import { GET as ssoConsume } from "@/app/api/auth/sso-consume/route";

const runDbTests = Boolean(process.env.DATABASE_URL);

describe.skipIf(!runDbTests)(
  "Phase 4 Identity Sync Idempotency, Gate & SSO Anti-Replay (PRESTON)",
  () => {
    const testEmail = "phase4.sync.test@gsi.co.id";
    const originalPhase = process.env.PRESTON_ROLLOUT_PHASE;
    const originalSecret = process.env.GSI_BRIDGE_SECRET;

    beforeAll(() => {
      process.env.GSI_BRIDGE_SECRET =
        process.env.GSI_BRIDGE_SECRET ||
        "test-bridge-secret-at-least-32-characters";
    });

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email: testEmail } });
      await prisma.ssoConsumedNonce.deleteMany({ where: { email: testEmail } });
      if (originalPhase === undefined) delete process.env.PRESTON_ROLLOUT_PHASE;
      else process.env.PRESTON_ROLLOUT_PHASE = originalPhase;
      if (originalSecret === undefined) delete process.env.GSI_BRIDGE_SECRET;
      else process.env.GSI_BRIDGE_SECRET = originalSecret;
      await prisma.$disconnect();
    });

    it("blocks identity-sync with 403 when PRESTON_ROLLOUT_PHASE < 4", async () => {
      process.env.PRESTON_ROLLOUT_PHASE = "3";
      const res = await identitySync(
        new Request("http://localhost:3000/api/v1/bridge/identity-sync", {
          method: "POST",
          body: "{}",
        })
      );
      expect(res.status).toBe(403);
    });

    it("upserts user idempotently via identity-sync and blocks SSO replay", async () => {
      process.env.PRESTON_ROLLOUT_PHASE = "4";
      const eventId = crypto.randomUUID();
      const timestamp = String(Math.floor(Date.now() / 1000));
      const payload = JSON.stringify({
        eventType: "user.identity.synced",
        user: {
          email: testEmail,
          fullName: "Phase 4 Sync User",
          passwordHash: "scrypt:0011223344556677:8899aabbccddeeff",
          canonicalRole: "DIVISION_MENTOR",
          divisionCode: "ITDT",
          isActive: true,
        },
      });
      const sig = computeBridgeSignature(
        timestamp,
        eventId,
        payload,
        process.env.GSI_BRIDGE_SECRET!
      );

      const req1 = new Request(
        "http://localhost:3000/api/v1/bridge/identity-sync",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-GSI-Source": "RAHMA",
            "X-GSI-Timestamp": timestamp,
            "X-GSI-Event-Id": eventId,
            "X-GSI-Signature": sig,
          },
          body: payload,
        }
      );
      const res1 = await identitySync(req1);
      expect(res1.status).toBe(200);
      const json1 = await res1.json();
      expect(json1.data.idempotent).toBe(false);
      expect(json1.data.localRole).toBe("MENTOR");

      // Duplicate X-GSI-Event-Id -> idempotent: true
      const req2 = new Request(
        "http://localhost:3000/api/v1/bridge/identity-sync",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-GSI-Source": "RAHMA",
            "X-GSI-Timestamp": timestamp,
            "X-GSI-Event-Id": eventId,
            "X-GSI-Signature": sig,
          },
          body: payload,
        }
      );
      const res2 = await identitySync(req2);
      const json2 = await res2.json();
      expect(res2.status).toBe(200);
      expect(json2.data.idempotent).toBe(true);

      // SSO consume + anti-replay
      const ssoToken = signSsoHandoffToken(
        {
          email: testEmail,
          role: "MENTOR",
          canonical_role: "DIVISION_MENTOR",
          division_code: "ITDT",
          fullName: "Phase 4 Sync User",
          source: "RAHMA",
          target: "PRESTON",
        },
        60,
        process.env.GSI_BRIDGE_SECRET!
      );

      const consume1 = await ssoConsume(
        new Request(
          `http://localhost:3000/api/auth/sso-consume?token=${encodeURIComponent(ssoToken)}`
        )
      );
      expect(consume1.status).toBe(307);

      const consumeReplay = await ssoConsume(
        new Request(
          `http://localhost:3000/api/auth/sso-consume?token=${encodeURIComponent(ssoToken)}`
        )
      );
      expect(consumeReplay.status).toBe(401);
    });
  }
);
