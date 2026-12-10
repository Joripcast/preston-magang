import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { verifyBridgeSignature } from "@/lib/bridge";
import { AuditService } from "@/server/services/audit.service";

const clearancePayloadSchema = z.object({
  eventType: z.literal("derby.handover.verified"),
  internId: z.string().uuid().optional(),
  corporateEmail: z.string().email().optional(),
  internEmail: z.string().email().optional(),
  taskId: z.string().uuid().optional(),
  taskCode: z.string().trim().max(30).optional(),
  handoverCode: z.string().trim().max(60).optional(),
  handoverStatus: z
    .enum(["VERIFIED", "VERIFIED_LOCKED", "LOCKED"])
    .optional(),
  checksumSha256: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{64}$/, "checksumSha256 harus 64 karakter hex SHA-256")
    .optional(),
  verifiedByEmail: z.string().email().optional(),
  notes: z.string().trim().max(1000).optional(),
});

export async function POST(req: Request) {
  const rawBody = await req.text();
  const sigCheck = verifyBridgeSignature({
    rawBody,
    headers: req.headers,
  });

  if (!sigCheck.ok) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: sigCheck.reason } },
      { status: 401 }
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "BAD_REQUEST", message: "JSON tidak valid" } },
      { status: 400 }
    );
  }

  const parsed = clearancePayloadSchema.safeParse(parsedBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Payload derby.handover.verified tidak valid",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const emailLookup = (data.corporateEmail ?? data.internEmail)?.toLowerCase();
  if (!data.internId && !emailLookup) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "internId atau corporateEmail wajib disertakan",
        },
      },
      { status: 400 }
    );
  }

  const existingProcessed = await prisma.processedBridgeEvent.findUnique({
    where: { eventId: sigCheck.eventId },
  });
  if (existingProcessed) {
    return NextResponse.json({
      success: true,
      data: {
        idempotent: true,
        eventId: sigCheck.eventId,
        processedAt: existingProcessed.processedAt,
      },
    });
  }

  const intern = await prisma.intern.findFirst({
    where: data.internId
      ? { id: data.internId }
      : { user: { email: emailLookup } },
    include: {
      user: { select: { id: true, email: true, fullName: true } },
    },
  });

  if (!intern) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Peserta magang tidak ditemukan di PRESTON",
        },
      },
      { status: 404 }
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.processedBridgeEvent.create({
      data: {
        eventId: sigCheck.eventId,
        source: sigCheck.source,
        eventType: data.eventType,
      },
    });

    const clearedAt = new Date();
    const handoverStatus = data.handoverStatus ?? "VERIFIED_LOCKED";
    const checksumSha256 = data.checksumSha256?.toLowerCase() ?? null;
    await tx.intern.update({
      where: { id: intern.id },
      data: {
        exitClearanceStatus: "CLEARED",
        exitHandoverStatus: handoverStatus,
        ...(checksumSha256 ? { exitClearanceChecksum: checksumSha256 } : {}),
        exitClearedAt: clearedAt,
      },
    });

    const candidateTasks = await tx.task.findMany({
      where: {
        internId: intern.id,
        status: { notIn: ["DONE", "REJECTED"] },
        ...(data.taskId
          ? { id: data.taskId }
          : data.taskCode
            ? { code: data.taskCode }
            : {
                OR: [
                  { title: { contains: "serah terima", mode: "insensitive" } },
                  { title: { contains: "handover", mode: "insensitive" } },
                  { title: { contains: "clearance", mode: "insensitive" } },
                  { category: { contains: "handover", mode: "insensitive" } },
                  { category: { contains: "clearance", mode: "insensitive" } },
                ],
              }),
      },
      select: { id: true, code: true, status: true },
    });

    const closedTaskIds: string[] = [];
    for (const t of candidateTasks) {
      await tx.task.update({
        where: { id: t.id },
        data: {
          status: "DONE",
          progressNotes: data.notes
            ? `Exit clearance DERBY (${data.handoverCode ?? sigCheck.eventId}): ${data.notes}`
            : `Exit clearance terverifikasi dari DERBY (${data.handoverCode ?? sigCheck.eventId})`,
        },
      });
      closedTaskIds.push(t.id);
    }

    await AuditService.recordEvent(tx, {
      eventType: "EXIT_CLEARANCE_VERIFIED",
      entityType: "INTERN",
      entityId: intern.id,
      actorId: intern.mentorId,
      payload: {
        bridgeEventId: sigCheck.eventId,
        source: sigCheck.source,
        handoverCode: data.handoverCode ?? null,
        handoverStatus,
        checksumSha256,
        verifiedByEmail: data.verifiedByEmail ?? null,
        closedTaskIds,
        clearedAt: clearedAt.toISOString(),
      },
    });

    return {
      internId: intern.id,
      exitClearanceStatus: "CLEARED",
      exitHandoverStatus: handoverStatus,
      checksumSha256,
      closedTaskIds,
      clearedAt: clearedAt.toISOString(),
    };
  });

  return NextResponse.json({
    success: true,
    data: {
      idempotent: false,
      eventId: sigCheck.eventId,
      ...result,
    },
  });
}
