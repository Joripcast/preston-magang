import { DomainError } from "@/lib/api-response";
import type { CandidateInput } from "@/lib/validators/recruitment";
import { prisma } from "@/server/db/prisma";
import { CodeGeneratorService } from "./code-generator.service";
import { ComplianceRouterService } from "./compliance-router.service";

export class CandidateService {
  static async list() {
    return prisma.candidate.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        mentor: { select: { id: true, fullName: true, email: true } },
        track: { select: { id: true, code: true, name: true } },
        interview: {
          include: {
            offeringLetter: {
              select: {
                id: true,
                code: true,
                status: true,
                isLocked: true,
                contract: {
                  select: { id: true, code: true, status: true, isLocked: true },
                },
              },
            },
          },
        },
      },
    });
  }

  static async createWithInterview(input: CandidateInput, actorId: string) {
    const startDate = new Date(input.startDate);
    const endDate = new Date(input.endDate);

    await ComplianceRouterService.validateTrackForCandidate(
      input.trackId,
      startDate,
      endDate
    );

    const mentor = await prisma.user.findUnique({
      where: { id: input.mentorId },
    });
    if (!mentor || mentor.role !== "MENTOR" || !mentor.isActive) {
      throw new DomainError(
        "INVALID_MENTOR",
        "PIC/Mentor yang dipilih tidak valid atau tidak aktif",
        400
      );
    }

    const existing = await prisma.candidate.findUnique({
      where: { email: input.email.toLowerCase() },
    });
    if (existing) {
      throw new DomainError(
        "DUPLICATE_EMAIL",
        "Kandidat dengan email tersebut sudah terdaftar",
        409
      );
    }

    return prisma.$transaction(async (tx) => {
      const candidate = await tx.candidate.create({
        data: {
          fullName: input.fullName.trim(),
          email: input.email.toLowerCase(),
          identityNumber: input.identityNumber.trim(),
          identityType: input.identityType,
          phone: input.phone.trim(),
          division: input.division.trim(),
          mentorId: input.mentorId,
          trackId: input.trackId,
          startDate,
          endDate,
          compensationAmount: input.compensationAmount,
          workingHours: input.workingHours.trim(),
          createdBy: actorId,
        },
      });

      const code = await CodeGeneratorService.nextCode(tx, "C1");
      const interview = await tx.interview.create({
        data: {
          code,
          candidateId: candidate.id,
          decision: "PENDING",
        },
      });

      return { candidate, interview };
    });
  }
}
