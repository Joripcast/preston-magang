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
import { getDerbyBaseUrl } from "@/lib/bridge";

export class ContractService {
  static assertNotLocked(contract: {
    isLocked: boolean;
    status: string;
    code: string;
  }) {
    if (
      contract.isLocked ||
      contract.status === "LOCKED" ||
      contract.status === "SIGNED"
    ) {
      throw new DomainError(
        "DOCUMENT_LOCKED",
        `Kontrak ${contract.code} berstatus ${contract.status} dan terkunci permanen (read-only)`,
        409
      );
    }
  }

  static async list() {
    return prisma.contract.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        offeringLetter: {
          select: {
            id: true,
            code: true,
            interview: {
              select: {
                id: true,
                code: true,
                candidate: {
                  select: {
                    id: true,
                    fullName: true,
                    division: true,
                    mentor: { select: { id: true, fullName: true } },
                  },
                },
              },
            },
          },
        },
        signatures: { orderBy: { createdAt: "desc" }, take: 1 },
        intern: {
          select: {
            id: true,
            status: true,
            exitClearanceStatus: true,
            exitClearanceChecksum: true,
            exitHandoverStatus: true,
            exitClearedAt: true,
          },
        },
      },
    });
  }

  static async getById(id: string) {
    const contract = await prisma.contract.findUnique({
      where: { id },
      include: {
        offeringLetter: {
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
          },
        },
        signatures: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!contract) {
      throw new DomainError("NOT_FOUND", "Kontrak (PKWT/KONTRAK) tidak ditemukan", 404);
    }
    return contract;
  }

  static async createFromOfferingLetter(
    offeringLetterId: string,
    actorId: string
  ) {
    const ol = await prisma.offeringLetter.findUnique({
      where: { id: offeringLetterId },
      include: {
        contract: true,
        interview: { include: { candidate: true } },
      },
    });

    if (!ol) {
      throw new DomainError("NOT_FOUND", "Offering Letter (SO1) tidak ditemukan", 404);
    }

    if (ol.status !== "SIGNED") {
      throw new DomainError(
        "GATEKEEPER_BLOCKED",
        `Offering Letter ${ol.code} berstatus ${ol.status}. Kontrak (PKWT) hanya dapat dibuat setelah SO1 berstatus SIGNED.`,
        422
      );
    }

    if (ol.contract) {
      throw new DomainError(
        "DUPLICATE_CONTRACT",
        `Kontrak (${ol.contract.code}) sudah dibuat untuk ${ol.code}`,
        409
      );
    }

    const snapshot = ol.snapshotData as unknown as DocumentSnapshot;
    const startDate = new Date(snapshot.startDate);
    const endDate = new Date(snapshot.endDate);

    return prisma.$transaction(async (tx) => {
      const code = await CodeGeneratorService.nextCode(tx, "PKWT");
      const contract = await tx.contract.create({
        data: {
          code,
          offeringLetterId: ol.id,
          status: "DRAFT",
          isLocked: false,
          snapshotData: snapshot as unknown as Prisma.InputJsonValue,
          startDate,
          endDate,
          createdBy: actorId,
        },
      });

      await AuditService.recordEvent(tx, {
        eventType: "CONTRACT_ISSUED",
        entityType: "CONTRACT",
        entityId: contract.id,
        actorId,
        payload: {
          code: contract.code,
          offeringLetterCode: ol.code,
          interviewCode: ol.interview.code,
        },
      });

      return contract;
    });
  }

  static async updateDraft(id: string, input: DocumentDraftUpdateInput) {
    const contract = await prisma.contract.findUnique({ where: { id } });
    if (!contract) {
      throw new DomainError("NOT_FOUND", "Kontrak tidak ditemukan", 404);
    }

    ContractService.assertNotLocked(contract);

    if (contract.status !== "DRAFT" && contract.status !== "REVISION_NEEDED") {
      throw new DomainError(
        "INVALID_STATUS",
        `Kontrak ${contract.code} berstatus ${contract.status} dan tidak dapat diubah`,
        409
      );
    }

    const prev = contract.snapshotData as unknown as DocumentSnapshot;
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

    return prisma.contract.update({
      where: { id },
      data: {
        snapshotData: nextSnapshot as unknown as Prisma.InputJsonValue,
        startDate: new Date(nextSnapshot.startDate),
        endDate: new Date(nextSnapshot.endDate),
      },
    });
  }

  static async submitForApproval(id: string) {
    const contract = await prisma.contract.findUnique({ where: { id } });
    if (!contract) {
      throw new DomainError("NOT_FOUND", "Kontrak tidak ditemukan", 404);
    }

    ContractService.assertNotLocked(contract);

    if (contract.status !== "DRAFT" && contract.status !== "REVISION_NEEDED") {
      throw new DomainError(
        "INVALID_STATUS",
        "Hanya kontrak DRAFT atau REVISION_NEEDED yang dapat diajukan",
        409
      );
    }

    return prisma.contract.update({
      where: { id },
      data: { status: "PENDING_APPROVAL" },
    });
  }

  static async review(
    id: string,
    input: ApprovalActionInput,
    actorId: string
  ) {
    const contract = await prisma.contract.findUnique({
      where: { id },
      include: {
        intern: {
          include: {
            user: { select: { email: true, fullName: true } },
            mentor: { select: { id: true, email: true, fullName: true } },
          },
        },
        offeringLetter: {
          include: {
            interview: {
              include: {
                candidate: {
                  include: {
                    track: { select: { code: true } },
                    mentor: { select: { id: true, email: true, fullName: true } },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!contract) {
      throw new DomainError("NOT_FOUND", "Kontrak tidak ditemukan", 404);
    }

    ContractService.assertNotLocked(contract);

    if (contract.status !== "PENDING_APPROVAL") {
      throw new DomainError(
        "INVALID_STATUS",
        `Kontrak ${contract.code} harus berstatus PENDING_APPROVAL untuk direview`,
        409
      );
    }

    if (input.action === "REJECT") {
      return prisma.$transaction(async (tx) => {
        const updated = await tx.contract.update({
          where: { id },
          data: {
            status: "REVISION_NEEDED",
            approvalNotes: input.notes!.trim(),
          },
        });

        await AuditService.recordEvent(tx, {
          eventType: "DOCUMENT_REJECTED",
          entityType: "CONTRACT",
          entityId: contract.id,
          actorId,
          payload: { code: contract.code, notes: input.notes!.trim() },
        });

        return updated;
      });
    }

    const approvedAt = new Date();
    const stored = await PdfGeneratorService.generateAndStore({
      kind: "CONTRACT",
      code: contract.code,
      upstreamCode: contract.offeringLetter.code,
      snapshot: contract.snapshotData as unknown as DocumentSnapshot,
      approvedAt,
    });

    return prisma.$transaction(async (tx) => {
      const updated = await tx.contract.update({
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
        eventType: "CONTRACT_APPROVED",
        entityType: "CONTRACT",
        entityId: contract.id,
        actorId,
        payload: { code: contract.code, approvedAt: approvedAt.toISOString() },
      });

      await AuditService.recordEvent(tx, {
        eventType: "CONTRACT_LOCKED",
        entityType: "CONTRACT",
        entityId: contract.id,
        actorId,
        payload: {
          code: contract.code,
          fileUrl: stored.fileUrl,
          storageProvider: stored.provider,
        },
      });

      const candidate = contract.offeringLetter.interview.candidate;
      const mentor = contract.intern?.mentor ?? candidate.mentor;
      await tx.outboxEvent.create({
        data: {
          eventType: "preston.contract.locked",
          targetApp: "DERBY",
          targetUrl: `${getDerbyBaseUrl()}/api/v1/bridge/handovers/provision`,
          entityType: "CONTRACT",
          entityId: contract.id,
          payload: {
            eventType: "preston.contract.locked",
            contractId: contract.id,
            contractCode: contract.code,
            startDate: contract.startDate.toISOString().slice(0, 10),
            endDate: contract.endDate.toISOString().slice(0, 10),
            intern: {
              internId: contract.intern?.id ?? null,
              candidateId: candidate.id,
              fullName: contract.intern?.user.fullName ?? candidate.fullName,
              corporateEmail: contract.intern?.user.email ?? candidate.email,
              division: candidate.division,
              trackCode: candidate.track.code,
              mentorId: mentor.id,
              mentorName: mentor.fullName,
              mentorEmail: mentor.email,
            },
          },
        },
      });

      return updated;
    });
  }
}
