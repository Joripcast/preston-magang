import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { describe, expect, it, afterEach } from "vitest";
import {
  LocalStorageAdapter,
  getStorageAdapter,
  setStorageAdapterForTest,
  type StorageAdapter,
} from "@/server/adapters/storage";
import { validateSignedPdfBuffer } from "@/server/adapters/signature/manual-signature.service";
import { DomainError } from "@/lib/api-response";

describe("StorageAdapter & Signed PDF Validation", () => {
  const tempRoot = path.join(os.tmpdir(), "preston-storage-test");

  afterEach(async () => {
    setStorageAdapterForTest(null);
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("LocalStorageAdapter saves PDF deterministically at /{year}/{month}/{code}.pdf", async () => {
    const adapter = new LocalStorageAdapter(tempRoot);
    const samplePdf = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF");

    const res = await adapter.savePdf({
      year: 2026,
      month: 11,
      documentCode: "PKWT-2026-0001",
      buffer: samplePdf,
    });

    expect(res.provider).toBe("LOCAL");
    expect(res.fileUrl).toBe("/storage/2026/11/PKWT-2026-0001.pdf");
    const readBack = await adapter.getPdfBuffer(res.fileUrl);
    expect(readBack.equals(samplePdf)).toBe(true);
  });

  it("supports swapping StorageAdapter with a mock/SharePoint stub without changing callers", async () => {
    const mockAdapter: StorageAdapter = {
      provider: "SHAREPOINT",
      async savePdf(input) {
        return {
          fileUrl: `https://gsi.sharepoint.com/sites/preston/${input.year}/${input.month}/${input.documentCode}.pdf`,
          provider: "SHAREPOINT",
          bytesWritten: input.buffer.byteLength,
        };
      },
      async getPdfBuffer() {
        return Buffer.from("%PDF-1.4 mock");
      },
      async deletePdf() {},
      async healthCheck() {
        return { ok: true, provider: "SHAREPOINT" };
      },
    };

    setStorageAdapterForTest(mockAdapter);
    const active = getStorageAdapter();
    const res = await active.savePdf({
      year: 2026,
      month: 11,
      documentCode: "SO1-2026-0009",
      buffer: Buffer.from("%PDF-1.4 test"),
    });

    expect(res.provider).toBe("SHAREPOINT");
    expect(res.fileUrl).toContain("gsi.sharepoint.com");
  });

  it("rejects non-PDF MIME types, missing %PDF- header, and files > 10MB", () => {
    expect(() =>
      validateSignedPdfBuffer("image/png", Buffer.from("%PDF-1.4"))
    ).toThrowError(DomainError);

    expect(() =>
      validateSignedPdfBuffer("application/pdf", Buffer.from("NOT_A_PDF"))
    ).toThrowError(/header PDF/);

    const oversized = Buffer.alloc(10 * 1024 * 1024 + 1, 0x25);
    oversized.write("%PDF-", 0, "ascii");
    expect(() =>
      validateSignedPdfBuffer("application/pdf", oversized)
    ).toThrowError(/10 MB/);

    expect(() =>
      validateSignedPdfBuffer("application/pdf", Buffer.from("%PDF-1.4 valid"))
    ).not.toThrow();
  });
});
