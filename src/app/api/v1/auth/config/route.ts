import { NextResponse } from "next/server";
import { getPrestonRolloutPhase, isPhase4Enabled } from "@/lib/canonical-rbac";

export async function GET() {
  const phase4Enabled = isPhase4Enabled();
  return NextResponse.json({
    success: true,
    data: {
      rolloutPhase: getPrestonRolloutPhase(),
      phase4Enabled,
      staffordBaseUrl: phase4Enabled
        ? (process.env.STAFFORD_BASE_URL || "http://localhost:3002").replace(
            /\/+$/,
            ""
          )
        : null,
    },
  });
}
