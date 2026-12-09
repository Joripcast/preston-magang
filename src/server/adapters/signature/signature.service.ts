export type SignatureProviderType = "MANUAL" | "PRIVY";

export interface UploadSignedPdfInput {
  documentType: "OFFERING_LETTER" | "CONTRACT";
  documentId: string;
  actorId: string;
  actorRole: "HRD" | "INTERN";
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}

export interface SignatureResult {
  signatureId: string;
  provider: SignatureProviderType;
  externalRefId: string | null;
  signedFileUrl: string;
  resultingStatus: "SIGNED" | "PENDING_SIGNATURE_VERIFICATION";
  signedAt: Date;
}

export interface SignatureService {
  submitManualSignature(input: UploadSignedPdfInput): Promise<SignatureResult>;
  verifyPendingSignature(
    documentType: "OFFERING_LETTER" | "CONTRACT",
    documentId: string,
    verifierId: string
  ): Promise<void>;
}
