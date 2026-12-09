import { DomainError, fail, handleApiError, ok } from "@/lib/api-response";
import { getConfiguredSignatureService } from "@/server/adapters/signature/privy-signature.service";
import { requireAuth } from "@/server/auth/guard";
import { OfferingLetterService } from "@/server/services/offering-letter.service";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ["HRD", "INTERN"]);
    const { id } = await context.params;
    const ol = await OfferingLetterService.getById(id);

    if (
      user.role === "INTERN" &&
      ol.interview.candidate.email.toLowerCase() !== user.email.toLowerCase()
    ) {
      throw new DomainError("FORBIDDEN", "Akses ditolak", 403);
    }

    const formData = await req.formData().catch(() => null);
    const file = formData?.get("file");
    if (!(file instanceof File)) {
      return fail("VALIDATION_ERROR", "File PDF wajib diunggah pada field 'file'", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const result = await getConfiguredSignatureService().submitManualSignature({
      documentType: "OFFERING_LETTER",
      documentId: id,
      actorId: user.sub,
      actorRole: user.role as "HRD" | "INTERN",
      fileName: file.name,
      mimeType: file.type,
      buffer: Buffer.from(arrayBuffer),
    });

    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
