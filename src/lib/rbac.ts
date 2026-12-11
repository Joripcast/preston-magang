export const USER_ROLES = [
  "HRD",
  "HR_MANAGER",
  "BOD",
  "MENTOR",
  "EMPLOYEE",
  "INTERN",
  "ADMIN",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type NavIconName =
  | "users"
  | "ol"
  | "contract"
  | "analytics"
  | "kanban"
  | "mentor"
  | "intern"
  | "admin"
  | "export";

export interface RoleDefinition {
  role: UserRole;
  label: string;
  homePath: string;
  demoEmail: string;
  demoDesc: string;
  summary: string;
  modules: readonly string[];
}

export interface NavItemDefinition {
  href: string;
  label: string;
  subtitle: string;
  roles: readonly UserRole[];
  icon: NavIconName;
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  HRD: {
    role: "HRD",
    label: "Staff HC",
    homePath: "/candidates",
    demoEmail: "staff.hc@gsi.co.id",
    demoDesc: "Kandidat, Penawaran, Kontrak & Tugas",
    summary:
      "Input data kandidat 1x, putuskan interview, buat draf penawaran & kontrak, serta verifikasi tanda tangan.",
    modules: [
      "Kandidat & Interview",
      "Offering Letter",
      "Kontrak Magang",
      "Analitik HC",
      "Kanban & Tugas",
    ],
  },
  HR_MANAGER: {
    role: "HR_MANAGER",
    label: "Head Dept / HC",
    homePath: "/analytics",
    demoEmail: "head.hc@gsi.co.id",
    demoDesc: "Approval Dokumen & Analitik",
    summary:
      "Meninjau dan menyetujui dokumen penawaran & kontrak (otomatis mengunci edit), serta memantau SLA tim.",
    modules: [
      "Offering Letter",
      "Kontrak Magang",
      "Analitik HC",
      "Kanban & Tugas",
    ],
  },
  BOD: {
    role: "BOD",
    label: "BOD (Direksi)",
    homePath: "/analytics",
    demoEmail: "darmawan.bod@gsi.co.id",
    demoDesc: "Monitoring Eksekutif & Analitik",
    summary:
      "Memantau analitik eksekutif, early warning kontrak, dan progres arsip pengetahuan lintas departemen.",
    modules: ["Analitik HC", "Arsip Pengetahuan", "Kanban & Tugas"],
  },
  MENTOR: {
    role: "MENTOR",
    label: "Tech Mentor",
    homePath: "/mentor",
    demoEmail: "mentor.digital@gsi.co.id",
    demoDesc: "Validasi Ad-Hoc & Pemagang",
    summary:
      "Mengelola tugas pemagang binaan, mengkustomisasi warna HEX, dan menyetujui/menolak tugas Ad-Hoc.",
    modules: ["Kanban & Tugas", "Pemagang Binaan", "Validasi Ad-Hoc"],
  },
  EMPLOYEE: {
    role: "EMPLOYEE",
    label: "Staff Operasional",
    homePath: "/tasks",
    demoEmail: "employee.ops@gsi.co.id",
    demoDesc: "Ajukan Tugas Ad-Hoc Lintas Divisi",
    summary:
      "Mengajukan permintaan tugas Ad-Hoc ke papan pemagang dan memantau status persetujuan mentor.",
    modules: ["Ajukan Tugas Ad-Hoc", "Pantau Status Validasi"],
  },
  INTERN: {
    role: "INTERN",
    label: "Pemagang",
    homePath: "/intern",
    demoEmail: "aulia.rahmawati@itb.ac.id",
    demoDesc: "Portal Dokumen & Board Tugas",
    summary:
      "Mengunduh penawaran & kontrak pribadi, mengunggah dokumen bertanda tangan, dan menggeser progres tugas.",
    modules: ["Portal Pemagang", "Kanban & Tugas Pribadi"],
  },
  ADMIN: {
    role: "ADMIN",
    label: "IT Admin",
    homePath: "/admin",
    demoEmail: "admin@gsi.co.id",
    demoDesc: "Manajemen User & Audit Events",
    summary:
      "Mengelola akun pengguna & peran akses, mengatur jalur program magang, dan memeriksa log audit sistem.",
    modules: ["Administrasi Sistem", "Jalur Program", "Log Audit Outbox"],
  },
};

export const ROLE_LIST: readonly RoleDefinition[] = USER_ROLES.map(
  (role) => ROLE_DEFINITIONS[role]
);

export const NAV_ITEMS: readonly NavItemDefinition[] = [
  {
    href: "/candidates",
    label: "Kandidat & Interview",
    subtitle: "Input kandidat & keputusan lulus",
    roles: ["HRD", "HR_MANAGER", "ADMIN"],
    icon: "users",
  },
  {
    href: "/offering-letters",
    label: "Offering Letter",
    subtitle: "Buat, setujui & tanda tangani OL",
    roles: ["HRD", "HR_MANAGER", "ADMIN"],
    icon: "ol",
  },
  {
    href: "/contracts",
    label: "Kontrak Magang",
    subtitle: "Terbitkan, kunci & arsip kontrak",
    roles: ["HRD", "HR_MANAGER", "ADMIN"],
    icon: "contract",
  },
  {
    href: "/analytics",
    label: "Analitik HC",
    subtitle: "SLA, Rasio & Early Warning",
    roles: ["HRD", "HR_MANAGER", "BOD"],
    icon: "analytics",
  },
  {
    href: "/tasks",
    label: "Kanban & Tugas",
    subtitle: "Oper Balok & Delegasi Ad-Hoc",
    roles: ["HRD", "HR_MANAGER", "BOD", "MENTOR", "INTERN", "EMPLOYEE", "ADMIN"],
    icon: "kanban",
  },
  {
    href: "/archives",
    label: "Arsip Pengetahuan",
    subtitle: "Repositori Riset & Laporan",
    roles: ["HRD", "HR_MANAGER", "BOD", "MENTOR", "EMPLOYEE", "ADMIN"],
    icon: "ol",
  },
  {
    href: "/compliance-export",
    label: "Ekspor MBKM & Kemnaker",
    subtitle: "Rekap Excel/CSV & PDF Portal",
    roles: ["HRD", "HR_MANAGER", "BOD", "MENTOR", "ADMIN"],
    icon: "export",
  },
  {
    href: "/mentor",
    label: "Pemagang Binaan",
    subtitle: "Progres & Arsip Pengetahuan",
    roles: ["MENTOR"],
    icon: "mentor",
  },
  {
    href: "/intern",
    label: "Portal Pemagang",
    subtitle: "Dokumen Saya & Status Magang",
    roles: ["INTERN"],
    icon: "intern",
  },
  {
    href: "/admin",
    label: "Administrasi Sistem",
    subtitle: "User, RBAC & Audit Outbox",
    roles: ["ADMIN"],
    icon: "admin",
  },
  {
    href: "/admin/tracks",
    label: "Jalur Program",
    subtitle: "Policy & Compliance Router",
    roles: ["ADMIN"],
    icon: "admin",
  },
];

export function isUserRole(role?: string | null): role is UserRole {
  return Boolean(role && role in ROLE_DEFINITIONS);
}

export function getRoleHomePath(role?: string | null): string {
  if (isUserRole(role)) {
    return ROLE_DEFINITIONS[role].homePath;
  }
  return "/candidates";
}

export function getRoleLabel(role?: string | null): string {
  if (isUserRole(role)) {
    return ROLE_DEFINITIONS[role].label;
  }
  return role ?? "Pengguna";
}

export function getAllowedNavItems(role?: string | null): NavItemDefinition[] {
  if (!isUserRole(role)) return [];
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function canAccessRoute(
  role: string | null | undefined,
  pathname: string
): boolean {
  if (!isUserRole(role)) return false;

  // Match longest prefix first so /admin/tracks takes precedence over /admin
  const sorted = [...NAV_ITEMS].sort((a, b) => b.href.length - a.href.length);
  const matched = sorted.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  if (!matched) return true;
  return matched.roles.includes(role);
}
