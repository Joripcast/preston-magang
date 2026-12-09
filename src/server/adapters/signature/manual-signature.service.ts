import { DomainError } from "@/lib/api-response";
import { getStorageAdapter } from "@/server/adapters/storage";
import { prisma } from "@/server/db/prisma";
import { AuditService } from "@/server/services/audit.service";
import type {
  SignatureResult,
  SignatureService,
  UploadSignedPdfInput,
} from "./signature.service";

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateSignedPdfBuffer(mimeType: string, buffer: Buffer) {
  if (buffer.byteLength === 0) {
    throw new DomainError("INVALID_PDF", "File PDF kosong", 400);
  }
  if (buffer.byteLength > MAX_PDF_BYTES) {
    throw new DomainError(
      "FILE_TOO_LARGE",
      "Ukuran file PDF maksimal 10 MB",
      400
    );
  }
  if (mimeType && mimeType !== "application/pdf") {
    throw new DomainError(
      "INVALID_MIME_TYPE",
      "Format file harus berupa PDF (application/pdf)",
      400
    );
  }
  const header = buffer.subarray(0, 5).toString("ascii");
  if (header !== "%PDF-") {
    throw new DomainError(
      "INVALID_PDF_HEADER",
      "File tidak valid: header PDF (%PDF-) tidak ditemukan",
      400
    );
  }
}

export class ManualSignatureService implements SignatureService {
  async submitManualSignature(
    input: UploadSignedPdfInput
  ): Promise<SignatureResult> {
    validateSignedPdfBuffer(input.mimeType, input.buffer);

    const storage = getStorageAdapter();
    const now = new Date();
    const resultingStatus =
      input.actorRole === "HRD" ? "SIGNED" : "PENDING_SIGNATURE_VERIFICATION";

    if (input.documentType === "OFFERING_LETTER") {
      const ol = await prisma.offeringLetter.findUnique({
        where: { id: input.documentId },
        include: { interview: { include: { candidate: true } } },
      });
      if (!ol) {
        throw new DomainError("NOT_FOUND", "Offering Letter tidak ditemukan", 404);
      }
      if (ol.status !== "LOCKED") {
        throw new DomainError(
          "INVALID_STATUS",
          `Unggah tanda tangan hanya diizinkan untuk dokumen berstatus LOCKED (saat ini: ${ol.status})`,
          409
        );
      }

      const stored = await storage.savePdf({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        documentCode: `${ol.code}-signed`,
        buffer: input.buffer,
      });

      return prisma.$transaction(async (tx) => {
        const sig = await tx.documentSignature.create({
          data: {
            documentType: "OFFERING_LETTER",
            offeringLetterId: ol.id,
            provider: "MANUAL",
            externalRefId: null,
            signedFileUrl: stored.fileUrl,
            storageProvider: stored.provider,
            uploadedBy: input.actorId,
            verifiedBy: input.actorRole === "HRD" ? input.actorId : null,
            signedAt: now,
          },
        });

        await tx.offeringLetter.update({
          where: { id: ol.id },
          data: { status: resultingStatus },
        });

        await AuditService.recordEvent(tx, {
          eventType:
            resultingStatus === "SIGNED" ? "OL_SIGNED" : "SIGNATURE_UPLOADED",
          entityType: "OFFERING_LETTER",
          entityId: ol.id,
          actorId: input.actorId,
          payload: {
            code: ol.code,
            provider: "MANUAL",
            signedFileUrl: stored.fileUrl,
            resultingStatus,
          },
        });

        return {
          signatureId: sig.id,
          provider: "MANUAL",
          externalRefId: null,
          signedFileUrl: stored.fileUrl,
          resultingStatus,
          signedAt: now,
        };
      });
    }

    const contract = await prisma.contract.findUnique({
      where: { id: input.documentId },
      include: {
        offeringLetter: {
          include: { interview: { include: { candidate: true } } },
        },
      },
    });
    if (!contract) {
      throw new DomainError("NOT_FOUND", "Kontrak tidak ditemukan", 404);
    }
    if (contract.status !== "LOCKED") {
      throw new DomainError(
        "INVALID_STATUS",
        `Unggah tanda tangan hanya diizinkan untuk kontrak berstatus LOCKED (saat ini: ${contract.status})`,
        409
      );
    }

    const stored = await storage.savePdf({
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      documentCode: `${contract.code}-signed`,
      buffer: input.buffer,
    });

    return prisma.$transaction(async (tx) => {
      const sig = await tx.documentSignature.create({
        data: {
          documentType: "CONTRACT",
          contractId: contract.id,
          provider: "MANUAL",
          externalRefId: null,
          signedFileUrl: stored.fileUrl,
          storageProvider: stored.provider,
          uploadedBy: input.actorId,
          verifiedBy: input.actorRole === "HRD" ? input.actorId : null,
          signedAt: now,
        },
      });

      await tx.contract.update({
        where: { id: contract.id },
        data: { status: resultingStatus },
      });

      if (resultingStatus === "SIGNED") {
        await tx.intern.updateMany({
          where: { candidateId: contract.offeringLetter.interview.candidateId },
          data: { contractId: contract.id, status: "ACTIVE" },
        });
      }

      await AuditService.recordEvent(tx, {
        eventType:
          resultingStatus === "SIGNED"
            ? "CONTRACT_SIGNED"
            : "SIGNATURE_UPLOADED",
        entityType: "CONTRACT",
        entityId: contract.id,
        actorId: input.actorId,
        payload: {
          code: contract.code,
          provider: "MANUAL",
          signedFileUrl: stored.fileUrl,
          resultingStatus,
        },
      });

      return {
        signatureId: sig.id,
        provider: "MANUAL",
        externalRefId: null,
        signedFileUrl: stored.fileUrl,
        resultingStatus,
        signedAt: now,
      };
    });
  }

  async verifyPendingSignature(
    documentType: "OFFERING_LETTER" | "CONTRACT",
    documentId: string,
    verifierId: string
  ): Promise<void> {
    if (documentType === "OFFERING_LETTER") {
      const ol = await prisma.offeringLetter.findUnique({
        where: { id: documentId },
      });
      if (!ol) {
        throw new DomainError("NOT_FOUND", "Offering Letter tidak ditemukan", 404);
      }
      if (ol.status !== "PENDING_SIGNATURE_VERIFICATION") {
        throw new DomainError(
          "INVALID_STATUS",
          "Dokumen tidak sedang menunggu verifikasi tanda tangan",
          409
        );
      }

      await prisma.$transaction(async (tx) => {
        await tx.offeringLetter.update({
          where: { id: ol.id },
          data: { status: "SIGNED" },
        });

        await tx.documentSignature.updateMany({
          where: { offeringLetterId: ol.id, verifiedBy: null },
          data: { verifiedBy: verifierId },
        });

        await AuditService.recordEvent(tx, {
          eventType: "OL_SIGNED",
          entityType: "OFFERING_LETTER",
          entityId: ol.id,
          actorId: verifierId,
          payload: { code: ol.code, verifiedBy: verifierId },
        });
      });
      return;
    }

    const contract = await prisma.contract.findUnique({
      where: { id: documentId },
      include: {
        offeringLetter: {
          include: { interview: { include: { candidate: true } } },
        },
      },
    });
    if (!contract) {
      throw new DomainError("NOT_FOUND", "Kontrak tidak ditemukan", 404);
    }
    if (contract.status !== "PENDING_SIGNATURE_VERIFICATION") {
      throw new DomainError(
        "INVALID_STATUS",
        "Kontrak tidak sedang menunggu verifikasi tanda tangan",
        409
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.contract.update({
        where: { id: contract.id },
        data: { status: "SIGNED" },
      });

      await tx.documentSignature.updateMany({
        where: { contractId: contract.id, verifiedBy: null },
        data: { verifiedBy: verifierId },
      });

      await tx.intern.updateMany({
        where: { candidateId: contract.offeringLetter.interview.candidateId },
        data: { contractId: contract.id, status: "ACTIVE" },
      });

      await AuditService.recordEvent(tx, {
        eventType: "CONTRACT_SIGNED",
        entityType: "CONTRACT",
        entityId: contract.id,
        actorId: verifierId,
        payload: { code: contract.code, verifiedBy: verifierId },
      });
    });
  }
}

export function getSignatureService(): SignatureService {
  return new ManualSignatureService();
}
