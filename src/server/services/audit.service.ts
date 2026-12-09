import type { AuditEventType, Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

export interface RecordAuditEventInput {
  eventType: AuditEventType;
  entityType: string;
  entityId: string;
  actorId: string;
  payload: Prisma.InputJsonValue;
}

export class AuditService {
  static async recordEvent(
    tx: Prisma.TransactionClient,
    input: RecordAuditEventInput
  ) {
    return tx.auditEvent.create({
      data: {
        eventType: input.eventType,
        entityType: input.entityType,
        entityId: input.entityId,
        actorId: input.actorId,
        payload: input.payload,
        processStatus: "PENDING",
      },
    });
  }

  static async listRecent(limit = 100) {
    return prisma.auditEvent.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        actor: {
          select: { id: true, fullName: true, email: true, role: true },
        },
      },
    });
  }
}
