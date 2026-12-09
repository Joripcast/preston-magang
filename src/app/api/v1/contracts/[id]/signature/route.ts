import { DomainError, fail, handleApiError, ok } from "@/lib/api-response";
import { getConfiguredSignatureService } from "@/server/adapters/signature/privy-signature.service";
import { requireAuth } from "@/server/auth/guard";
import { ContractService } from "@/server/services/contract.service";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ["HRD", "INTERN"]);
    const { id } = await context.params;
    const contract = await ContractService.getById(id);

    if (
      user.role === "INTERN" &&
      contract.offeringLetter.interview.candidate.email.toLowerCase() !==
        user.email.toLowerCase()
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
      documentType: "CONTRACT",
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
