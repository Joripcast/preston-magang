import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { prisma } from "@/server/db/prisma";
import { CandidateService } from "@/server/services/candidate.service";
import { InterviewService } from "@/server/services/interview.service";
import { OfferingLetterService } from "@/server/services/offering-letter.service";
import { ContractService } from "@/server/services/contract.service";
import { ManualSignatureService } from "@/server/adapters/signature/manual-signature.service";
import { PATCH as patchOfferingLetter } from "@/app/api/v1/offering-letters/[id]/route";
import { PATCH as patchContract } from "@/app/api/v1/contracts/[id]/route";
import { GET as getAnalytics } from "@/app/api/v1/analytics/summary/route";
import { signAuthToken } from "@/server/auth/jwt";

const runDbTests = Boolean(process.env.DATABASE_URL);

describe.skipIf(!runDbTests)(
  "PRESTON End-to-End Relational Flow, Lock & Audit Outbox (DB)",
  () => {
    let hrdUserId = "";
    let hrManagerId = "";
    let mentorId = "";
    let adminId = "";
    let trackId = "";
    let hrdToken = "";
    let adminToken = "";
    let internToken = "";
    let testEmail = `test.intern.${Date.now()}@example.com`;
    let rejectedEmail = `test.rejected.${Date.now()}@example.com`;

    beforeAll(async () => {
      const hrd = await prisma.user.findFirstOrThrow({ where: { role: "HRD" } });
      const mgr = await prisma.user.findFirstOrThrow({
        where: { role: "HR_MANAGER" },
      });
      const mentor = await prisma.user.findFirstOrThrow({
        where: { role: "MENTOR" },
      });
      const admin = await prisma.user.findFirstOrThrow({
        where: { role: "ADMIN" },
      });
      const track = await prisma.programTrack.findUniqueOrThrow({
        where: { code: "GSI_REGULER" },
      });

      hrdUserId = hrd.id;
      hrManagerId = mgr.id;
      mentorId = mentor.id;
      adminId = admin.id;
      trackId = track.id;

      hrdToken = await signAuthToken({
        sub: hrd.id,
        email: hrd.email,
        role: "HRD",
        fullName: hrd.fullName,
      });
      adminToken = await signAuthToken({
        sub: admin.id,
        email: admin.email,
        role: "ADMIN",
        fullName: admin.fullName,
      });
    });

    afterAll(async () => {
      await prisma.$disconnect();
    });

    it("blocks DITOLAK candidate from Offering Letter (422) and completes C1 -> SO1 -> PKWT/KONTRAK -> LOCKED -> SIGNED with audit_events", async () => {
      // 1. Rejected candidate gatekeeper test
      const rej = await CandidateService.createWithInterview(
        {
          fullName: "Kandidat Ditolak",
          email: rejectedEmail,
          identityNumber: "3174000000000001",
          identityType: "NIK",
          phone: "08120000001",
          division: "Digital Solution",
          mentorId,
          trackId,
          startDate: "2026-12-01",
          endDate: "2027-03-01",
          compensationAmount: 2000000,
          workingHours: "08:00 - 17:00 WIB",
        },
        hrdUserId
      );
      await InterviewService.decide(
        rej.interview.id,
        { decision: "DITOLAK", score: 45, notes: "Belum sesuai" },
        hrdUserId
      );
      await expect(
        OfferingLetterService.createFromInterview(rej.interview.id, hrdUserId)
      ).rejects.toMatchObject({ statusCode: 422 });

      // 2. Accepted candidate full flow
      const acc = await CandidateService.createWithInterview(
        {
          fullName: "Nadia Putri",
          email: testEmail,
          identityNumber: "21060120140099",
          identityType: "NIM",
          phone: "081299988877",
          division: "Digital Solution",
          mentorId,
          trackId,
          startDate: "2026-12-01",
          endDate: "2027-03-01",
          compensationAmount: 3000000,
          workingHours: "08:00 - 17:00 WIB",
        },
        hrdUserId
      );

      const decided = await InterviewService.decide(
        acc.interview.id,
        { decision: "DITERIMA", score: 92, notes: "Sangat baik" },
        hrdUserId
      );
      expect(decided.provisionedInternAccount?.email).toBe(testEmail);

      const internUser = await prisma.user.findUniqueOrThrow({
        where: { email: testEmail },
      });
      internToken = await signAuthToken({
        sub: internUser.id,
        email: internUser.email,
        role: "INTERN",
        fullName: internUser.fullName,
      });

      // 3. Create SO1 -> Submit -> Approve/Lock -> Sign
      const ol = await OfferingLetterService.createFromInterview(
        acc.interview.id,
        hrdUserId
      );
      await OfferingLetterService.submitForApproval(ol.id);
      const lockedOl = await OfferingLetterService.review(
        ol.id,
        { action: "APPROVE", notes: "OK" },
        hrManagerId
      );
      expect(lockedOl.status).toBe("LOCKED");
      expect(lockedOl.isLocked).toBe(true);

      // Verify HTTP PATCH on LOCKED SO1 is rejected (409) for both HRD & ADMIN
      const patchOlReq = new Request(
        `http://localhost/api/v1/offering-letters/${ol.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${hrdToken}`,
          },
          body: JSON.stringify({ compensationAmount: 9999999 }),
        }
      );
      const patchOlRes = await patchOfferingLetter(patchOlReq, {
        params: Promise.resolve({ id: ol.id }),
      });
      expect([403, 409]).toContain(patchOlRes.status);

      // Gatekeeper: PKWT blocked before SO1 SIGNED
      await expect(
        ContractService.createFromOfferingLetter(ol.id, hrdUserId)
      ).rejects.toMatchObject({ statusCode: 422 });

      // Upload signed SO1 PDF
      const sigService = new ManualSignatureService();
      const samplePdf = Buffer.from("%PDF-1.4\n%%EOF");
      await sigService.submitManualSignature({
        documentType: "OFFERING_LETTER",
        documentId: ol.id,
        actorId: hrdUserId,
        actorRole: "HRD",
        fileName: "so1-signed.pdf",
        mimeType: "application/pdf",
        buffer: samplePdf,
      });

      // 4. Create PKWT -> Submit -> Approve/Lock -> Verify 409 on PATCH -> Sign
      const contract = await ContractService.createFromOfferingLetter(
        ol.id,
        hrdUserId
      );
      await ContractService.submitForApproval(contract.id);
      const lockedContract = await ContractService.review(
        contract.id,
        { action: "APPROVE" },
        hrManagerId
      );
      expect(lockedContract.status).toBe("LOCKED");

      const patchContractReq = new Request(
        `http://localhost/api/v1/contracts/${contract.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ division: "Hacked" }),
        }
      );
      const patchContractRes = await patchContract(patchContractReq, {
        params: Promise.resolve({ id: contract.id }),
      });
      expect([403, 409]).toContain(patchContractRes.status);

      await sigService.submitManualSignature({
        documentType: "CONTRACT",
        documentId: contract.id,
        actorId: hrdUserId,
        actorRole: "HRD",
        fileName: "pkwt-signed.pdf",
        mimeType: "application/pdf",
        buffer: samplePdf,
      });

      // 5. RBAC check: INTERN denied analytics (403)
      const analyticsRes = await getAnalytics(
        new Request("http://localhost/api/v1/analytics/summary", {
          headers: { Authorization: `Bearer ${internToken}` },
        })
      );
      expect(analyticsRes.status).toBe(403);

      // 6. Verify audit_events outbox recorded lifecycle transitions
      const events = await prisma.auditEvent.findMany({
        where: {
          entityId: { in: [acc.interview.id, ol.id, contract.id] },
        },
      });
      const types = new Set(events.map((e) => e.eventType));
      expect(types.has("INTERVIEW_DECIDED")).toBe(true);
      expect(types.has("OL_ISSUED")).toBe(true);
      expect(types.has("OL_APPROVED")).toBe(true);
      expect(types.has("OL_LOCKED")).toBe(true);
      expect(types.has("OL_SIGNED")).toBe(true);
      expect(types.has("CONTRACT_ISSUED")).toBe(true);
      expect(types.has("CONTRACT_APPROVED")).toBe(true);
      expect(types.has("CONTRACT_LOCKED")).toBe(true);
      expect(types.has("CONTRACT_SIGNED")).toBe(true);
    });
  }
);
