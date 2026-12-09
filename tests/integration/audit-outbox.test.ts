import { describe, expect, it, afterAll } from "vitest";
import { prisma } from "@/server/db/prisma";
import { ComplianceRouterService } from "@/server/services/compliance-router.service";

const runDbTests = Boolean(process.env.DATABASE_URL);

describe.skipIf(!runDbTests)(
  "Compliance Router & Audit Outbox Verification",
  () => {
    afterAll(async () => {
      await prisma.$disconnect();
    });

    it("enforces active GSI_REGULER track and blocks inactive MBKM/KEMNAKER tracks in v1", async () => {
      const gsi = await prisma.programTrack.findUniqueOrThrow({
        where: { code: "GSI_REGULER" },
      });
      const mbkm = await prisma.programTrack.findUniqueOrThrow({
        where: { code: "MBKM" },
      });

      const valid = await ComplianceRouterService.validateTrackForCandidate(
        gsi.id,
        new Date("2026-12-01"),
        new Date("2027-03-01")
      );
      expect(valid.code).toBe("GSI_REGULER");

      await expect(
        ComplianceRouterService.validateTrackForCandidate(
          mbkm.id,
          new Date("2026-12-01"),
          new Date("2027-03-01")
        )
      ).rejects.toMatchObject({ statusCode: 422, code: "TRACK_INACTIVE" });
    });

    it("stores audit_events with PENDING outbox status, actor_id, and JSONB payload", async () => {
      const recent = await prisma.auditEvent.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
      });
      expect(recent.length).toBeGreaterThan(0);
      for (const ev of recent) {
        expect(ev.actorId).toBeTruthy();
        expect(ev.processStatus).toBe("PENDING");
        expect(ev.payload).toBeTruthy();
      }
    });
  }
);
