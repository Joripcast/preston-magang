export type PortalTrackFilter = "ALL" | "MBKM" | "KEMNAKER" | "GSI_REGULER";
export type PortalExportScope = "participants" | "logbook";

export interface PortalTaskRecord {
  code: string;
  title: string;
  description: string | null;
  category: string;
  status: string;
  priority: string;
  isAdHoc: boolean;
  progressNotes: string | null;
  estimatedHours: number | null;
  actualHours: number | null;
  dueDate: string | null;
  validatedAt: string | null;
  updatedAt: string;
}

export interface PortalInternRecord {
  id: string;
  status: string;
  exitClearanceStatus: string;
  fullName: string;
  email: string;
  nrp: string | null;
  identityType: string;
  identityNumber: string;
  phone: string;
  division: string;
  trackCode: "GSI_REGULER" | "MBKM" | "KEMNAKER";
  trackName: string;
  mentorName: string;
  mentorEmail: string;
  contractCode: string | null;
  contractStatus: string | null;
  startDate: string;
  endDate: string;
  workingHours: string;
  interviewScore: number | null;
  tasks: PortalTaskRecord[];
}

export interface PortalSummaryMetrics {
  totalTasks: number;
  doneTasks: number;
  inProgressTasks: number;
  todoTasks: number;
  validatedTasks: number;
  totalEstimatedHours: number;
  totalActualHours: number;
  completionRatePct: number;
}

export function computeInternMetrics(tasks: readonly PortalTaskRecord[]): PortalSummaryMetrics {
  let doneTasks = 0;
  let inProgressTasks = 0;
  let todoTasks = 0;
  let validatedTasks = 0;
  let totalEstimatedHours = 0;
  let totalActualHours = 0;

  for (const t of tasks) {
    if (t.status === "DONE") doneTasks += 1;
    else if (t.status === "IN_PROGRESS" || t.status === "REVIEW" || t.status === "IN_REVIEW") {
      inProgressTasks += 1;
    } else {
      todoTasks += 1;
    }
    if (t.validatedAt) validatedTasks += 1;
    if (typeof t.estimatedHours === "number" && Number.isFinite(t.estimatedHours)) {
      totalEstimatedHours += t.estimatedHours;
    }
    if (typeof t.actualHours === "number" && Number.isFinite(t.actualHours)) {
      totalActualHours += t.actualHours;
    }
  }

  const totalTasks = tasks.length;
  const completionRatePct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return {
    totalTasks,
    doneTasks,
    inProgressTasks,
    todoTasks,
    validatedTasks,
    totalEstimatedHours: Number(totalEstimatedHours.toFixed(2)),
    totalActualHours: Number(totalActualHours.toFixed(2)),
    completionRatePct,
  };
}

export function getPortalTargetLabel(trackCode: PortalInternRecord["trackCode"]): string {
  switch (trackCode) {
    case "MBKM":
      return "Portal Mitra Kampus Merdeka (Kemdiktisaintek)";
    case "KEMNAKER":
      return "MagangHub Penyelenggara / SIAPkerja (Kemnaker)";
    case "GSI_REGULER":
      return "Internal HRIS PT GSI (Reguler)";
  }
}

export function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsvWithBom(headers: readonly string[], rows: readonly (readonly unknown[])[]): string {
  const headerLine = headers.map(csvEscape).join(",");
  const bodyLines = rows.map((row) => row.map(csvEscape).join(","));
  return `\uFEFF${[headerLine, ...bodyLines].join("\r\n")}\r\n`;
}

export function buildParticipantsCsv(records: readonly PortalInternRecord[]): string {
  const headers = [
    "Jalur Program",
    "Portal Pelaporan Resmi",
    "Nama Peserta",
    "Email",
    "NRP / ID",
    "Jenis Identitas",
    "Nomor Identitas",
    "Telepon",
    "Divisi / Penempatan",
    "Mentor Pembimbing",
    "Email Mentor",
    "Nomor Kontrak",
    "Status Kontrak",
    "Tanggal Mulai",
    "Tanggal Selesai",
    "Jam Kerja",
    "Status Pemagang",
    "Status Exit Clearance",
    "Skor Seleksi",
    "Total Tugas/Logbook",
    "Tugas Selesai",
    "Persentase Selesai (%)",
    "Total Jam Aktual",
  ];

  const rows = records.map((r) => {
    const m = computeInternMetrics(r.tasks);
    return [
      r.trackCode,
      getPortalTargetLabel(r.trackCode),
      r.fullName,
      r.email,
      r.nrp ?? "-",
      r.identityType,
      r.identityNumber,
      r.phone,
      r.division,
      r.mentorName,
      r.mentorEmail,
      r.contractCode ?? "-",
      r.contractStatus ?? "-",
      r.startDate,
      r.endDate,
      r.workingHours,
      r.status,
      r.exitClearanceStatus,
      r.interviewScore ?? "-",
      m.totalTasks,
      m.doneTasks,
      m.completionRatePct,
      m.totalActualHours,
    ];
  });

  return toCsvWithBom(headers, rows);
}

export function buildLogbookCsv(records: readonly PortalInternRecord[]): string {
  const headers = [
    "Jalur Program",
    "Portal Tujuan",
    "Nama Peserta",
    "Email Peserta",
    "Divisi",
    "Mentor Pembimbing",
    "Kode Aktivitas",
    "Tanggal Pembaruan",
    "Judul Aktivitas / Logbook",
    "Kategori",
    "Status",
    "Tipe Tugas",
    "Jam Estimasi",
    "Jam Aktual",
    "Catatan Progres / Uraian Logbook",
    "Status Validasi Mentor",
  ];

  const rows: unknown[][] = [];
  for (const r of records) {
    if (r.tasks.length === 0) {
      rows.push([
        r.trackCode,
        getPortalTargetLabel(r.trackCode),
        r.fullName,
        r.email,
        r.division,
        r.mentorName,
        "-",
        r.startDate,
        "Belum ada entri aktivitas/logbook pada periode ini",
        "-",
        "-",
        "-",
        0,
        0,
        "-",
        "BELUM DIVALIDASI",
      ]);
      continue;
    }

    for (const t of r.tasks) {
      rows.push([
        r.trackCode,
        getPortalTargetLabel(r.trackCode),
        r.fullName,
        r.email,
        r.division,
        r.mentorName,
        t.code,
        t.updatedAt.slice(0, 10),
        t.title,
        t.category,
        t.status,
        t.isAdHoc ? "Ad-Hoc" : "Reguler",
        t.estimatedHours ?? 0,
        t.actualHours ?? 0,
        t.progressNotes || t.description || "-",
        t.validatedAt ? `Tervalidasi (${t.validatedAt.slice(0, 10)})` : "Menunggu / Belum Divalidasi",
      ]);
    }
  }

  return toCsvWithBom(headers, rows);
}

export function formatClipboardSummary(record: PortalInternRecord): string {
  const m = computeInternMetrics(record.tasks);
  const lines = [
    `=== REKAP PELAPORAN MAGANG (${record.trackCode}) ===`,
    `Portal Tujuan : ${getPortalTargetLabel(record.trackCode)}`,
    `Nama Peserta  : ${record.fullName} (${record.email})`,
    `Divisi        : ${record.division}`,
    `Mentor        : ${record.mentorName} (${record.mentorEmail})`,
    `Periode       : ${record.startDate} s.d. ${record.endDate}`,
    `No. Kontrak   : ${record.contractCode ?? "-"} (${record.contractStatus ?? "-"})`,
    `Progres       : ${m.doneTasks}/${m.totalTasks} tugas selesai (${m.completionRatePct}%), Total Jam Aktual: ${m.totalActualHours} jam`,
    "",
    "--- DAFTAR AKTIVITAS / LOGBOOK ---",
  ];

  if (record.tasks.length === 0) {
    lines.push("- Belum ada entri logbook/aktivitas pada periode terpilih.");
  } else {
    record.tasks.forEach((t, idx) => {
      const note = t.progressNotes || t.description || "-";
      const hours = t.actualHours ?? t.estimatedHours ?? 0;
      lines.push(
        `${idx + 1}. [${t.code}] ${t.title} (${t.status} • ${hours} jam)${t.validatedAt ? " [Tervalidasi Mentor]" : ""}\n   Uraian: ${note}`
      );
    });
  }

  return lines.join("\n");
}
