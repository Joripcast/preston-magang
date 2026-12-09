import { redirect } from "next/navigation";
import { getAuthUserFromRequest } from "@/server/auth/guard";
import { AppShell } from "@/components/AppShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthUserFromRequest();
  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell
      user={{
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      }}
    >
      {children}
    </AppShell>
  );
}
