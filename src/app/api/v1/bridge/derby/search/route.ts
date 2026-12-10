import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { searchDerbyKnowledge } from "@/lib/derby-bridge-client";

export async function GET(req: Request) {
  try {
    await requireAuth(req);
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? "";
    const tag = searchParams.get("tag") ?? undefined;
    const result = await searchDerbyKnowledge(q, tag);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
