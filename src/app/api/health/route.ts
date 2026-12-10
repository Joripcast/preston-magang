import { NextResponse } from "next/server";
import { getStorageAdapter } from "@/server/adapters/storage";
import { prisma } from "@/server/db/prisma";
import { getPrestonRolloutPhase } from "@/lib/canonical-rbac";

export async function GET() {
  const startedAt = Date.now();
  let dbOk = false;
  let dbError: string | undefined;

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbOk = true;
  } catch (err) {
    dbError = err instanceof Error ? err.message : "Database unreachable";
  }

  const storage = await getStorageAdapter().healthCheck();
  const healthy = dbOk && storage.ok;

  return NextResponse.json(
    {
      ok: healthy,
      app: "PRESTON",
      phase: getPrestonRolloutPhase(),
      status: healthy ? "HEALTHY" : "DEGRADED",
      timestamp: new Date().toISOString(),
      latencyMs: Date.now() - startedAt,
      checks: {
        database: { ok: dbOk, details: dbError ?? "PostgreSQL connected" },
        storage,
      },
    },
    { status: healthy ? 200 : 503 }
  );
}
