import { describe, expect, it } from "vitest";
import {
  canAccessRoute,
  getAllowedNavItems,
  getRoleHomePath,
  getRoleLabel,
  ROLE_DEFINITIONS,
  ROLE_LIST,
  USER_ROLES,
} from "@/lib/rbac";

describe("Centralized RBAC configuration", () => {
  it("defines unique demo emails and home paths for all 7 roles", () => {
    expect(USER_ROLES).toHaveLength(7);
    expect(ROLE_LIST).toHaveLength(7);

    const emails = ROLE_LIST.map((r) => r.demoEmail);
    expect(new Set(emails).size).toBe(7);

    expect(ROLE_DEFINITIONS.HRD.homePath).toBe("/candidates");
    expect(ROLE_DEFINITIONS.HR_MANAGER.homePath).toBe("/analytics");
    expect(ROLE_DEFINITIONS.BOD.homePath).toBe("/analytics");
    expect(ROLE_DEFINITIONS.MENTOR.homePath).toBe("/mentor");
    expect(ROLE_DEFINITIONS.EMPLOYEE.homePath).toBe("/tasks");
    expect(ROLE_DEFINITIONS.INTERN.homePath).toBe("/intern");
    expect(ROLE_DEFINITIONS.ADMIN.homePath).toBe("/admin");
  });

  it("resolves home paths and labels with safe fallbacks", () => {
    expect(getRoleHomePath("INTERN")).toBe("/intern");
    expect(getRoleHomePath("UNKNOWN")).toBe("/candidates");
    expect(getRoleHomePath(null)).toBe("/candidates");

    expect(getRoleLabel("EMPLOYEE")).toBe("Staff Operasional");
    expect(getRoleLabel("ADMIN")).toBe("IT Admin");
    expect(getRoleLabel(undefined)).toBe("Pengguna");
  });

  it("enforces navigation and route access permissions per role", () => {
    expect(canAccessRoute("INTERN", "/intern")).toBe(true);
    expect(canAccessRoute("INTERN", "/tasks")).toBe(true);
    expect(canAccessRoute("INTERN", "/candidates")).toBe(false);
    expect(canAccessRoute("INTERN", "/admin")).toBe(false);
    expect(canAccessRoute("INTERN", "/admin/tracks")).toBe(false);

    expect(canAccessRoute("ADMIN", "/admin")).toBe(true);
    expect(canAccessRoute("ADMIN", "/admin/tracks")).toBe(true);
    expect(canAccessRoute("ADMIN", "/analytics")).toBe(false);

    expect(canAccessRoute("HR_MANAGER", "/analytics")).toBe(true);
    expect(canAccessRoute("EMPLOYEE", "/archives")).toBe(true);
    expect(canAccessRoute("EMPLOYEE", "/mentor")).toBe(false);

    const internNavHrefs = getAllowedNavItems("INTERN").map((n) => n.href);
    expect(internNavHrefs).toEqual(["/tasks", "/intern"]);
  });
});
