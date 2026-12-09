import { describe, expect, it } from "vitest";
import { DomainError } from "@/lib/api-response";
import {
  approvalActionSchema,
  candidateInputSchema,
} from "@/lib/validators/recruitment";
import { OfferingLetterService } from "@/server/services/offering-letter.service";
import { ContractService } from "@/server/services/contract.service";

describe("Document Immutability Lock & Validation Rules", () => {
  it("throws 409 DOCUMENT_LOCKED when mutating LOCKED or SIGNED Offering Letter or Contract", () => {
    expect(() =>
      OfferingLetterService.assertNotLocked({
        code: "SO1-2026-0001",
        status: "LOCKED",
        isLocked: true,
      })
    ).toThrowError(DomainError);

    try {
      OfferingLetterService.assertNotLocked({
        code: "SO1-2026-0001",
        status: "LOCKED",
        isLocked: true,
      });
    } catch (e) {
      expect((e as DomainError).statusCode).toBe(409);
      expect((e as DomainError).code).toBe("DOCUMENT_LOCKED");
    }

    expect(() =>
      ContractService.assertNotLocked({
        code: "PKWT-2026-0001",
        status: "SIGNED",
        isLocked: true,
      })
    ).toThrowError(DomainError);
  });

  it("allows editing DRAFT or REVISION_NEEDED documents", () => {
    expect(() =>
      OfferingLetterService.assertNotLocked({
        code: "SO1-2026-0002",
        status: "DRAFT",
        isLocked: false,
      })
    ).not.toThrow();

    expect(() =>
      ContractService.assertNotLocked({
        code: "PKWT-2026-0002",
        status: "REVISION_NEEDED",
        isLocked: false,
      })
    ).not.toThrow();
  });

  it("requires non-empty notes when rejecting a document", () => {
    const emptyReject = approvalActionSchema.safeParse({
      action: "REJECT",
      notes: "   ",
    });
    expect(emptyReject.success).toBe(false);

    const validReject = approvalActionSchema.safeParse({
      action: "REJECT",
      notes: "Nominal uang saku belum sesuai grade",
    });
    expect(validReject.success).toBe(true);
  });

  it("validates end_date > start_date on single data entry", () => {
    const invalidDates = candidateInputSchema.safeParse({
      fullName: "Raka Pratama",
      email: "raka@example.com",
      identityNumber: "3174012345670001",
      identityType: "NIK",
      phone: "081234567890",
      division: "Digital Solution",
      mentorId: "11111111-1111-4111-8111-111111111111",
      trackId: "22222222-2222-4222-8222-222222222222",
      startDate: "2026-12-01",
      endDate: "2026-11-01",
      compensationAmount: 2500000,
      workingHours: "08:00 - 17:00 WIB",
    });
    expect(invalidDates.success).toBe(false);
  });
});
