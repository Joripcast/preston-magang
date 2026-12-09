import { z } from "zod";
import { created, fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { ContractService } from "@/server/services/contract.service";

const createContractSchema = z.object({
  offeringLetterId: z.string().uuid(),
});

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["HRD", "HR_MANAGER", "ADMIN"]);
    const data = await ContractService.list();
    return ok(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth(req, ["HRD"]);
    const body = await req.json().catch(() => null);
    const parsed = createContractSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "offeringLetterId wajib diisi", 400);
    }

    const contract = await ContractService.createFromOfferingLetter(
      parsed.data.offeringLetterId,
      user.sub
    );
    return created(contract);
  } catch (err) {
    return handleApiError(err);
  }
}
