import { redirect } from "next/navigation";
import { getAuthUserFromRequest } from "@/server/auth/guard";
import { AppShell } from "@/components/AppShell";
import { isPhase4Enabled } from "@/lib/canonical-rbac";
import { getDerbyBaseUrl, getRahmaBaseUrl } from "@/lib/bridge";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthUserFromRequest();
  if (!user) {
    redirect("/login");
  }

  const phase4Enabled = isPhase4Enabled();
  const fleetUrls = phase4Enabled
    ? {
        RAHMA: getRahmaBaseUrl(),
        PRESTON: process.env.PRESTON_BASE_URL || "http://localhost:3000",
        DERBY: getDerbyBaseUrl(),
      }
    : undefined;

  return (
    <AppShell
      user={{
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      }}
      phase4Enabled={phase4Enabled}
      fleetUrls={fleetUrls}
    >
      {children}
    </AppShell>
  );
}
