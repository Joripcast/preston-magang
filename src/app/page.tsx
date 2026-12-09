import { getAuthUserFromRequest } from "@/server/auth/guard";
import { PrestonHomepage } from "@/components/PrestonHomepage";

export default async function HomePage() {
  const user = await getAuthUserFromRequest();

  return (
    <PrestonHomepage
      initialUser={
        user
          ? {
              fullName: user.fullName,
              role: user.role,
              email: user.email,
            }
          : null
      }
    />
  );
}
