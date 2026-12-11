import type { Role } from "@prisma/client";

export const CANONICAL_ROLES = [
  "SYSTEM_ADMIN",
  "EXECUTIVE_BOD",
  "HC_OFFICER",
  "DIVISION_MENTOR",
  "DIV_STAFF",
  "INTERN",
] as const;

export type CanonicalRoleValue = (typeof CANONICAL_ROLES)[number];

export const DIVISION_CODES = ["DS", "FAT", "HCGA", "MKT", "MS", "PS", "SCS"] as const;
const LEGACY_DIVISION_CODES = ["OPS", "COM", "FIN", "ITDT"] as const;
export type DivisionCodeValue = (typeof DIVISION_CODES)[number] | (typeof LEGACY_DIVISION_CODES)[number];

export function getPrestonRolloutPhase(): number {
  const raw = process.env.PRESTON_ROLLOUT_PHASE ?? "1";
  const parsed = Number.parseInt(String(raw), 10);
  return Number.isFinite(parsed) ? parsed : 1;
}

export function isPhase4Enabled(): boolean {
  return getPrestonRolloutPhase() >= 4;
}

export function normalizeDivisionCode(
  divisionCode?: string | null
): DivisionCodeValue | null {
  if (!divisionCode) return null;
  const upper = String(divisionCode).trim().toUpperCase();
  if ((DIVISION_CODES as readonly string[]).includes(upper)) {
    return upper as DivisionCodeValue;
  }
  if ((LEGACY_DIVISION_CODES as readonly string[]).includes(upper)) {
    return upper as DivisionCodeValue;
  }
  return null;
}

export function mapCanonicalToPrestonRole(
  canonicalRole: CanonicalRoleValue,
  existingLocalRole?: Role | null
): Role {
  switch (canonicalRole) {
    case "SYSTEM_ADMIN":
      return "ADMIN";
    case "EXECUTIVE_BOD":
      return "BOD";
    case "HC_OFFICER":
      return existingLocalRole === "HRD" ? "HRD" : "HR_MANAGER";
    case "DIVISION_MENTOR":
      return "MENTOR";
    case "DIV_STAFF":
      return "EMPLOYEE";
    case "INTERN":
      return "INTERN";
  }
}

export function mapPrestonRoleToCanonical(localRole: Role): CanonicalRoleValue {
  switch (localRole) {
    case "ADMIN":
      return "SYSTEM_ADMIN";
    case "BOD":
      return "EXECUTIVE_BOD";
    case "HR_MANAGER":
    case "HRD":
      return "HC_OFFICER";
    case "MENTOR":
      return "DIVISION_MENTOR";
    case "EMPLOYEE":
      return "DIV_STAFF";
    case "INTERN":
      return "INTERN";
  }
}

export function getFleetRolesForCanonical(canonicalRole: CanonicalRoleValue) {
  const rahmaMap: Record<CanonicalRoleValue, string> = {
    SYSTEM_ADMIN: "SUPER_ADMIN",
    EXECUTIVE_BOD: "EXECUTIVE",
    HC_OFFICER: "DIV_LEADER",
    DIVISION_MENTOR: "MENTOR",
    DIV_STAFF: "DIV_STAFF",
    INTERN: "INTERN_READONLY",
  };
  const derbyMap: Record<CanonicalRoleValue, string> = {
    SYSTEM_ADMIN: "SUPER_ADMIN",
    EXECUTIVE_BOD: "BOD",
    HC_OFFICER: "HC_ADMIN",
    DIVISION_MENTOR: "MENTOR",
    DIV_STAFF: "DIV_STAFF",
    INTERN: "INTERN",
  };
  return {
    RAHMA: rahmaMap[canonicalRole],
    PRESTON: mapCanonicalToPrestonRole(canonicalRole),
    DERBY: derbyMap[canonicalRole],
  };
}
