# Service & Adapter Contracts (Future-Proofing)

**Feature**: `001-preston-mvp-v1`  
**Purpose**: Define strict TypeScript interfaces separating core domain logic from storage, signature, and notification implementations (Constitution Principle II).

## 1. `StorageAdapter`

```typescript
export type StorageProviderType = 'LOCAL' | 'SHAREPOINT';

export interface SavePdfInput {
  year: number;
  month: number; // 1-12
  documentCode: string; // e.g., "PKWT-2026-0001" or "SO1-2026-0001-signed"
  buffer: Buffer;
}

export interface StoredFileResult {
  fileUrl: string; // e.g., "/storage/2026/11/PKWT-2026-0001.pdf"
  provider: StorageProviderType;
  bytesWritten: number;
}

export interface StorageAdapter {
  readonly provider: StorageProviderType;
  savePdf(input: SavePdfInput): Promise<StoredFileResult>;
  getPdfStream(fileUrl: string): Promise<NodeJS.ReadableStream>;
  deletePdf(fileUrl: string): Promise<void>;
  healthCheck(): Promise<{ ok: boolean; provider: StorageProviderType; details?: string }>;
}
```

- **v1 Implementation**: `LocalStorageAdapter` writes deterministically to `<STORAGE_ROOT>/{year}/{month:02d}/{documentCode}.pdf`.
- **Phase 2 Implementation**: `SharePointStorageAdapter` uploads via Microsoft Graph API using the same interface.

## 2. `SignatureService`

```typescript
export type SignatureProviderType = 'MANUAL' | 'PRIVY';

export interface UploadSignedPdfInput {
  documentType: 'OFFERING_LETTER' | 'CONTRACT';
  documentId: string;
  actorId: string;
  actorRole: 'HRD' | 'INTERN';
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}

export interface SignatureResult {
  signatureId: string;
  provider: SignatureProviderType;
  externalRefId: string | null;
  signedFileUrl: string;
  resultingStatus: 'SIGNED' | 'PENDING_SIGNATURE_VERIFICATION';
  signedAt: Date;
}

export interface SignatureService {
  submitManualSignature(input: UploadSignedPdfInput): Promise<SignatureResult>;
  verifyPendingSignature(documentType: 'OFFERING_LETTER' | 'CONTRACT', documentId: string, verifierId: string): Promise<void>;
}
```

## 3. `NotificationService`

```typescript
export interface NotificationPayload {
  recipientEmail: string;
  eventType: string;
  subject: string;
  metadata: Record<string, unknown>;
}

export interface NotificationService {
  notify(payload: NotificationPayload): Promise<void>;
}
```

- **v1 Implementation**: `NoopAuditNotificationService` logs notification intents to structured logs / `audit_events` without external SMTP/email dependencies.
- **Phase 2 Implementation**: `EmailOrTeamsNotificationService`.
