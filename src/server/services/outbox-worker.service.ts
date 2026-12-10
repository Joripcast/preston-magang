import { getNotificationService } from "@/server/adapters/notification/notification.service";
import { prisma } from "@/server/db/prisma";
import { AnalyticsService } from "@/server/services/analytics.service";
import {
  buildBridgeHeaders,
  getDerbyBaseUrl,
  getRahmaBaseUrl,
} from "@/lib/bridge";

export class OutboxWorkerService {
  /**
   * Enqueue preston.contract.expiring_30d events for active contracts ending within 30 days
   * that have not yet been queued in outbox_events.
   */
  static async enqueueExpiringContracts30d(expiringDays = 30) {
    const now = new Date();
    const cutoff = new Date(now.getTime() + expiringDays * 24 * 60 * 60 * 1000);

    const expiringContracts = await prisma.contract.findMany({
      where: {
        status: "SIGNED",
        endDate: { gte: now, lte: cutoff },
      },
      include: {
        intern: {
          include: {
            user: { select: { id: true, email: true, fullName: true } },
            mentor: { select: { id: true, email: true, fullName: true } },
            tasks: {
              select: {
                id: true,
                code: true,
                title: true,
                status: true,
                priority: true,
                category: true,
                dueDate: true,
              },
            },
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

    let queued = 0;
    const targetUrl = `${getDerbyBaseUrl()}/api/v1/bridge/handovers/provision`;

    for (const contract of expiringContracts) {
      const alreadyQueued = await prisma.outboxEvent.findFirst({
        where: {
          eventType: "preston.contract.expiring_30d",
          entityType: "CONTRACT",
          entityId: contract.id,
        },
        select: { id: true },
      });
      if (alreadyQueued) continue;

      const candidate = contract.offeringLetter.interview.candidate;
      const intern = contract.intern;
      const mentor = intern?.mentor ?? candidate.mentor;

      await prisma.outboxEvent.create({
        data: {
          eventType: "preston.contract.expiring_30d",
          targetApp: "DERBY",
          targetUrl,
          entityType: "CONTRACT",
          entityId: contract.id,
          payload: {
            eventType: "preston.contract.expiring_30d",
            contractId: contract.id,
            contractCode: contract.code,
            endDate: contract.endDate.toISOString().slice(0, 10),
            daysRemaining: Math.ceil(
              (contract.endDate.getTime() - now.getTime()) /
                (1000 * 60 * 60 * 24)
            ),
            intern: {
              internId: intern?.id ?? null,
              candidateId: candidate.id,
              fullName: intern?.user.fullName ?? candidate.fullName,
              corporateEmail: intern?.user.email ?? candidate.email,
              division: candidate.division,
              trackCode: candidate.track.code,
              mentorId: mentor.id,
              mentorName: mentor.fullName,
              mentorEmail: mentor.email,
            },
            kanbanTasks: (intern?.tasks ?? []).map((t) => ({
              id: t.id,
              code: t.code,
              title: t.title,
              status: t.status,
              priority: t.priority,
              category: t.category,
              dueDate: t.dueDate ? t.dueDate.toISOString() : null,
            })),
          },
        },
      });
      queued += 1;
    }

    return { scanned: expiringContracts.length, queued };
  }

  /**
   * Enqueue preston.kpi.monthly_snapshot to RAHMA for division HCGA.
   */
  static async enqueueMonthlyKpiSnapshot(period?: string) {
    const now = new Date();
    const targetPeriod =
      period ??
      `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

    const summary = await AnalyticsService.getSummary(30);
    const targetUrl = `${getRahmaBaseUrl()}/api/v1/bridge/kpi-sync`;

    const event = await prisma.outboxEvent.create({
      data: {
        eventType: "preston.kpi.monthly_snapshot",
        targetApp: "RAHMA",
        targetUrl,
        entityType: "KPI_SNAPSHOT",
        entityId: `HCGA:${targetPeriod}`,
        payload: {
          eventType: "preston.kpi.monthly_snapshot",
          division: "HCGA",
          period: targetPeriod,
          generatedAt: now.toISOString(),
          metrics: {
            interviewToHiringRatioPercent:
              summary.interviewToHiringRatioPercent,
            avgTurnaroundSlaDays: summary.avgTurnaroundSlaDays,
            totalCandidates: summary.totalCandidates,
            acceptedInterviews: summary.acceptedInterviews,
            olSignedCount: summary.olSignedCount,
            activeContractsCount: summary.activeContractsCount,
            expiringSoonCount: summary.expiringSoonCount,
          },
        },
      },
    });

    return { eventId: event.id, period: targetPeriod, division: "HCGA" };
  }

  static async dispatchBridgeOutbox(limit = 25) {
    const pendingBridge = await prisma.outboxEvent.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: limit,
    });

    let sent = 0;
    let failed = 0;

    for (const ev of pendingBridge) {
      const rawBody = JSON.stringify(ev.payload);
      const headers = buildBridgeHeaders(rawBody, {
        eventId: ev.id,
        source: "PRESTON",
      });

      try {
        const res = await fetch(ev.targetUrl, {
          method: "POST",
          headers,
          body: rawBody,
          signal: AbortSignal.timeout(8000),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        await prisma.outboxEvent.update({
          where: { id: ev.id },
          data: {
            status: "PROCESSED",
            attempts: { increment: 1 },
            lastError: null,
            processedAt: new Date(),
          },
        });
        sent += 1;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown bridge error";
        await prisma.outboxEvent.update({
          where: { id: ev.id },
          data: {
            status: "FAILED",
            attempts: { increment: 1 },
            lastError: msg,
            processedAt: new Date(),
          },
        });
        failed += 1;
      }
    }

    return { scanned: pendingBridge.length, sent, failed };
  }

  static async processPendingEvents(limit = 25) {
    const pending = await prisma.auditEvent.findMany({
      where: { processStatus: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: limit,
      include: {
        actor: { select: { email: true, fullName: true } },
      },
    });

    const notifier = getNotificationService();
    let processed = 0;
    let failed = 0;

    for (const ev of pending) {
      try {
        await notifier.notify({
          recipientEmail: ev.actor.email,
          eventType: ev.eventType,
          subject: `[PRESTON] ${ev.eventType} (${ev.entityType})`,
          metadata: {
            eventId: ev.id,
            entityType: ev.entityType,
            entityId: ev.entityId,
            payload: ev.payload,
          },
        });

        await prisma.auditEvent.update({
          where: { id: ev.id },
          data: { processStatus: "PROCESSED", processedAt: new Date() },
        });
        processed += 1;
      } catch {
        await prisma.auditEvent.update({
          where: { id: ev.id },
          data: { processStatus: "FAILED", processedAt: new Date() },
        });
        failed += 1;
      }
    }

    const expiringEnqueued = await OutboxWorkerService.enqueueExpiringContracts30d();
    const bridgeResult = await OutboxWorkerService.dispatchBridgeOutbox(limit);

    return {
      scanned: pending.length,
      processed,
      failed,
      bridge: {
        expiringQueued: expiringEnqueued.queued,
        ...bridgeResult,
      },
    };
  }
}
