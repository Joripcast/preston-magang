import { z } from "zod";
import { created, fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { AdminService } from "@/server/services/admin.service";
import { USER_ROLES } from "@/lib/rbac";
import {
  isPhase4Enabled,
  mapPrestonRoleToCanonical,
} from "@/lib/canonical-rbac";
import { dispatchIdentitySync } from "@/lib/bridge";
import { prisma } from "@/server/db/prisma";

const createUserSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2),
  password: z.string().min(8),
  role: z.enum(USER_ROLES),
});

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const users = await AdminService.listUsers();
    return ok(users);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const body = await req.json().catch(() => null);
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        "Data user tidak valid",
        400,
        parsed.error.flatten()
      );
    }

    const user = await AdminService.createUser(parsed.data);
    if (isPhase4Enabled()) {
      const createdRow = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true, pwdSig: true },
      });
      void dispatchIdentitySync({
        email: user.email,
        fullName: user.fullName,
        passwordHash: createdRow?.passwordHash,
        pwdSig: createdRow?.pwdSig ?? undefined,
        canonicalRole: mapPrestonRoleToCanonical(user.role),
        isActive: user.isActive,
        invalidateSessions: false,
      });
    }
    return created(user);
  } catch (err) {
    return handleApiError(err);
  }
}
