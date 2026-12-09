import { NextResponse } from "next/server";
import { DomainError, handleApiError } from "@/lib/api-response";
import { getStorageAdapter } from "@/server/adapters/storage";
import { requireAuth } from "@/server/auth/guard";
import { OfferingLetterService } from "@/server/services/offering-letter.service";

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
    ]);
    const { id } = await context.params;
    const ol = await OfferingLetterService.getById(id);

    if (
      user.role === "INTERN" &&
      ol.interview.candidate.email.toLowerCase() !== user.email.toLowerCase()
    ) {
      throw new DomainError("FORBIDDEN", "Akses ditolak", 403);
    }

    if (!ol.fileUrl) {
      throw new DomainError(
        "PDF_NOT_GENERATED",
        "PDF belum tersedia karena dokumen belum disetujui & dikunci",
        404
      );
    }

    const buffer = await getStorageAdapter().getPdfBuffer(ol.fileUrl);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${ol.code}.pdf"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
