import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_DEV_SEED !== "true"
  ) {
    throw new Error(
      "Menolak menjalankan seed development (kata sandi Preston@2026!) pada NODE_ENV=production. Set ALLOW_DEV_SEED=true jika memang disengaja."
    );
  }

  const passwordHash = await bcrypt.hash("Preston@2026!", 10);

  const baseUsers = [
    {
      email: "admin@gsi.co.id",
      fullName: "IT Administrator GSI",
      role: "ADMIN" as const,
    },
    {
      email: "head.hc@gsi.co.id",
      fullName: "Budi Santoso (Head HC)",
      role: "HR_MANAGER" as const,
    },
    {
      email: "staff.hc@gsi.co.id",
      fullName: "Sari Wijaya (Staff HC)",
      role: "HRD" as const,
    },
    {
      email: "mentor.digital@gsi.co.id",
      fullName: "Andi Pratama (Tech Mentor)",
      role: "MENTOR" as const,
    },
    {
      email: "mentor.data@gsi.co.id",
      fullName: "Rina Kusuma (Data & AI Mentor)",
      role: "MENTOR" as const,
    },
    {
      email: "mentor.design@gsi.co.id",
      fullName: "Dimas Nugroho (Product & UI/UX Mentor)",
      role: "MENTOR" as const,
    },
    {
      email: "mentor.infra@gsi.co.id",
      fullName: "Hendra Wijaya (Cloud & Infra Mentor)",
      role: "MENTOR" as const,
    },
    {
      email: "employee.ops@gsi.co.id",
      fullName: "Rizal Hidayat (Staff Operasional)",
      role: "EMPLOYEE" as const,
    },
  ];

  const userMap: Record<string, string> = {};
  for (const u of baseUsers) {
    const saved = await prisma.user.upsert({
      where: { email: u.email },
      update: { fullName: u.fullName },
      create: {
        email: u.email,
        fullName: u.fullName,
        passwordHash,
        role: u.role,
        isActive: true,
      },
    });
    userMap[u.email] = saved.id;
  }

  const tracks = [
    {
      code: "GSI_REGULER" as const,
      name: "Program Magang Reguler PT GSI / YKBUT",
      isActive: true,
      complianceRules: {
        required_documents: ["KTP/KTM", "CV", "MCU"],
        requires_sks_conversion: false,
        requires_learning_agreement: false,
        max_duration_months: 6,
      },
    },
    {
      code: "MBKM" as const,
      name: "Merdeka Belajar Kampus Merdeka (Fase 2)",
      isActive: false,
      complianceRules: {
        required_documents: ["KTP", "KTM", "CV", "SPTJM", "LEARNING_AGREEMENT"],
        requires_sks_conversion: true,
        sks_conversion_credits: 20,
        requires_learning_agreement: true,
        max_duration_months: 6,
      },
    },
    {
      code: "KEMNAKER" as const,
      name: "Pemagangan Dalam Negeri Kemnaker (Fase 2)",
      isActive: false,
      complianceRules: {
        required_documents: ["KTP", "IJAZAH", "CV", "MCU"],
        requires_sks_conversion: false,
        requires_learning_agreement: false,
        max_duration_months: 12,
      },
    },
  ];

  let gsiTrackId = "";
  for (const t of tracks) {
    const saved = await prisma.programTrack.upsert({
      where: { code: t.code },
      update: {},
      create: t,
    });
    if (t.code === "GSI_REGULER") gsiTrackId = saved.id;
  }

  const hrdId = userMap["staff.hc@gsi.co.id"];
  const mgrId = userMap["head.hc@gsi.co.id"];

  const now = new Date();
  const addDays = (days: number) =>
    new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  const isoDate = (d: Date) => d.toISOString().slice(0, 10);

  const scenarios = [
    {
      c1: "C1-2026-0101",
      so1: "SO1-2026-0101",
      pkwt: "PKWT-2026-0101",
      fullName: "Aulia Rahmawati",
      email: "aulia.rahmawati@itb.ac.id",
      idNum: "13521044",
      idType: "NIM",
      phone: "081234561001",
      division: "Digital Solution — Frontend",
      mentorEmail: "mentor.digital@gsi.co.id",
      startDate: addDays(-78),
      endDate: addDays(12), // triggers <=30 days Early Warning
      comp: 3200000,
      decision: "DITERIMA" as const,
      score: 94,
      olStatus: "SIGNED" as const,
      pkwtStatus: "SIGNED" as const,
      archiveUrl: "https://drive.gsi.co.id/kt/aulia-rahmawati-frontend",
    },
    {
      c1: "C1-2026-0102",
      so1: "SO1-2026-0102",
      pkwt: "PKWT-2026-0102",
      fullName: "Bagas Prakoso",
      email: "bagas.prakoso@ui.ac.id",
      idNum: "2106751120",
      idType: "NIM",
      phone: "081234561002",
      division: "Data & AI Analytics",
      mentorEmail: "mentor.data@gsi.co.id",
      startDate: addDays(-66),
      endDate: addDays(24), // triggers <=30 days Early Warning
      comp: 3500000,
      decision: "DITERIMA" as const,
      score: 91,
      olStatus: "SIGNED" as const,
      pkwtStatus: "SIGNED" as const,
      archiveUrl: null,
    },
    {
      c1: "C1-2026-0103",
      so1: "SO1-2026-0103",
      pkwt: "PKWT-2026-0103",
      fullName: "Citra Lestari",
      email: "citra.lestari@ugm.ac.id",
      idNum: "21/478291/PA/20711",
      idType: "NIM",
      phone: "081234561003",
      division: "Product & UI/UX Design",
      mentorEmail: "mentor.design@gsi.co.id",
      startDate: addDays(5),
      endDate: addDays(95),
      comp: 2800000,
      decision: "DITERIMA" as const,
      score: 89,
      olStatus: "SIGNED" as const,
      pkwtStatus: "LOCKED" as const,
      archiveUrl: null,
    },
    {
      c1: "C1-2026-0104",
      so1: "SO1-2026-0104",
      pkwt: "PKWT-2026-0104",
      fullName: "Daffa Kurniawan",
      email: "daffa.kurniawan@its.ac.id",
      idNum: "5025211088",
      idType: "NIM",
      phone: "081234561004",
      division: "Infrastructure & Cloud",
      mentorEmail: "mentor.infra@gsi.co.id",
      startDate: addDays(10),
      endDate: addDays(100),
      comp: 3100000,
      decision: "DITERIMA" as const,
      score: 87,
      olStatus: "SIGNED" as const,
      pkwtStatus: "PENDING_APPROVAL" as const,
      archiveUrl: null,
    },
    {
      c1: "C1-2026-0105",
      so1: "SO1-2026-0105",
      pkwt: null,
      fullName: "Elena Sari",
      email: "elena.sari@binus.ac.id",
      idNum: "2501988123",
      idType: "NIM",
      phone: "081234561005",
      division: "Digital Solution — QA Automation",
      mentorEmail: "mentor.digital@gsi.co.id",
      startDate: addDays(14),
      endDate: addDays(104),
      comp: 2750000,
      decision: "DITERIMA" as const,
      score: 86,
      olStatus: "PENDING_SIGNATURE_VERIFICATION" as const,
      pkwtStatus: null,
      archiveUrl: null,
    },
    {
      c1: "C1-2026-0106",
      so1: "SO1-2026-0106",
      pkwt: null,
      fullName: "Fajar Ramadhan",
      email: "fajar.ramadhan@telkomuniversity.ac.id",
      idNum: "1301213456",
      idType: "NIM",
      phone: "081234561006",
      division: "Data & AI Analytics",
      mentorEmail: "mentor.data@gsi.co.id",
      startDate: addDays(15),
      endDate: addDays(105),
      comp: 2900000,
      decision: "DITERIMA" as const,
      score: 84,
      olStatus: "REVISION_NEEDED" as const,
      olNotes: "Mohon sesuaikan nominal uang saku dengan standar grade D3/S1.",
      pkwtStatus: null,
      archiveUrl: null,
    },
    {
      c1: "C1-2026-0107",
      so1: "SO1-2026-0107",
      pkwt: null,
      fullName: "Gita Permata",
      email: "gita.permata@unpad.ac.id",
      idNum: "3273014502020004",
      idType: "NIK",
      phone: "081234561007",
      division: "Product & UI/UX Design",
      mentorEmail: "mentor.design@gsi.co.id",
      startDate: addDays(20),
      endDate: addDays(110),
      comp: 2650000,
      decision: "DITERIMA" as const,
      score: 85,
      olStatus: "DRAFT" as const,
      pkwtStatus: null,
      archiveUrl: null,
    },
    {
      c1: "C1-2026-0108",
      so1: null,
      pkwt: null,
      fullName: "Hafiz Maulana",
      email: "hafiz.maulana@undip.ac.id",
      idNum: "24060121130077",
      idType: "NIM",
      phone: "081234561008",
      division: "Digital Solution — Backend",
      mentorEmail: "mentor.digital@gsi.co.id",
      startDate: addDays(21),
      endDate: addDays(111),
      comp: 3000000,
      decision: "DITERIMA" as const,
      score: 90,
      olStatus: null,
      pkwtStatus: null,
      archiveUrl: null,
    },
    {
      c1: "C1-2026-0109",
      so1: null,
      pkwt: null,
      fullName: "Intan Maharani",
      email: "intan.maharani@polban.ac.id",
      idNum: "211524019",
      idType: "NIM",
      phone: "081234561009",
      division: "Infrastructure & Cloud",
      mentorEmail: "mentor.infra@gsi.co.id",
      startDate: addDays(25),
      endDate: addDays(115),
      comp: 2500000,
      decision: "DITOLAK" as const,
      score: 58,
      olStatus: null,
      pkwtStatus: null,
      archiveUrl: null,
    },
    {
      c1: "C1-2026-0110",
      so1: null,
      pkwt: null,
      fullName: "Joko Santoso",
      email: "joko.santoso@ub.ac.id",
      idNum: "215150200111033",
      idType: "NIM",
      phone: "081234561010",
      division: "Digital Solution — Mobile",
      mentorEmail: "mentor.digital@gsi.co.id",
      startDate: addDays(30),
      endDate: addDays(120),
      comp: 2950000,
      decision: "PENDING" as const,
      score: null,
      olStatus: null,
      pkwtStatus: null,
      archiveUrl: null,
    },
  ];

  for (const s of scenarios) {
    const mentorId = userMap[s.mentorEmail];
    const mentorName =
      baseUsers.find((u) => u.email === s.mentorEmail)?.fullName ?? "Mentor";

    const candidate = await prisma.candidate.upsert({
      where: { email: s.email },
      update: {},
      create: {
        fullName: s.fullName,
        email: s.email,
        identityNumber: s.idNum,
        identityType: s.idType,
        phone: s.phone,
        division: s.division,
        mentorId,
        trackId: gsiTrackId,
        startDate: s.startDate,
        endDate: s.endDate,
        compensationAmount: s.comp,
        workingHours: "08:00 - 17:00 WIB (Senin-Jumat)",
        createdBy: hrdId,
      },
    });

    const interview = await prisma.interview.upsert({
      where: { candidateId: candidate.id },
      update: {},
      create: {
        code: s.c1,
        candidateId: candidate.id,
        decision: s.decision,
        score: s.score,
        notes:
          s.decision === "DITERIMA"
            ? "Memenuhi standar kompetensi teknis & kolaborasi GSI"
            : s.decision === "DITOLAK"
              ? "Belum memenuhi standar teknis posisi yang dilamar"
              : null,
        decidedBy: s.decision !== "PENDING" ? hrdId : null,
        decidedAt: s.decision !== "PENDING" ? addDays(-5) : null,
      },
    });

    let internUserId: string | null = null;
    if (s.decision === "DITERIMA") {
      const internUser = await prisma.user.upsert({
        where: { email: s.email },
        update: {},
        create: {
          email: s.email,
          fullName: s.fullName,
          passwordHash,
          role: "INTERN",
          isActive: true,
        },
      });
      internUserId = internUser.id;

      await prisma.intern.upsert({
        where: { candidateId: candidate.id },
        update: {},
        create: {
          userId: internUser.id,
          candidateId: candidate.id,
          mentorId,
          status: s.pkwtStatus === "SIGNED" ? "ACTIVE" : "ONBOARDING",
          finalArchiveUrl: s.archiveUrl,
        },
      });
    }

    if (s.so1 && s.olStatus) {
      const olStatusStr = s.olStatus as string;
      const olLocked =
        olStatusStr === "LOCKED" ||
        olStatusStr === "PENDING_SIGNATURE_VERIFICATION" ||
        olStatusStr === "SIGNED";

      const snapshot = {
        candidateName: s.fullName,
        candidateEmail: s.email,
        identityNumber: s.idNum,
        identityType: s.idType,
        division: s.division,
        mentorName,
        trackCode: "GSI_REGULER",
        startDate: isoDate(s.startDate),
        endDate: isoDate(s.endDate),
        compensationAmount: s.comp,
        workingHours: "08:00 - 17:00 WIB (Senin-Jumat)",
        customNotes: null,
      };

      const ol = await prisma.offeringLetter.upsert({
        where: { code: s.so1 },
        update: {},
        create: {
          code: s.so1,
          interviewId: interview.id,
          status: s.olStatus,
          isLocked: olLocked,
          snapshotData: snapshot,
          approvalNotes: s.olNotes ?? null,
          approvedBy: olLocked ? mgrId : null,
          approvedAt: olLocked ? addDays(-3) : null,
          fileUrl: olLocked ? `/storage/2026/11/${s.so1}.pdf` : null,
          storageProvider: "LOCAL",
          createdBy: hrdId,
        },
      });

      if (s.pkwt && s.pkwtStatus) {
        const pkwtLocked =
          s.pkwtStatus === "LOCKED" || s.pkwtStatus === "SIGNED";

        const contract = await prisma.contract.upsert({
          where: { code: s.pkwt },
          update: {},
          create: {
            code: s.pkwt,
            offeringLetterId: ol.id,
            status: s.pkwtStatus,
            isLocked: pkwtLocked,
            snapshotData: snapshot,
            approvedBy: pkwtLocked ? mgrId : null,
            approvedAt: pkwtLocked ? addDays(-2) : null,
            startDate: s.startDate,
            endDate: s.endDate,
            fileUrl: pkwtLocked ? `/storage/2026/11/${s.pkwt}.pdf` : null,
            storageProvider: "LOCAL",
            createdBy: hrdId,
          },
        });

        if (s.pkwtStatus === "SIGNED" && internUserId) {
          await prisma.intern.updateMany({
            where: { candidateId: candidate.id },
            data: { contractId: contract.id, status: "ACTIVE" },
          });
        }
      }
    }
  }

  // Seed Kanban Tasks (002-preston-kanban-tasks) if none exist
  const existingTasks = await prisma.task.count();
  if (existingTasks === 0) {
    const auliaIntern = await prisma.intern.findFirst({
      where: { user: { email: "aulia.rahmawati@itb.ac.id" } },
    });
    const bagasIntern = await prisma.intern.findFirst({
      where: { user: { email: "bagas.prakoso@ui.ac.id" } },
    });
    const empId = userMap["employee.ops@gsi.co.id"];

    if (auliaIntern && bagasIntern && empId) {
      await prisma.task.createMany({
        data: [
          {
            code: "TSK-2026-0001",
            internId: auliaIntern.id,
            mentorId: auliaIntern.mentorId,
            createdBy: auliaIntern.mentorId,
            title: "Integrasi Komponen Tabel Analitik HC",
            description:
              "Bangun komponen tabel responsif dengan filter status dan mode cetak hemat tinta.",
            category: "Frontend",
            status: "IN_PROGRESS",
            priority: "HIGH",
            colorHex: "#007BC8",
            isAdHoc: false,
            dueDate: addDays(4),
            estimatedHours: 12,
            actualHours: 6.5,
          },
          {
            code: "TSK-2026-0002",
            internId: auliaIntern.id,
            mentorId: auliaIntern.mentorId,
            createdBy: auliaIntern.mentorId,
            title: "Audit Aksesibilitas Kontras Warna WCAG",
            description:
              "Pastikan seluruh badge HEX terbaca jelas di Light Mode dan Night-Comfort Dark Mode.",
            category: "UI/UX",
            status: "TODO",
            priority: "MEDIUM",
            colorHex: "#0D9488",
            isAdHoc: false,
            dueDate: addDays(7),
            estimatedHours: 6,
          },
          {
            code: "TSK-2026-0003",
            internId: auliaIntern.id,
            mentorId: auliaIntern.mentorId,
            createdBy: empId,
            title: "Ekspor Rekap Harian Operasional Fleet (Ad-Hoc)",
            description:
              "Permintaan lintas divisi Operasional untuk membantu merapikan template ekspor CSV mingguan.",
            category: "Cross-Div",
            status: "PENDING_VALIDATION",
            priority: "URGENT",
            colorHex: "#F68400",
            isAdHoc: true,
            dueDate: addDays(2),
            estimatedHours: 4,
          },
          {
            code: "TSK-2026-0004",
            internId: bagasIntern.id,
            mentorId: bagasIntern.mentorId,
            createdBy: bagasIntern.mentorId,
            title: "Pipeline Pembersihan Data SLA Rekrutmen",
            description:
              "Validasi metrik turnaround time antara entri C1 dan penguncian kontrak PKWT.",
            category: "Data & AI",
            status: "IN_REVIEW",
            priority: "HIGH",
            colorHex: "#7C3AED",
            isAdHoc: false,
            dueDate: addDays(3),
            estimatedHours: 10,
            actualHours: 9.5,
            progressNotes: "Query agregasi sudah selesai dan diuji di staging.",
          },
          {
            code: "TSK-2026-0005",
            internId: bagasIntern.id,
            mentorId: bagasIntern.mentorId,
            createdBy: empId,
            title: "Visualisasi Tren Kehadiran Shift Lapangan (Ad-Hoc)",
            description:
              "Bantuan penyusunan grafik tren bulanan untuk rapat evaluasi operasional.",
            category: "Cross-Div",
            status: "DONE",
            priority: "LOW",
            colorHex: "#16A34A",
            isAdHoc: true,
            validatedBy: bagasIntern.mentorId,
            validatedAt: addDays(-3),
            dueDate: addDays(-1),
            estimatedHours: 5,
            actualHours: 5,
          },
        ],
      });
    }
  }

  // Ensure audit_events has sample outbox entries if empty
  const existingEvents = await prisma.auditEvent.count();
  if (existingEvents === 0) {
    await prisma.auditEvent.create({
      data: {
        eventType: "CONTRACT_SIGNED",
        entityType: "CONTRACT",
        entityId: hrdId,
        actorId: hrdId,
        payload: { seeded: true, code: "PKWT-2026-0001" },
        processStatus: "PENDING",
      },
    });
  }

  console.log("PRESTON varied seed data completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
