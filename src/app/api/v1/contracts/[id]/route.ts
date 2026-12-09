import { DomainError, fail, handleApiError, ok } from "@/lib/api-response";
import { documentDraftUpdateSchema } from "@/lib/validators/recruitment";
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

    return ok(contract);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "ADMIN",
      "MENTOR",
      "INTERN",
    ]);
    const { id } = await context.params;

    const existing = await ContractService.getById(id);
    ContractService.assertNotLocked(existing);

    if (user.role !== "HRD") {
      throw new DomainError(
        "FORBIDDEN",
        `Role ${user.role} tidak diizinkan mengubah draf kontrak`,
        403
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = documentDraftUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        "Payload pembaruan tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const updated = await ContractService.updateDraft(
      id,
      parsed.data,
      user.sub
    );
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
