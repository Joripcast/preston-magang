import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { prisma } from "@/server/db/prisma";
import { signAuthToken } from "@/server/auth/jwt";
import { GET as getCandidates, POST as postCandidate } from "@/app/api/v1/candidates/route";
import { GET as getAnalytics } from "@/app/api/v1/analytics/summary/route";
import { GET as getInterns } from "@/app/api/v1/interns/route";
import { GET as getAdminUsers } from "@/app/api/v1/admin/users/route";
import { GET as getAuditEvents } from "@/app/api/v1/admin/audit-events/route";
import { PATCH as patchTracks } from "@/app/api/v1/admin/tracks/route";

const runDbTests = Boolean(process.env.DATABASE_URL);

describe.skipIf(!runDbTests)(
  "RBAC Matrix across HRD, HR_MANAGER, MENTOR, INTERN, ADMIN",
  () => {
    const tokens: Record<string, string> = {};

    beforeAll(async () => {
      const roles = ["HRD", "HR_MANAGER", "MENTOR", "ADMIN"] as const;
      for (const role of roles) {
        const u = await prisma.user.findFirstOrThrow({ where: { role } });
        tokens[role] = await signAuthToken({
          sub: u.id,
          email: u.email,
          role: u.role,
          fullName: u.fullName,
        });
      }
      // Create a synthetic INTERN token (no DB write required for RBAC guard check)
      tokens.INTERN = await signAuthToken({
        sub: "00000000-0000-4000-8000-000000000999",
        email: "intern.rbac@example.com",
        role: "INTERN",
        fullName: "RBAC Intern",
      });
    });

    afterAll(async () => {
      await prisma.$disconnect();
    });

    it("enforces role permissions on /candidates, /analytics/summary, /interns, and /admin/*", async () => {
      // Unauthenticated -> 401
      const unauth = await getCandidates(
        new Request("http://localhost/api/v1/candidates")
      );
      expect(unauth.status).toBe(401);

      // INTERN & MENTOR denied /candidates -> 403
      expect(
        (
          await getCandidates(
            new Request("http://localhost/api/v1/candidates", {
              headers: { Authorization: `Bearer ${tokens.INTERN}` },
            })
          )
        ).status
      ).toBe(403);
      expect(
        (
          await getCandidates(
            new Request("http://localhost/api/v1/candidates", {
              headers: { Authorization: `Bearer ${tokens.MENTOR}` },
            })
          )
        ).status
      ).toBe(403);

      // HR_MANAGER cannot POST /candidates (HRD only) -> 403
      expect(
        (
          await postCandidate(
            new Request("http://localhost/api/v1/candidates", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${tokens.HR_MANAGER}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({}),
            })
          )
        ).status
      ).toBe(403);

      // /analytics/summary allowed for HRD & HR_MANAGER (200), denied for MENTOR/INTERN/ADMIN (403)
      expect(
        (
          await getAnalytics(
            new Request("http://localhost/api/v1/analytics/summary", {
              headers: { Authorization: `Bearer ${tokens.HRD}` },
            })
          )
        ).status
      ).toBe(200);
      expect(
        (
          await getAnalytics(
            new Request("http://localhost/api/v1/analytics/summary", {
              headers: { Authorization: `Bearer ${tokens.HR_MANAGER}` },
            })
          )
        ).status
      ).toBe(200);
      expect(
        (
          await getAnalytics(
            new Request("http://localhost/api/v1/analytics/summary", {
              headers: { Authorization: `Bearer ${tokens.MENTOR}` },
            })
          )
        ).status
      ).toBe(403);

      // /interns allowed for MENTOR & INTERN (200)
      expect(
        (
          await getInterns(
            new Request("http://localhost/api/v1/interns", {
              headers: { Authorization: `Bearer ${tokens.MENTOR}` },
            })
          )
        ).status
      ).toBe(200);
      expect(
        (
          await getInterns(
            new Request("http://localhost/api/v1/interns", {
              headers: { Authorization: `Bearer ${tokens.INTERN}` },
            })
          )
        ).status
      ).toBe(200);

      // /admin/users, /admin/audit-events, PATCH /admin/tracks -> ADMIN only
      expect(
        (
          await getAdminUsers(
            new Request("http://localhost/api/v1/admin/users", {
              headers: { Authorization: `Bearer ${tokens.HRD}` },
            })
          )
        ).status
      ).toBe(403);
      expect(
        (
          await getAuditEvents(
            new Request("http://localhost/api/v1/admin/audit-events", {
              headers: { Authorization: `Bearer ${tokens.ADMIN}` },
            })
          )
        ).status
      ).toBe(200);
      expect(
        (
          await patchTracks(
            new Request("http://localhost/api/v1/admin/tracks", {
              method: "PATCH",
              headers: {
                Authorization: `Bearer ${tokens.HR_MANAGER}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({}),
            })
          )
        ).status
      ).toBe(403);
    });
  }
);
