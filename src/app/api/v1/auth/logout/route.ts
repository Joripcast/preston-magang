import { AUTH_COOKIE_NAME } from "@/server/auth/jwt";
import { getAuthUserFromRequest } from "@/server/auth/guard";
import { isPhase4Enabled } from "@/lib/canonical-rbac";
import { dispatchGlobalLogout } from "@/lib/bridge";
import { fail, ok } from "@/lib/api-response";
import { prisma } from "@/server/db/prisma";

export async function POST(req: Request) {
  const url = new URL(req.url);
  const isGlobal = url.searchParams.get("global") === "1";

  if (isGlobal && !isPhase4Enabled()) {
    return fail(
      "FORBIDDEN",
      "Fitur Phase 4 (Global Logout) belum diaktifkan.",
      403
    );
  }

  if (isGlobal) {
    const user = await getAuthUserFromRequest(req);
    if (user) {
      await prisma.user.updateMany({
        where: { id: user.sub },
        data: { minTokenIat: BigInt(Date.now()) },
      });
      await dispatchGlobalLogout(user.email);
    }
  }

  const response = ok({ loggedOut: true, global: isGlobal });
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
