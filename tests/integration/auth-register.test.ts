import { describe, expect, it, afterAll } from "vitest";
import { prisma } from "@/server/db/prisma";
import { POST as registerPost } from "@/app/api/v1/auth/register/route";

const runDbTests = Boolean(process.env.DATABASE_URL);

describe.skipIf(!runDbTests)("Public Sign-Up (INTERN Role Locked)", () => {
  const email = `signup.test.${Date.now()}@example.com`;

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it("creates an INTERN account even if caller attempts to pass role=ADMIN, and rejects duplicates with 409", async () => {
    const res = await registerPost(
      new Request("http://localhost/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Kandidat Baru",
          email,
          password: "Password123!",
          confirmPassword: "Password123!",
          role: "ADMIN", // attempted escalation
        }),
      })
    );

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.user.role).toBe("INTERN");

    // Duplicate email -> 409
    const dupRes = await registerPost(
      new Request("http://localhost/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Kandidat Duplikat",
          email,
          password: "Password123!",
          confirmPassword: "Password123!",
        }),
      })
    );
    expect(dupRes.status).toBe(409);
  });

  it("rejects weak password or mismatched confirmation with 400", async () => {
    const res = await registerPost(
      new Request("http://localhost/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Kandidat Lemah",
          email: `weak.${Date.now()}@example.com`,
          password: "123",
          confirmPassword: "456",
        }),
      })
    );
    expect(res.status).toBe(400);
  });
});
