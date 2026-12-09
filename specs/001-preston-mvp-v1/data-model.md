# Data Model: PRESTON MVP v1

**Feature**: `001-preston-mvp-v1`  
**Database**: PostgreSQL 16 (Relational Integrity + JSONB)

## Entity-Relationship Overview

```mermaid
erDiagram
    users ||--o{ candidates : "mentors (mentor_id)"
    users ||--o| interns : "account (user_id)"
    users ||--o{ audit_events : "actor (actor_id)"
    program_tracks ||--o{ candidates : "track (track_id)"
    candidates ||--|| interviews : "has C1"
    interviews ||--o| offering_letters : "generates SO1"
    offering_letters ||--o| contracts : "generates PKWT/KONTRAK"
    contracts ||--o| interns : "activates"
    offering_letters ||--o{ document_signatures : "signed via"
    contracts ||--o{ document_signatures : "signed via"
    interns ||--o{ tasks : "Phase 2 hook"
```

---

## Core Enums

- **`Role`**: `HRD` | `HR_MANAGER` | `MENTOR` | `INTERN` | `ADMIN`
- **`InterviewDecision`**: `PENDING` | `DITERIMA` | `DITOLAK`
- **`DocumentStatus`**: `DRAFT` | `PENDING_APPROVAL` | `REVISION_NEEDED` | `APPROVED` | `LOCKED` | `PENDING_SIGNATURE_VERIFICATION` | `SIGNED`
- **`StorageProvider`**: `LOCAL` | `SHAREPOINT`
- **`SignatureProvider`**: `MANUAL` | `PRIVY`
- **`TrackCode`**: `GSI_REGULER` | `MBKM` | `KEMNAKER`
- **`AuditEventType`**: `INTERVIEW_DECIDED` | `OL_ISSUED` | `OL_APPROVED` | `OL_LOCKED` | `OL_SIGNED` | `CONTRACT_ISSUED` | `CONTRACT_APPROVED` | `CONTRACT_LOCKED` | `CONTRACT_SIGNED` | `SIGNATURE_UPLOADED` | `SIGNATURE_VERIFIED` | `DOCUMENT_REJECTED`
- **`AuditProcessStatus`**: `PENDING` | `PROCESSED` | `FAILED`

---

## Tables (MVP v1 Core)

### 1. `users`
Stores system accounts across all 5 roles, plus nullable Odoo/HRIS hook columns.
- `id`: `UUID` (PK)
- `email`: `VARCHAR(255)` (UNIQUE, NOT NULL)
- `full_name`: `VARCHAR(255)` (NOT NULL)
- `password_hash`: `VARCHAR(255)` (NOT NULL)
- `role`: `Role` (NOT NULL)
- `is_active`: `BOOLEAN` (DEFAULT `true`)
- `external_employee_id`: `VARCHAR(100)` (NULLABLE — Phase 2 hook)
- `odoo_uid`: `VARCHAR(100)` (NULLABLE — Phase 2 hook)
- `created_at`, `updated_at`: `TIMESTAMPTZ`

### 2. `program_tracks`
Policy & Compliance Router configuration. Seeded with `GSI_REGULER` active in v1; `MBKM` and `KEMNAKER` inactive until Phase 2.
- `id`: `UUID` (PK)
- `code`: `TrackCode` (UNIQUE, NOT NULL)
- `name`: `VARCHAR(150)` (NOT NULL)
- `is_active`: `BOOLEAN` (DEFAULT `false`; `true` for `GSI_REGULER`)
- `compliance_rules`: `JSONB` (NOT NULL)
  - Example: `{ "required_documents": ["KTP", "KTM", "CV", "MCU"], "requires_sks_conversion": false, "requires_learning_agreement": false, "max_duration_months": 6 }`
- `created_at`, `updated_at`: `TIMESTAMPTZ`

### 3. `candidates` (Single Data Entry)
Captured once by `HRD` and inherited downstream by `SO1` and `PKWT/KONTRAK`.
- `id`: `UUID` (PK)
- `full_name`: `VARCHAR(255)` (NOT NULL)
- `email`: `VARCHAR(255)` (UNIQUE, NOT NULL)
- `identity_number`: `VARCHAR(50)` (NOT NULL — NIK or NIM)
- `identity_type`: `VARCHAR(10)` (NOT NULL — `'NIK'` | `'NIM'`)
- `phone`: `VARCHAR(30)` (NOT NULL)
- `division`: `VARCHAR(120)` (NOT NULL)
- `mentor_id`: `UUID` (FK -> `users.id`, NOT NULL — must have role `MENTOR`)
- `track_id`: `UUID` (FK -> `program_tracks.id`, NOT NULL)
- `start_date`: `DATE` (NOT NULL)
- `end_date`: `DATE` (NOT NULL, check `end_date > start_date`)
- `compensation_amount`: `NUMERIC(14, 2)` (NOT NULL, check `>= 0`)
- `working_hours`: `VARCHAR(100)` (NOT NULL, e.g. `"08:00 - 17:00 WIB (Senin-Jumat)"`)
- `created_by`: `UUID` (FK -> `users.id`, NOT NULL)
- `created_at`, `updated_at`: `TIMESTAMPTZ`

### 4. `interviews` (`C1` — Interview Result & Gatekeeper)
- `id`: `UUID` (PK)
- `code`: `VARCHAR(30)` (UNIQUE, NOT NULL — e.g., `C1-2026-0001`)
- `candidate_id`: `UUID` (FK -> `candidates.id`, UNIQUE, NOT NULL)
- `decision`: `InterviewDecision` (DEFAULT `'PENDING'`, NOT NULL)
- `score`: `INTEGER` (NULLABLE, 0–100)
- `notes`: `TEXT` (NULLABLE)
- `decided_by`: `UUID` (FK -> `users.id`, NULLABLE)
- `decided_at`: `TIMESTAMPTZ` (NULLABLE)
- `created_at`, `updated_at`: `TIMESTAMPTZ`

### 5. `offering_letters` (`SO1`)
Linked 1:1 to `C1` (`interviews.id`). Only creatable when `C1.decision = 'DITERIMA'`.
- `id`: `UUID` (PK)
- `code`: `VARCHAR(30)` (UNIQUE, NOT NULL — e.g., `SO1-2026-0001`)
- `interview_id`: `UUID` (FK -> `interviews.id`, UNIQUE, NOT NULL)
- `status`: `DocumentStatus` (DEFAULT `'DRAFT'`, NOT NULL)
- `is_locked`: `BOOLEAN` (DEFAULT `false`, NOT NULL — `true` once `APPROVED`/`LOCKED`)
- `snapshot_data`: `JSONB` (NOT NULL — immutable snapshot of candidate/offer terms upon lock)
- `approval_notes`: `TEXT` (NULLABLE — mandatory when rejected to `REVISION_NEEDED`)
- `approved_by`: `UUID` (FK -> `users.id`, NULLABLE)
- `approved_at`: `TIMESTAMPTZ` (NULLABLE)
- `file_url`: `TEXT` (NULLABLE)
- `storage_provider`: `StorageProvider` (DEFAULT `'LOCAL'`, NOT NULL)
- `created_by`: `UUID` (FK -> `users.id`, NOT NULL)
- `created_at`, `updated_at`: `TIMESTAMPTZ`

### 6. `contracts` (`PKWT/KONTRAK`)
Linked 1:1 to `SO1` (`offering_letters.id`). Only creatable when `SO1.status = 'SIGNED'`.
- `id`: `UUID` (PK)
- `code`: `VARCHAR(30)` (UNIQUE, NOT NULL — e.g., `PKWT-2026-0001`)
- `offering_letter_id`: `UUID` (FK -> `offering_letters.id`, UNIQUE, NOT NULL)
- `status`: `DocumentStatus` (DEFAULT `'DRAFT'`, NOT NULL)
- `is_locked`: `BOOLEAN` (DEFAULT `false`, NOT NULL)
- `snapshot_data`: `JSONB` (NOT NULL — pulled from `C1` & `SO1`)
- `approval_notes`: `TEXT` (NULLABLE — mandatory on rejection)
- `approved_by`: `UUID` (FK -> `users.id`, NULLABLE)
- `approved_at`: `TIMESTAMPTZ` (NULLABLE)
- `start_date`: `DATE` (NOT NULL)
- `end_date`: `DATE` (NOT NULL)
- `file_url`: `TEXT` (NULLABLE)
- `storage_provider`: `StorageProvider` (DEFAULT `'LOCAL'`, NOT NULL)
- `created_by`: `UUID` (FK -> `users.id`, NOT NULL)
- `created_at`, `updated_at`: `TIMESTAMPTZ`

### 7. `document_signatures`
Supports both v1 `MANUAL` uploads and Phase 2 `PRIVY` e-signatures.
- `id`: `UUID` (PK)
- `document_type`: `VARCHAR(20)` (NOT NULL — `'OFFERING_LETTER'` | `'CONTRACT'`)
- `offering_letter_id`: `UUID` (FK -> `offering_letters.id`, NULLABLE)
- `contract_id`: `UUID` (FK -> `contracts.id`, NULLABLE)
- `provider`: `SignatureProvider` (DEFAULT `'MANUAL'`, NOT NULL)
- `external_ref_id`: `VARCHAR(255)` (NULLABLE — PrivyID ref in Phase 2)
- `signed_file_url`: `TEXT` (NOT NULL)
- `storage_provider`: `StorageProvider` (DEFAULT `'LOCAL'`, NOT NULL)
- `uploaded_by`: `UUID` (FK -> `users.id`, NOT NULL)
- `verified_by`: `UUID` (FK -> `users.id`, NULLABLE)
- `signed_at`: `TIMESTAMPTZ` (NOT NULL)
- `created_at`: `TIMESTAMPTZ`

### 8. `interns`
Created when `C1` is `DITERIMA` (linked to auto-provisioned `INTERN` user account) and activated upon `PKWT/KONTRAK` `SIGNED`.
- `id`: `UUID` (PK)
- `user_id`: `UUID` (FK -> `users.id`, UNIQUE, NOT NULL)
- `candidate_id`: `UUID` (FK -> `candidates.id`, UNIQUE, NOT NULL)
- `contract_id`: `UUID` (FK -> `contracts.id`, UNIQUE, NULLABLE)
- `mentor_id`: `UUID` (FK -> `users.id`, NOT NULL)
- `status`: `VARCHAR(30)` (DEFAULT `'ONBOARDING'` — `'ONBOARDING'` | `'ACTIVE'` | `'COMPLETED'` | `'TERMINATED'`)
- `external_employee_id`: `VARCHAR(100)` (NULLABLE — Phase 2 Odoo hook)
- `odoo_uid`: `VARCHAR(100)` (NULLABLE — Phase 2 Odoo hook)
- `final_archive_url`: `TEXT` (NULLABLE — v1 Knowledge Transfer Archive hook)
- `created_at`, `updated_at`: `TIMESTAMPTZ`

### 9. `audit_events` (Outbox Pattern)
- `id`: `UUID` (PK)
- `event_type`: `AuditEventType` (NOT NULL)
- `entity_type`: `VARCHAR(50)` (NOT NULL)
- `entity_id`: `UUID` (NOT NULL)
- `actor_id`: `UUID` (FK -> `users.id`, NOT NULL)
- `payload`: `JSONB` (NOT NULL)
- `process_status`: `AuditProcessStatus` (DEFAULT `'PENDING'`, NOT NULL)
- `processed_at`: `TIMESTAMPTZ` (NULLABLE)
- `created_at`: `TIMESTAMPTZ` (NOT NULL, indexed for outbox polling)

---

## Phase 2 Extension Hooks (Schema-Only / Decoupled)

### 10. `tasks` (Kanban Board Hook — No v1 UI)
- `id`: `UUID` (PK)
- `intern_id`: `UUID` (FK -> `interns.id`, NOT NULL)
- `title`: `VARCHAR(255)` (NOT NULL)
- `description`: `TEXT` (NULLABLE)
- `status`: `VARCHAR(30)` (DEFAULT `'TODO'`)
- `color_hex`: `VARCHAR(7)` (DEFAULT `'#3B82F6'`)
- `is_ad_hoc`: `BOOLEAN` (DEFAULT `false`, NOT NULL)
- `due_date`: `TIMESTAMPTZ` (NULLABLE)
- `created_at`, `updated_at`: `TIMESTAMPTZ`

### 11. `archives` (Knowledge Transfer Archive Hook — No v1 UI)
- `id`: `UUID` (PK)
- `entity_type`: `VARCHAR(50)` (NOT NULL)
- `entity_id`: `UUID` (NOT NULL)
- `file_path`: `TEXT` (NOT NULL)
- `tags`: `JSONB` (DEFAULT `'[]'`)
- `created_by`: `UUID` (FK -> `users.id`, NOT NULL)
- `created_at`: `TIMESTAMPTZ`

---

## Document State Machine (`SO1` & `PKWT/KONTRAK`)

```mermaid
stateDiagram-v2
    [*] --> DRAFT: HRD creates draft
    DRAFT --> PENDING_APPROVAL: HRD submits
    PENDING_APPROVAL --> REVISION_NEEDED: HR_MANAGER rejects (notes required)
    REVISION_NEEDED --> PENDING_APPROVAL: HRD edits & resubmits
    PENDING_APPROVAL --> LOCKED: HR_MANAGER approves (sets APPROVED + is_locked=true)
    LOCKED --> PENDING_SIGNATURE_VERIFICATION: INTERN uploads signed PDF (<=10MB)
    PENDING_SIGNATURE_VERIFICATION --> SIGNED: HRD confirms signature
    LOCKED --> SIGNED: HRD uploads signed PDF (<=10MB)
```
