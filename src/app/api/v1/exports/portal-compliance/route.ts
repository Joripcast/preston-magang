import { NextResponse } from "next/server";
import { fail, handleApiError, ok } from "@/lib/api-response";
import {
  buildLogbookCsv,
  buildParticipantsCsv,
  type PortalExportScope,
  type PortalInternRecord,
  type PortalTrackFilter,
} from "@/lib/portal-export";
import { requireAuth } from "@/server/auth/guard";
import { prisma } from "@/server/db/prisma";
import { renderPortalCompliancePdf } from "@/server/pdf/portal-compliance.pdf";

const VALID_TRACKS = new Set<PortalTrackFilter>(["ALL", "MBKM", "KEMNAKER", "GSI_REGULER"]);

export async function GET(req: Request) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "MENTOR",
      "BOD",
      "ADMIN",
    ]);

    const url = new URL(req.url);
    const rawTrack = (url.searchParams.get("track") || "ALL").toUpperCase() as PortalTrackFilter;
    const format = (url.searchParams.get("format") || "json").toLowerCase();
    const scope = (url.searchParams.get("scope") || "participants").toLowerCase() as PortalExportScope;
    const internId = url.searchParams.get("internId")?.trim() || undefined;
    const fromParam = url.searchParams.get("from")?.trim() || undefined;
    const toParam = url.searchParams.get("to")?.trim() || undefined;

    if (!VALID_TRACKS.has(rawTrack)) {
      return fail("VALIDATION_ERROR", "Parameter track harus ALL, MBKM, KEMNAKER, atau GSI_REGULER", 400);
    }
    if (!["json", "csv", "pdf"].includes(format)) {
      return fail("VALIDATION_ERROR", "Parameter format harus json, csv, atau pdf", 400);
    }
    if (!["participants", "logbook"].includes(scope)) {
      return fail("VALIDATION_ERROR", "Parameter scope harus participants atau logbook", 400);
    }

    const fromDate = fromParam ? new Date(`${fromParam}T00:00:00.000Z`) : undefined;
    const toDate = toParam ? new Date(`${toParam}T23:59:59.999Z`) : undefined;
    if ((fromDate && Number.isNaN(fromDate.getTime())) || (toDate && Number.isNaN(toDate.getTime()))) {
      return fail("VALIDATION_ERROR", "Format tanggal from/to harus YYYY-MM-DD", 400);
    }

    const interns = await prisma.intern.findMany({
      where: {
        ...(user.role === "MENTOR" ? { mentorId: user.sub } : {}),
        ...(internId ? { id: internId } : {}),
        ...(rawTrack !== "ALL"
          ? {
              candidate: {
                track: {
                  code: rawTrack,
                },
              },
            }
          : {}),
      },
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            nrp: true,
          },
        },
        mentor: {
          select: {
            fullName: true,
            email: true,
          },
        },
        contract: {
          select: {
            code: true,
            status: true,
            startDate: true,
            endDate: true,
          },
        },
        candidate: {
          select: {
            identityType: true,
            identityNumber: true,
            phone: true,
            division: true,
            startDate: true,
            endDate: true,
            workingHours: true,
            track: {
              select: {
                code: true,
                name: true,
              },
            },
            interview: {
              select: {
                score: true,
              },
            },
          },
        },
        tasks: {
          where:
            fromDate || toDate
              ? {
                  updatedAt: {
                    ...(fromDate ? { gte: fromDate } : {}),
                    ...(toDate ? { lte: toDate } : {}),
                  },
                }
              : undefined,
          orderBy: { updatedAt: "desc" },
          select: {
            code: true,
            title: true,
            description: true,
            category: true,
            status: true,
            priority: true,
            isAdHoc: true,
            progressNotes: true,
            estimatedHours: true,
            actualHours: true,
            dueDate: true,
            validatedAt: true,
            updatedAt: true,
          },
        },
      },
      orderBy: [{ createdAt: "desc" }],
    });

    const records: PortalInternRecord[] = interns.map((item) => ({
      id: item.id,
      status: item.status,
      exitClearanceStatus: item.exitClearanceStatus,
      fullName: item.user.fullName,
      email: item.user.email,
      nrp: item.user.nrp,
      identityType: item.candidate.identityType,
      identityNumber: item.candidate.identityNumber,
      phone: item.candidate.phone,
      division: item.candidate.division,
      trackCode: item.candidate.track.code,
      trackName: item.candidate.track.name,
      mentorName: item.mentor.fullName,
      mentorEmail: item.mentor.email,
      contractCode: item.contract?.code ?? null,
      contractStatus: item.contract?.status ?? null,
      startDate: (item.contract?.startDate ?? item.candidate.startDate).toISOString().slice(0, 10),
      endDate: (item.contract?.endDate ?? item.candidate.endDate).toISOString().slice(0, 10),
      workingHours: item.candidate.workingHours,
      interviewScore: item.candidate.interview?.score ?? null,
      tasks: item.tasks.map((t) => ({
        code: t.code,
        title: t.title,
        description: t.description,
        category: t.category,
        status: t.status,
        priority: t.priority,
        isAdHoc: t.isAdHoc,
        progressNotes: t.progressNotes,
        estimatedHours: t.estimatedHours ? Number(t.estimatedHours) : null,
        actualHours: t.actualHours ? Number(t.actualHours) : null,
        dueDate: t.dueDate ? t.dueDate.toISOString().slice(0, 10) : null,
        validatedAt: t.validatedAt ? t.validatedAt.toISOString() : null,
        updatedAt: t.updatedAt.toISOString(),
      })),
    }));

    const dateStamp = new Date().toISOString().slice(0, 10);
    const trackSlug = rawTrack.toLowerCase();

    if (format === "csv") {
      const csvBody =
        scope === "logbook" ? buildLogbookCsv(records) : buildParticipantsCsv(records);
      const filename = `preston-${trackSlug}-${scope}-${dateStamp}.csv`;
      return new NextResponse(csvBody, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (format === "pdf") {
      const periodLabel =
        fromParam || toParam
          ? `${fromParam ?? "Awal"} s.d. ${toParam ?? "Sekarang"}`
          : "Semua Periode";
      const pdfBuffer = await renderPortalCompliancePdf({
        trackFilter: rawTrack,
        generatedBy: `${user.fullName} (${user.role})`,
        generatedAtIso: new Date().toISOString(),
        periodLabel,
        records,
      });
      const filename = `preston-${trackSlug}-compliance-${dateStamp}.pdf`;
      return new NextResponse(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return ok({
      trackFilter: rawTrack,
      records,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
