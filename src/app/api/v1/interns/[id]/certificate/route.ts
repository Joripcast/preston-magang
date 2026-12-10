import { NextResponse } from "next/server";
import { DomainError, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { prisma } from "@/server/db/prisma";
import { renderGraduationCertificatePdf } from "@/server/pdf/certificate-pdf";

const VALID_HANDOVER_STATUSES = new Set([
  "VERIFIED",
  "VERIFIED_LOCKED",
  "LOCKED",
]);

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "MENTOR",
      "INTERN",
      "ADMIN",
    ]);
    const { id } = await context.params;

    const intern = await prisma.intern.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        mentor: { select: { fullName: true } },
        candidate: { select: { division: true } },
        contract: {
          select: { code: true, startDate: true, endDate: true, status: true },
        },
      },
    });

    if (!intern) {
      throw new DomainError("NOT_FOUND", "Data pemagang tidak ditemukan", 404);
    }

    if (user.role === "INTERN" && intern.userId !== user.sub) {
      throw new DomainError(
        "FORBIDDEN",
        "Pemagang hanya dapat mengunduh sertifikat miliknya sendiri",
        403
      );
    }

    const checksumValid = Boolean(
      intern.exitClearanceChecksum &&
        /^[a-fA-F0-9]{64}$/.test(intern.exitClearanceChecksum)
    );
    const handoverValid = Boolean(
      intern.exitHandoverStatus &&
        VALID_HANDOVER_STATUSES.has(intern.exitHandoverStatus)
    );

    if (
      intern.exitClearanceStatus !== "CLEARED" ||
      !checksumValid ||
      !handoverValid
    ) {
      throw new DomainError(
        "HARD_GATE_LOCKED",
        "Penerbitan sertifikat kelulusan & offboarding terkunci: menunggu webhook derby.handover.verified dengan checksum SHA-256 berstatus VERIFIED & LOCKED dari DERBY.",
        409
      );
    }

    const pdfBuffer = await renderGraduationCertificatePdf({
      contractCode: intern.contract?.code ?? "PRESTON-INTERN",
      internName: intern.user.fullName,
      internEmail: intern.user.email,
      division: intern.candidate.division,
      mentorName: intern.mentor.fullName,
      startDate: intern.contract
        ? intern.contract.startDate.toISOString().slice(0, 10)
        : "-",
      endDate: intern.contract
        ? intern.contract.endDate.toISOString().slice(0, 10)
        : "-",
      checksumSha256: intern.exitClearanceChecksum!,
      handoverStatus: intern.exitHandoverStatus!,
      clearedAt: intern.exitClearedAt
        ? intern.exitClearedAt.toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10),
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="PRESTON-CERT-${
          intern.contract?.code ?? intern.id.slice(0, 8)
        }.pdf"`,
        "X-Derby-Checksum-Sha256": intern.exitClearanceChecksum!,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
