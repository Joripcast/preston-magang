import { prisma } from "@/server/db/prisma";

export class AnalyticsService {
  static async getSummary(expiringDays = 30) {
    const now = new Date();
    const warningCutoff = new Date(
      now.getTime() + expiringDays * 24 * 60 * 60 * 1000
    );

    const [
      totalCandidates,
      acceptedInterviews,
      rejectedInterviews,
      olIssuedCount,
      olSignedCount,
      contracts,
    ] = await Promise.all([
      prisma.candidate.count(),
      prisma.interview.count({ where: { decision: "DITERIMA" } }),
      prisma.interview.count({ where: { decision: "DITOLAK" } }),
      prisma.offeringLetter.count(),
      prisma.offeringLetter.count({ where: { status: "SIGNED" } }),
      prisma.contract.findMany({
        include: {
          offeringLetter: {
            include: {
              interview: {
                include: {
                  candidate: {
                    select: {
                      id: true,
                      fullName: true,
                      division: true,
                      createdAt: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    const decidedTotal = acceptedInterviews + rejectedInterviews;
    const interviewToHiringRatio =
      decidedTotal > 0
        ? Math.round((olSignedCount / decidedTotal) * 1000) / 10
        : 0;

    // Average turnaround SLA (days from candidate creation to contract approval/lock)
    const approvedContracts = contracts.filter((c) => c.approvedAt !== null);
    const avgTurnaroundDays =
      approvedContracts.length > 0
        ? Math.round(
            (approvedContracts.reduce((sum, c) => {
              const start =
                c.offeringLetter.interview.candidate.createdAt.getTime();
              const end = c.approvedAt!.getTime();
              return sum + Math.max(0, end - start) / (1000 * 60 * 60 * 24);
            }, 0) /
              approvedContracts.length) *
              10
          ) / 10
        : 0;

    const activeContracts = contracts.filter(
      (c) => c.status === "SIGNED" && c.endDate >= now
    );

    const expiringSoonContracts = activeContracts
      .filter((c) => c.endDate <= warningCutoff)
      .map((c) => ({
        id: c.id,
        candidateId: c.offeringLetter.interview.candidate.id,
        code: c.code,
        candidateName: c.offeringLetter.interview.candidate.fullName,
        division: c.offeringLetter.interview.candidate.division,
        endDate: c.endDate.toISOString().slice(0, 10),
        daysRemaining: Math.ceil(
          (c.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        ),
      }))
      .sort((a, b) => a.daysRemaining - b.daysRemaining);

    return {
      totalCandidates,
      acceptedInterviews,
      rejectedInterviews,
      olIssuedCount,
      olSignedCount,
      interviewToHiringRatioPercent: interviewToHiringRatio,
      avgTurnaroundSlaDays: avgTurnaroundDays,
      activeContractsCount: activeContracts.length,
      expiringSoonCount: expiringSoonContracts.length,
      expiringSoonContracts,
    };
  }
}
