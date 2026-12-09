import { requireAuth } from "@/server/auth/guard";
import { prisma } from "@/server/db/prisma";
import { handleApiError, ok } from "@/lib/api-response";

export async function GET(req: Request) {
  try {
    const authUser = await requireAuth(req);
    const user = await prisma.user.findUnique({
      where: { id: authUser.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        jobTitle: true,
        avatarUrl: true,
        isActive: true,
        externalEmployeeId: true,
        odooUid: true,
        createdAt: true,
      },
    });
    return ok(user);
  } catch (err) {
    return handleApiError(err);
  }
}
