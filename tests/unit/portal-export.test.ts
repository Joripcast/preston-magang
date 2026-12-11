import { describe, expect, it } from "vitest";
import {
  buildLogbookCsv,
  buildParticipantsCsv,
  computeInternMetrics,
  csvEscape,
  formatClipboardSummary,
  getPortalTargetLabel,
  type PortalInternRecord,
} from "@/lib/portal-export";

const SAMPLE_INTERN: PortalInternRecord = {
  id: "11111111-1111-1111-1111-111111111111",
  status: "ACTIVE",
  exitClearanceStatus: "PENDING",
  fullName: "Aulia Rahmawati",
  email: "aulia.rahmawati@itb.ac.id",
  nrp: "INT-2026-001",
  identityType: "KTP",
  identityNumber: "3273010101010001",
  phone: "081234567890",
  division: "DS — Digital Solution",
  trackCode: "MBKM",
  trackName: "Kampus Merdeka (MBKM)",
  mentorName: "Andi Pratama",
  mentorEmail: "mentor.digital@gsi.co.id",
  contractCode: "CTR-2026-001",
  contractStatus: "APPROVED",
  startDate: "2026-08-01",
  endDate: "2026-12-31",
  workingHours: "08:00 - 17:00 WIB",
  interviewScore: 92,
  tasks: [
    {
      code: "TSK-001",
      title: "Integrasi SSO, RBAC & Audit",
      description: "Implementasi SSO dan audit trail",
      category: "Engineering",
      status: "DONE",
      priority: "HIGH",
      isAdHoc: false,
      progressNotes: "Selesai uji integrasi \"Phase 4\" & dokumentasi",
      estimatedHours: 8,
      actualHours: 7.5,
      dueDate: "2026-12-10",
      validatedAt: "2026-12-10T10:00:00.000Z",
      updatedAt: "2026-12-10T10:00:00.000Z",
    },
    {
      code: "TSK-002",
      title: "Penyusunan Modul Ekspor",
      description: null,
      category: "Engineering",
      status: "IN_PROGRESS",
      priority: "MEDIUM",
      isAdHoc: true,
      progressNotes: null,
      estimatedHours: 4,
      actualHours: null,
      dueDate: null,
      validatedAt: null,
      updatedAt: "2026-12-11T08:00:00.000Z",
    },
  ],
};

describe("Portal Compliance Export Helpers (MBKM & MagangHub Kemnaker)", () => {
  it("computes task completion metrics accurately", () => {
    const metrics = computeInternMetrics(SAMPLE_INTERN.tasks);
    expect(metrics.totalTasks).toBe(2);
    expect(metrics.doneTasks).toBe(1);
    expect(metrics.inProgressTasks).toBe(1);
    expect(metrics.validatedTasks).toBe(1);
    expect(metrics.totalEstimatedHours).toBe(12);
    expect(metrics.totalActualHours).toBe(7.5);
    expect(metrics.completionRatePct).toBe(50);
  });

  it("maps track codes to official portal targets", () => {
    expect(getPortalTargetLabel("MBKM")).toContain("Kampus Merdeka");
    expect(getPortalTargetLabel("KEMNAKER")).toContain("MagangHub");
    expect(getPortalTargetLabel("GSI_REGULER")).toContain("Internal HRIS");
  });

  it("escapes CSV fields and prepends UTF-8 BOM for Excel compatibility", () => {
    expect(csvEscape('Hello, "GSI"')).toBe('"Hello, ""GSI"""');

    const participantsCsv = buildParticipantsCsv([SAMPLE_INTERN]);
    expect(participantsCsv.startsWith("\uFEFF")).toBe(true);
    expect(participantsCsv).toContain("Portal Mitra Kampus Merdeka");
    expect(participantsCsv).toContain("Aulia Rahmawati");
    expect(participantsCsv).toContain("CTR-2026-001");

    const logbookCsv = buildLogbookCsv([SAMPLE_INTERN]);
    expect(logbookCsv.startsWith("\uFEFF")).toBe(true);
    expect(logbookCsv).toContain("TSK-001");
    expect(logbookCsv).toContain('"Integrasi SSO, RBAC & Audit"');
    expect(logbookCsv).toContain('"Selesai uji integrasi ""Phase 4"" & dokumentasi"');
    expect(logbookCsv).toContain("Tervalidasi (2026-12-10)");
  });

  it("formats 1-click portal clipboard summary cleanly", () => {
    const text = formatClipboardSummary(SAMPLE_INTERN);
    expect(text).toContain("REKAP PELAPORAN MAGANG (MBKM)");
    expect(text).toContain("Aulia Rahmawati");
    expect(text).toContain("[TSK-001] Integrasi SSO, RBAC & Audit (DONE • 7.5 jam) [Tervalidasi Mentor]");
  });
});
