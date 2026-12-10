import crypto from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { buildBridgeHeaders, signSsoHandoffToken } from "@/lib/bridge";
import { signAuthToken } from "@/server/auth/jwt";
import { POST as postClearance } from "@/app/api/v1/bridge/clearance/route";
import { GET as getCertificate } from "@/app/api/v1/interns/[id]/certificate/route";
import { POST as postSsoHandoff } from "@/app/api/auth/sso-handoff/route";
import { GET as getSsoConsume } from "@/app/api/auth/sso-consume/route";

const runDbTests = Boolean(process.env.DATABASE_URL);

describe.skipIf(!runDbTests)(
  "GSI Fleet Bridge Clearance, Idempotency & SSO Handoff (DB)",
  () => {
    let internId = "";
    let internEmail = "";
    let mentorId = "";
    let handoverTaskId = "";
    let staffToken = "";
    const createdEventIds: string[] = [];

    beforeAll(async () => {
      const intern = await prisma.intern.findFirstOrThrow({
        include: {
          user: { select: { id: true, email: true, fullName: true } },
        },
      });
      internId = intern.id;
      internEmail = intern.user.email;
      mentorId = intern.mentorId;

      const task = await prisma.task.create({
        data: {
          code: `TSK-BRG-${Date.now().toString().slice(-6)}`,
          internId,
          mentorId,
          createdBy: mentorId,
          title: "Serah Terima Perangkat & Akses DERBY",
          category: "Handover",
          status: "IN_PROGRESS",
          priority: "HIGH",
          colorHex: "#0A7B83",
          isAdHoc: false,
        },
      });
      handoverTaskId = task.id;

      const staff = await prisma.user.findUniqueOrThrow({
        where: { email: "staff.hc@gsi.co.id" },
      });
      staffToken = await signAuthToken({
        sub: staff.id,
        email: staff.email,
        role: staff.role,
        fullName: staff.fullName,
      });
    });

    afterAll(async () => {
      if (handoverTaskId) {
        await prisma.task.deleteMany({ where: { id: handoverTaskId } });
      }
      if (createdEventIds.length > 0) {
        await prisma.processedBridgeEvent.deleteMany({
          where: { eventId: { in: createdEventIds } },
        });
      }
      await prisma.$disconnect();
    });

    it("rejects invalid HMAC signature with 401", async () => {
      const rawBody = JSON.stringify({
        eventType: "derby.handover.verified",
        internId,
      });
      const res = await postClearance(
        new Request("http://localhost/api/v1/bridge/clearance", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-GSI-Source": "DERBY",
            "X-GSI-Timestamp": Math.floor(Date.now() / 1000).toString(),
            "X-GSI-Event-Id": crypto.randomUUID(),
            "X-GSI-Signature": "deadbeef".repeat(8),
          },
          body: rawBody,
        })
      );
      expect(res.status).toBe(401);
    });

    it("verifies clearance, marks handover Kanban task DONE, logs audit_events, and enforces idempotency", async () => {
      const eventId = crypto.randomUUID();
      createdEventIds.push(eventId);

      const rawBody = JSON.stringify({
        eventType: "derby.handover.verified",
        corporateEmail: internEmail,
        handoverCode: "HND-2026-0099",
        notes: "Semua aset & dokumentasi terverifikasi di DERBY",
      });
      const headers = buildBridgeHeaders(rawBody, {
        source: "DERBY",
        eventId,
      });

      const res1 = await postClearance(
        new Request("http://localhost/api/v1/bridge/clearance", {
          method: "POST",
          headers,
          body: rawBody,
        })
      );
      expect(res1.status).toBe(200);
      const json1 = await res1.json();
      expect(json1.success).toBe(true);
      expect(json1.data.idempotent).toBe(false);
      expect(json1.data.exitClearanceStatus).toBe("CLEARED");
      expect(json1.data.closedTaskIds).toContain(handoverTaskId);

      // Verify DB state
      const updatedIntern = await prisma.intern.findUniqueOrThrow({
        where: { id: internId },
      });
      expect(updatedIntern.exitClearanceStatus).toBe("CLEARED");
      expect(updatedIntern.exitClearedAt).not.toBeNull();

      const updatedTask = await prisma.task.findUniqueOrThrow({
        where: { id: handoverTaskId },
      });
      expect(updatedTask.status).toBe("DONE");

      const audit = await prisma.auditEvent.findFirst({
        where: {
          eventType: "EXIT_CLEARANCE_VERIFIED",
          entityType: "INTERN",
          entityId: internId,
        },
        orderBy: { createdAt: "desc" },
      });
      expect(audit).not.toBeNull();

      // Replay with same X-GSI-Event-Id -> idempotent: true
      const res2 = await postClearance(
        new Request("http://localhost/api/v1/bridge/clearance", {
          method: "POST",
          headers,
          body: rawBody,
        })
      );
      expect(res2.status).toBe(200);
      const json2 = await res2.json();
      expect(json2.success).toBe(true);
      expect(json2.data.idempotent).toBe(true);
    });

    it("enforces SHA-256 checksum hard-gate on graduation certificate PDF export", async () => {
      // Reset checksum to null to verify Hard-Gate blocks export (409)
      await prisma.intern.update({
        where: { id: internId },
        data: {
          exitClearanceStatus: "PENDING",
          exitClearanceChecksum: null,
          exitHandoverStatus: null,
        },
      });

      const lockedRes = await getCertificate(
        new Request(`http://localhost/api/v1/interns/${internId}/certificate`, {
          headers: { Authorization: `Bearer ${staffToken}` },
        }),
        { params: Promise.resolve({ id: internId }) }
      );
      expect(lockedRes.status).toBe(409);

      // Unlock via signed derby.handover.verified with 64-char SHA-256 checksum
      const checksumSha256 = crypto
        .createHash("sha256")
        .update("derby-handover-packet-locked")
        .digest("hex");
      const eventId = crypto.randomUUID();
      createdEventIds.push(eventId);
      const rawBody = JSON.stringify({
        eventType: "derby.handover.verified",
        internId,
        handoverStatus: "VERIFIED_LOCKED",
        checksumSha256,
        handoverCode: "HND-2026-CERT-01",
      });
      const headers = buildBridgeHeaders(rawBody, { source: "DERBY", eventId });
      const clrRes = await postClearance(
        new Request("http://localhost/api/v1/bridge/clearance", {
          method: "POST",
          headers,
          body: rawBody,
        })
      );
      expect(clrRes.status).toBe(200);

      const certRes = await getCertificate(
        new Request(`http://localhost/api/v1/interns/${internId}/certificate`, {
          headers: { Authorization: `Bearer ${staffToken}` },
        }),
        { params: Promise.resolve({ id: internId }) }
      );
      expect(certRes.status).toBe(200);
      expect(certRes.headers.get("content-type")).toContain("application/pdf");
      expect(certRes.headers.get("x-derby-checksum-sha256")).toBe(
        checksumSha256
      );
    });

    it("issues 60s SSO handoff URL and consumes valid token into session cookie", async () => {
      const prevPhase = process.env.PRESTON_ROLLOUT_PHASE;
      process.env.PRESTON_ROLLOUT_PHASE = "4";
      try {
        const handoffRes = await postSsoHandoff(
          new Request("http://localhost/api/auth/sso-handoff", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${staffToken}`,
            },
            body: JSON.stringify({ target: "DERBY" }),
          })
        );
        expect(handoffRes.status).toBe(200);
        const handoffJson = await handoffRes.json();
        expect(handoffJson.data.expiresInSeconds).toBe(60);
        expect(handoffJson.data.url).toContain("/api/auth/sso-consume?token=");

        // Consume token locally on PRESTON
        const localToken = signSsoHandoffToken({
          email: "staff.hc@gsi.co.id",
          role: "HRD",
          fullName: "Sari Wijaya",
          source: "RAHMA",
          target: "PRESTON",
        });
        const consumeRes = await getSsoConsume(
          new Request(
            `http://localhost/api/auth/sso-consume?token=${encodeURIComponent(localToken)}`
          )
        );
        expect(consumeRes.status).toBe(307);
        const setCookie = consumeRes.headers.get("set-cookie") ?? "";
        expect(setCookie).toContain("preston_token=");
      } finally {
        if (prevPhase === undefined) delete process.env.PRESTON_ROLLOUT_PHASE;
        else process.env.PRESTON_ROLLOUT_PHASE = prevPhase;
      }
    });
  }
);
