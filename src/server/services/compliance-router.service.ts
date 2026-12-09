import { DomainError } from "@/lib/api-response";
import { prisma } from "@/server/db/prisma";

export interface ComplianceRules {
  required_documents?: string[];
  requires_sks_conversion?: boolean;
  requires_learning_agreement?: boolean;
  max_duration_months?: number;
}

export interface TrackChecklist {
  code: string;
  requiredDocuments: string[];
  requiresSksConversion: boolean;
  requiresLearningAgreement: boolean;
  maxDurationMonths: number;
}

const DEFAULT_CHECKLISTS: Record<string, Omit<TrackChecklist, "code">> = {
  GSI_REGULER: {
    requiredDocuments: ["KTP", "CV", "Offering Letter", "Kontrak Magang"],
    requiresSksConversion: false,
    requiresLearningAgreement: false,
    maxDurationMonths: 6,
  },
  MBKM: {
    requiredDocuments: [
      "KTP/KTM",
      "Learning Agreement (Kemendiktisaintek)",
      "Surat Pengantar Kampus",
      "Offering Letter",
      "Kontrak Magang",
    ],
    requiresSksConversion: true,
    requiresLearningAgreement: true,
    maxDurationMonths: 6,
  },
  KEMNAKER: {
    requiredDocuments: [
      "KTP",
      "Perjanjian Pemagangan Kemnaker",
      "Sertifikat Kepesertaan",
      "Kontrak Magang",
    ],
    requiresSksConversion: false,
    requiresLearningAgreement: false,
    maxDurationMonths: 12,
  },
};

export class ComplianceRouterService {
  static getTrackChecklist(
    trackCode: string,
    rules?: ComplianceRules | null
  ): TrackChecklist {
    const defaults =
      DEFAULT_CHECKLISTS[trackCode] ?? DEFAULT_CHECKLISTS.GSI_REGULER;
    return {
      code: trackCode,
      requiredDocuments:
        rules?.required_documents ?? defaults.requiredDocuments,
      requiresSksConversion:
        rules?.requires_sks_conversion ?? defaults.requiresSksConversion,
      requiresLearningAgreement:
        rules?.requires_learning_agreement ?? defaults.requiresLearningAgreement,
      maxDurationMonths:
        rules?.max_duration_months ?? defaults.maxDurationMonths,
    };
  }

  static async validateTrackForCandidate(
    trackId: string,
    startDate: Date,
    endDate: Date
  ) {
    const track = await prisma.programTrack.findUnique({
      where: { id: trackId },
    });

    if (!track) {
      throw new DomainError("NOT_FOUND", "Program track not found", 404);
    }

    if (!track.isActive) {
      throw new DomainError(
        "TRACK_INACTIVE",
        `Jalur program ${track.code} belum aktif pada versi ini`,
        422
      );
    }

    if (endDate.getTime() <= startDate.getTime()) {
      throw new DomainError(
        "INVALID_DATE_RANGE",
        "Tanggal selesai magang harus lebih besar dari tanggal mulai",
        400
      );
    }

    const rules = (track.complianceRules ?? {}) as ComplianceRules;
    const checklist = this.getTrackChecklist(track.code, rules);
    const diffMs = endDate.getTime() - startDate.getTime();
    const approxMonths = diffMs / (1000 * 60 * 60 * 24 * 30.44);

    if (approxMonths > checklist.maxDurationMonths + 0.25) {
      throw new DomainError(
        "COMPLIANCE_DURATION_EXCEEDED",
        `Durasi magang melebihi batas maksimal ${checklist.maxDurationMonths} bulan untuk jalur ${track.code}`,
        422
      );
    }

    return track;
  }
}
