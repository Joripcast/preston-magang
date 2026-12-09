import type { Role } from "@prisma/client";
import { DomainError } from "@/lib/api-response";
import { prisma } from "@/server/db/prisma";

export class InternService {
  static async listForUser(userId: string, role: Role) {
    if (role === "INTERN") {
      return prisma.intern.findMany({
        where: { userId },
        include: {
          candidate: {
            include: {
              track: { select: { code: true, name: true } },
              interview: {
                include: {
                  offeringLetter: {
                    include: { contract: true },
                  },
                },
              },
            },
          },
          mentor: { select: { id: true, fullName: true, email: true } },
          contract: true,
        },
      });
    }

    if (role === "MENTOR") {
      return prisma.intern.findMany({
        where: { mentorId: userId },
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          candidate: {
            include: { track: { select: { code: true, name: true } } },
          },
          contract: true,
        },
      });
    }

    return prisma.intern.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        mentor: { select: { id: true, fullName: true, email: true } },
        candidate: {
          include: { track: { select: { code: true, name: true } } },
        },
        contract: true,
      },
    });
  }

  static async updateFinalArchiveUrl(
    internId: string,
    finalArchiveUrl: string | null,
    actorId: string,
    actorRole: Role
  ) {
    const intern = await prisma.intern.findUnique({ where: { id: internId } });
    if (!intern) {
      throw new DomainError("NOT_FOUND", "Data pemagang tidak ditemukan", 404);
    }

    if (actorRole === "MENTOR" && intern.mentorId !== actorId) {
      throw new DomainError(
        "FORBIDDEN",
        "Mentor hanya dapat memperbarui pemagang yang ditugaskan padanya",
        403
      );
    }

    return prisma.intern.update({
      where: { id: internId },
      data: { finalArchiveUrl },
    });
  }
}
