import { getNotificationService } from "@/server/adapters/notification/notification.service";
import { prisma } from "@/server/db/prisma";

export class OutboxWorkerService {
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

    return {
      scanned: pending.length,
      processed,
      failed,
    };
  }
}
