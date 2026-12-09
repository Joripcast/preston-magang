import type { Prisma, Role } from "@prisma/client";
import { DomainError } from "@/lib/api-response";
import { getStorageAdapter } from "@/server/adapters/storage";
import { hashPassword } from "@/server/auth/jwt";
import { prisma } from "@/server/db/prisma";
import { AuditService } from "./audit.service";

export class AdminService {
  static async listUsers() {
    return prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        externalEmployeeId: true,
        odooUid: true,
        createdAt: true,
        internProfile: { select: { candidateId: true } },
      },
    });
  }

  static async listMentors() {
    return prisma.user.findMany({
      where: { role: "MENTOR", isActive: true },
      select: { id: true, fullName: true, email: true },
      orderBy: { fullName: "asc" },
    });
  }

  static async createUser(input: {
    email: string;
    fullName: string;
    password: string;
    role: Role;
  }) {
    const existing = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });
    if (existing) {
      throw new DomainError("DUPLICATE_EMAIL", "Email sudah digunakan", 409);
    }

    const passwordHash = await hashPassword(input.password);
    return prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        fullName: input.fullName.trim(),
        passwordHash,
        role: input.role,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  static async listTracks() {
    return prisma.programTrack.findMany({
      orderBy: { code: "asc" },
    });
  }

  static async updateTrack(
    id: string,
    input: { isActive?: boolean; complianceRules?: Prisma.InputJsonValue }
  ) {
    const track = await prisma.programTrack.findUnique({ where: { id } });
    if (!track) {
      throw new DomainError("NOT_FOUND", "Program track tidak ditemukan", 404);
    }

    return prisma.programTrack.update({
      where: { id },
      data: {
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.complianceRules !== undefined
          ? { complianceRules: input.complianceRules }
          : {}),
      },
    });
  }

  static async getAuditAndStorageStatus() {
    const [events, storageHealth] = await Promise.all([
      AuditService.listRecent(100),
      getStorageAdapter().healthCheck(),
    ]);
    return { events, storageHealth };
  }
}
