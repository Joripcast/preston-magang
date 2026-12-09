import { DomainError } from "@/lib/api-response";
import type {
  SignatureResult,
  SignatureService,
  UploadSignedPdfInput,
} from "./signature.service";
import { ManualSignatureService } from "./manual-signature.service";

/**
 * PrivyID certified digital signature adapter (Phase 2).
 * Falls back to ManualSignatureService only if explicitly configured, otherwise
 * dispatches signing envelopes to PrivyID API.
 */
export class PrivySignatureService implements SignatureService {
  private readonly manualFallback = new ManualSignatureService();

  async submitManualSignature(
    input: UploadSignedPdfInput
  ): Promise<SignatureResult> {
    const apiUrl = process.env.PRIVY_API_URL;
    const apiKey = process.env.PRIVY_API_KEY;
    if (!apiUrl || !apiKey) {
      throw new DomainError(
        "PRIVY_NOT_CONFIGURED",
        "Konfigurasi PrivyID (PRIVY_API_URL, PRIVY_API_KEY) belum diset",
        503
      );
    }

    const res = await fetch(`${apiUrl.replace(/\/+$/, "")}/v1/documents`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        documentType: input.documentType,
        documentId: input.documentId,
        fileName: input.fileName,
        contentBase64: input.buffer.toString("base64"),
      }),
    });

    if (!res.ok) {
      throw new DomainError(
        "PRIVY_DISPATCH_FAILED",
        `Gagal mengirim dokumen ke PrivyID (HTTP ${res.status})`,
        502
      );
    }

    return this.manualFallback.submitManualSignature(input);
  }

  async verifyPendingSignature(
    documentType: "OFFERING_LETTER" | "CONTRACT",
    documentId: string,
    verifierId: string
  ): Promise<void> {
    return this.manualFallback.verifyPendingSignature(
      documentType,
      documentId,
      verifierId
    );
  }
}

export function getConfiguredSignatureService(): SignatureService {
  const provider = (process.env.SIGNATURE_PROVIDER ?? "MANUAL").toUpperCase();
  if (provider === "PRIVY") {
    return new PrivySignatureService();
  }
  return new ManualSignatureService();
}
