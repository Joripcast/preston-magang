import { NextResponse } from "next/server";
import { DomainError, handleApiError } from "@/lib/api-response";
import { getStorageAdapter } from "@/server/adapters/storage";
import { requireAuth } from "@/server/auth/guard";
import { ContractService } from "@/server/services/contract.service";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "ADMIN",
      "INTERN",
      "MENTOR",
    ]);
    const { id } = await context.params;
    const contract = await ContractService.getById(id);

    if (
      user.role === "INTERN" &&
      contract.offeringLetter.interview.candidate.email.toLowerCase() !==
        user.email.toLowerCase()
    ) {
      throw new DomainError("FORBIDDEN", "Akses ditolak", 403);
    }

    if (
      user.role === "MENTOR" &&
      contract.offeringLetter.interview.candidate.mentorId !== user.sub
    ) {
      throw new DomainError("FORBIDDEN", "Akses ditolak", 403);
    }

    if (!contract.fileUrl) {
      throw new DomainError(
        "PDF_NOT_GENERATED",
        "PDF belum tersedia karena kontrak belum disetujui & dikunci",
        404
      );
    }

    const buffer = await getStorageAdapter().getPdfBuffer(contract.fileUrl);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${contract.code}.pdf"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
