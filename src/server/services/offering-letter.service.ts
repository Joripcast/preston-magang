import type { Prisma } from "@prisma/client";
import { DomainError } from "@/lib/api-response";
import type {
  ApprovalActionInput,
  DocumentDraftUpdateInput,
} from "@/lib/validators/recruitment";
import { prisma } from "@/server/db/prisma";
import type { DocumentSnapshot } from "@/server/pdf/document-pdf";
import { AuditService } from "./audit.service";
import { CodeGeneratorService } from "./code-generator.service";
import { PdfGeneratorService } from "./pdf-generator.service";

export class OfferingLetterService {
  static assertNotLocked(ol: { isLocked: boolean; status: string; code: string }) {
    if (ol.isLocked || ol.status === "LOCKED" || ol.status === "SIGNED") {
      throw new DomainError(
        "DOCUMENT_LOCKED",
        `Dokumen ${ol.code} berstatus ${ol.status} dan terkunci permanen (read-only)`,
        409
      );
    }
  }

  static async list() {
    return prisma.offeringLetter.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        interview: {
          include: {
            candidate: {
              include: {
                mentor: { select: { id: true, fullName: true } },
                track: { select: { id: true, code: true } },
              },
            },
          },
        },
        signatures: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });
  }

  static async getById(id: string) {
    const ol = await prisma.offeringLetter.findUnique({
      where: { id },
      include: {
        interview: {
          include: {
            candidate: {
              include: {
                mentor: { select: { id: true, fullName: true, email: true } },
                track: { select: { id: true, code: true, name: true } },
              },
            },
          },
        },
        signatures: { orderBy: { createdAt: "desc" } },
        contract: { select: { id: true, code: true, status: true } },
      },
    });
    if (!ol) {
      throw new DomainError("NOT_FOUND", "Offering Letter (SO1) tidak ditemukan", 404);
    }
    return ol;
  }

  static async createFromInterview(interviewId: string, actorId: string) {
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        candidate: {
          include: {
            mentor: { select: { fullName: true } },
            track: { select: { code: true } },
          },
        },
        offeringLetter: true,
      },
    });

    if (!interview) {
      throw new DomainError("NOT_FOUND", "Data interview (C1) tidak ditemukan", 404);
    }

    if (interview.decision !== "DITERIMA") {
      throw new DomainError(
        "GATEKEEPER_BLOCKED",
        `Kandidat ${interview.code} berstatus ${interview.decision}. Hanya kandidat DITERIMA yang dapat masuk ke alur Offering Letter & MCU.`,
        422
      );
    }

    if (interview.offeringLetter) {
      throw new DomainError(
        "DUPLICATE_OFFERING_LETTER",
        `Offering Letter (${interview.offeringLetter.code}) sudah dibuat untuk ${interview.code}`,
        409
      );
    }

    const c = interview.candidate;
    const snapshot: DocumentSnapshot = {
      candidateName: c.fullName,
      candidateEmail: c.email,
      identityNumber: c.identityNumber,
      identityType: c.identityType,
      division: c.division,
      mentorName: c.mentor.fullName,
      trackCode: c.track.code,
      startDate: c.startDate.toISOString().slice(0, 10),
      endDate: c.endDate.toISOString().slice(0, 10),
      compensationAmount: Number(c.compensationAmount),
      workingHours: c.workingHours,
      customNotes: null,
    };

    return prisma.$transaction(async (tx) => {
      const code = await CodeGeneratorService.nextCode(tx, "SO1");
      const ol = await tx.offeringLetter.create({
        data: {
          code,
          interviewId: interview.id,
          status: "DRAFT",
          isLocked: false,
          snapshotData: snapshot as unknown as Prisma.InputJsonValue,
          createdBy: actorId,
        },
      });

      await AuditService.recordEvent(tx, {
        eventType: "OL_ISSUED",
        entityType: "OFFERING_LETTER",
        entityId: ol.id,
        actorId,
        payload: { code: ol.code, interviewCode: interview.code },
      });

      return ol;
    });
  }

  static async updateDraft(
    id: string,
    input: DocumentDraftUpdateInput,
    _actorId: string
  ) {
    const ol = await prisma.offeringLetter.findUnique({ where: { id } });
    if (!ol) {
      throw new DomainError("NOT_FOUND", "Offering Letter tidak ditemukan", 404);
    }

    OfferingLetterService.assertNotLocked(ol);

    if (ol.status !== "DRAFT" && ol.status !== "REVISION_NEEDED") {
      throw new DomainError(
        "INVALID_STATUS",
        `Dokumen ${ol.code} berstatus ${ol.status} dan tidak dapat diubah`,
        409
      );
    }

    const prev = ol.snapshotData as unknown as DocumentSnapshot;
    const nextSnapshot: DocumentSnapshot = {
      ...prev,
      ...(input.division !== undefined ? { division: input.division } : {}),
      ...(input.workingHours !== undefined
        ? { workingHours: input.workingHours }
        : {}),
      ...(input.compensationAmount !== undefined
        ? { compensationAmount: input.compensationAmount }
        : {}),
      ...(input.startDate !== undefined
        ? { startDate: input.startDate.slice(0, 10) }
        : {}),
      ...(input.endDate !== undefined
        ? { endDate: input.endDate.slice(0, 10) }
        : {}),
      ...(input.customNotes !== undefined
        ? { customNotes: input.customNotes }
        : {}),
    };

    return prisma.offeringLetter.update({
      where: { id },
      data: {
        snapshotData: nextSnapshot as unknown as Prisma.InputJsonValue,
      },
    });
  }

  static async submitForApproval(id: string) {
    const ol = await prisma.offeringLetter.findUnique({ where: { id } });
    if (!ol) {
      throw new DomainError("NOT_FOUND", "Offering Letter tidak ditemukan", 404);
    }

    OfferingLetterService.assertNotLocked(ol);

    if (ol.status !== "DRAFT" && ol.status !== "REVISION_NEEDED") {
      throw new DomainError(
        "INVALID_STATUS",
        `Hanya dokumen DRAFT atau REVISION_NEEDED yang dapat diajukan`,
        409
      );
    }

    return prisma.offeringLetter.update({
      where: { id },
      data: { status: "PENDING_APPROVAL" },
    });
  }

  static async review(
    id: string,
    input: ApprovalActionInput,
    actorId: string
  ) {
    const ol = await prisma.offeringLetter.findUnique({
      where: { id },
      include: { interview: { select: { code: true } } },
    });
    if (!ol) {
      throw new DomainError("NOT_FOUND", "Offering Letter tidak ditemukan", 404);
    }

    OfferingLetterService.assertNotLocked(ol);

    if (ol.status !== "PENDING_APPROVAL") {
      throw new DomainError(
        "INVALID_STATUS",
        `Dokumen ${ol.code} harus berstatus PENDING_APPROVAL untuk direview`,
        409
      );
    }

    if (input.action === "REJECT") {
      return prisma.$transaction(async (tx) => {
        const updated = await tx.offeringLetter.update({
          where: { id },
          data: {
            status: "REVISION_NEEDED",
            approvalNotes: input.notes!.trim(),
          },
        });

        await AuditService.recordEvent(tx, {
          eventType: "DOCUMENT_REJECTED",
          entityType: "OFFERING_LETTER",
          entityId: ol.id,
          actorId,
          payload: { code: ol.code, notes: input.notes!.trim() },
        });

        return updated;
      });
    }

    const approvedAt = new Date();
    const stored = await PdfGeneratorService.generateAndStore({
      kind: "OFFERING_LETTER",
      code: ol.code,
      upstreamCode: ol.interview.code,
      snapshot: ol.snapshotData as unknown as DocumentSnapshot,
      approvedAt,
    });

    return prisma.$transaction(async (tx) => {
      const updated = await tx.offeringLetter.update({
        where: { id },
        data: {
          status: "LOCKED",
          isLocked: true,
          approvedBy: actorId,
          approvedAt,
          approvalNotes: input.notes ?? null,
          fileUrl: stored.fileUrl,
          storageProvider: stored.provider,
        },
      });

      await AuditService.recordEvent(tx, {
        eventType: "OL_APPROVED",
        entityType: "OFFERING_LETTER",
        entityId: ol.id,
        actorId,
        payload: { code: ol.code, approvedAt: approvedAt.toISOString() },
      });

      await AuditService.recordEvent(tx, {
        eventType: "OL_LOCKED",
        entityType: "OFFERING_LETTER",
        entityId: ol.id,
        actorId,
        payload: {
          code: ol.code,
          fileUrl: stored.fileUrl,
          storageProvider: stored.provider,
        },
      });

      return updated;
    });
  }
}
