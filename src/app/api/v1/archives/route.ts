import { z } from "zod";
import { created, fail, handleApiError, ok } from "@/lib/api-response";
import { listDerbyKnowledgeTransfers } from "@/lib/derby-bridge-client";
import { requireAuth } from "@/server/auth/guard";
import { prisma } from "@/server/db/prisma";

const createArchiveSchema = z.object({
  title: z.string().trim().min(3, "Judul arsip minimal 3 karakter").max(120),
  filePath: z.string().trim().url("URL arsip harus valid (https://...)"),
  tags: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
});

export async function GET(req: Request) {
  try {
    await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "BOD",
      "MENTOR",
      "EMPLOYEE",
      "ADMIN",
    ]);

    const url = new URL(req.url);
    const q = url.searchParams.get("q")?.trim() || undefined;
    const docType = url.searchParams.get("docType")?.trim() || undefined;

    const [internArchives, customArchives, derbyKnowledge] = await Promise.all([
      prisma.intern.findMany({
        where: { finalArchiveUrl: { not: null } },
        orderBy: { updatedAt: "desc" },
        include: {
          user: { select: { fullName: true } },
          mentor: { select: { fullName: true } },
          candidate: { select: { division: true, startDate: true, endDate: true } },
        },
      }),
      prisma.archive.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          creator: { select: { fullName: true, role: true } },
        },
      }),
      listDerbyKnowledgeTransfers({ q, docType }),
    ]);

    return ok({
      internArchives,
      customArchives,
      derbyKnowledge,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth(req, ["HRD", "HR_MANAGER", "MENTOR", "ADMIN"]);
    const body = await req.json().catch(() => null);
    const parsed = createArchiveSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Data arsip tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const archive = await prisma.archive.create({
      data: {
        entityType: parsed.data.title,
        entityId: user.sub,
        filePath: parsed.data.filePath,
        tags: parsed.data.tags,
        createdBy: user.sub,
      },
      include: {
        creator: { select: { fullName: true, role: true } },
      },
    });

    return created(archive);
  } catch (err) {
    return handleApiError(err);
  }
}
