import type { Prisma } from "@prisma/client";

export type DocumentCodePrefix = "C1" | "SO1" | "PKWT";

export class CodeGeneratorService {
  static async nextCode(
    tx: Prisma.TransactionClient,
    prefix: DocumentCodePrefix,
    year = new Date().getFullYear()
  ): Promise<string> {
    const pattern = `${prefix}-${year}-`;

    let latestCode: string | null = null;
    if (prefix === "C1") {
      const latest = await tx.interview.findFirst({
        where: { code: { startsWith: pattern } },
        orderBy: { code: "desc" },
        select: { code: true },
      });
      latestCode = latest?.code ?? null;
    } else if (prefix === "SO1") {
      const latest = await tx.offeringLetter.findFirst({
        where: { code: { startsWith: pattern } },
        orderBy: { code: "desc" },
        select: { code: true },
      });
      latestCode = latest?.code ?? null;
    } else {
      const latest = await tx.contract.findFirst({
        where: { code: { startsWith: pattern } },
        orderBy: { code: "desc" },
        select: { code: true },
      });
      latestCode = latest?.code ?? null;
    }

    const lastSeq = latestCode
      ? parseInt(latestCode.slice(pattern.length), 10) || 0
      : 0;
    const nextSeq = String(lastSeq + 1).padStart(4, "0");
    return `${pattern}${nextSeq}`;
  }
}
