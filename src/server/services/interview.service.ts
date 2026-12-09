import crypto from "node:crypto";
import { DomainError } from "@/lib/api-response";
import type { InterviewDecisionInput } from "@/lib/validators/recruitment";
import { hashPassword } from "@/server/auth/jwt";
import { prisma } from "@/server/db/prisma";
import { AuditService } from "./audit.service";

export class InterviewService {
  static async decide(
    interviewId: string,
    input: InterviewDecisionInput,
    actorId: string
  ) {
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: { candidate: true },
    });

    if (!interview) {
      throw new DomainError("NOT_FOUND", "Data interview (C1) tidak ditemukan", 404);
    }

    if (interview.decision !== "PENDING") {
      throw new DomainError(
        "DECISION_ALREADY_FINALIZED",
        `Keputusan interview ${interview.code} sudah final (${interview.decision})`,
        409
      );
    }

    let tempPassword: string | null = null;
    let passwordHash: string | null = null;
    if (input.decision === "DITERIMA") {
      tempPassword = `GSI-${crypto.randomBytes(4).toString("hex")}`;
      passwordHash = await hashPassword(tempPassword);
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.interview.update({
        where: { id: interviewId },
        data: {
          decision: input.decision,
          score: input.score ?? null,
          notes: input.notes ?? null,
          decidedBy: actorId,
          decidedAt: new Date(),
        },
      });

      let provisionedUser: { id: string; email: string } | null = null;
      if (input.decision === "DITERIMA" && passwordHash) {
        const existingUser = await tx.user.findUnique({
          where: { email: interview.candidate.email.toLowerCase() },
        });

        const internUser =
          existingUser ??
          (await tx.user.create({
            data: {
              email: interview.candidate.email.toLowerCase(),
              fullName: interview.candidate.fullName,
              passwordHash,
              role: "INTERN",
              isActive: true,
            },
          }));

        await tx.intern.upsert({
          where: { candidateId: interview.candidateId },
          update: {},
          create: {
            userId: internUser.id,
            candidateId: interview.candidateId,
            mentorId: interview.candidate.mentorId,
            status: "ONBOARDING",
          },
        });

        provisionedUser = { id: internUser.id, email: internUser.email };
      }

      await AuditService.recordEvent(tx, {
        eventType: "INTERVIEW_DECIDED",
        entityType: "INTERVIEW",
        entityId: updated.id,
        actorId,
        payload: {
          code: updated.code,
          candidateId: interview.candidateId,
          decision: input.decision,
          score: input.score ?? null,
        },
      });

      return {
        interview: updated,
        provisionedInternAccount: provisionedUser
          ? {
              email: provisionedUser.email,
              temporaryPassword: tempPassword,
            }
          : null,
      };
    });

    return result;
  }
}
