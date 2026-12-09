import { DomainError, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { prisma } from "@/server/db/prisma";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "ADMIN",
      "MENTOR",
      "INTERN",
    ]);
    const { id } = await context.params;

    const candidate = await prisma.candidate.findUnique({
      where: { id },
      include: {
        mentor: { select: { id: true, fullName: true, email: true } },
        track: {
          select: { id: true, code: true, name: true, complianceRules: true },
        },
        internProfile: {
          select: {
            id: true,
            status: true,
            externalEmployeeId: true,
            odooUid: true,
            finalArchiveUrl: true,
          },
        },
        interview: {
          include: {
            decider: { select: { fullName: true } },
            offeringLetter: {
              include: {
                approver: { select: { fullName: true } },
                signatures: { orderBy: { createdAt: "desc" }, take: 1 },
                contract: {
                  include: {
                    approver: { select: { fullName: true } },
                    signatures: { orderBy: { createdAt: "desc" }, take: 1 },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!candidate) {
      throw new DomainError("NOT_FOUND", "Data kandidat tidak ditemukan", 404);
    }

    if (user.role === "MENTOR" && candidate.mentorId !== user.sub) {
      throw new DomainError(
        "FORBIDDEN",
        "Mentor hanya dapat melihat detail pemagang yang ditugaskan padanya",
        403
      );
    }

    if (
      user.role === "INTERN" &&
      candidate.email.toLowerCase() !== user.email.toLowerCase()
    ) {
      throw new DomainError(
        "FORBIDDEN",
        "Anda hanya dapat melihat profil Anda sendiri",
        403
      );
    }

    return ok(candidate);
  } catch (err) {
    return handleApiError(err);
  }
}
