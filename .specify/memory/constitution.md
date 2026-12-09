<!--
Sync Impact Report
- Version change: template -> 1.0.0
- Modified principles: Replaced template placeholders with PRESTON's 6 core architectural and governance principles.
- Added sections: Technology Stack & Architectural Constraints; Scope Governance & Phase Boundaries; Governance.
- Removed sections: None.
- Follow-up TODOs: None.
-->

# PRESTON Constitution

**Project**: PRESTON (Pusat Rekrutmen, E-Dokumen, Sistem Tugas, dan Otomasi Nirkertas)  
**Organization**: PT Global Service Indonesia (GSI - Digital Solution / HRD)

## Core Principles

### I. Standalone-First, Future-Proof Architecture
PRESTON v1 MUST operate as a fully standalone web application with zero runtime dependency on external third-party APIs so PT GSI can go-live immediately. Simultaneously, all backend modules, database schemas, and service boundaries MUST be designed to support Phase 2 integrations—Microsoft SharePoint (Graph API), PrivyID (E-Signature), Odoo (Attendance API), external portals (MBKM/Kemnaker), Kanban Board, and Knowledge Transfer Archive—without rewriting core business logic.

### II. Separation of Core & Integration Layer (Adapter Pattern)
Controllers MUST remain thin and MUST NOT contain file storage, digital signature, or notification delivery logic. Every externalizable capability MUST be abstracted behind dedicated service/adapter interfaces (`StorageAdapter`, `SignatureService`, `NotificationService`). In v1, `LocalStorageAdapter` MUST store PDF artifacts deterministically (`/storage/{tahun}/{bulan}/{kode_kontrak}.pdf`) while persisting both `file_url` and `storage_provider` (`LOCAL` | `SHAREPOINT`) in the database so Phase 2 migration requires only an adapter swap.

### III. Event-Driven Auditability (Outbox Pattern)
Every critical document and recruitment state transition (including `INTERVIEW_DECIDED`, `OL_ISSUED`, `CONTRACT_APPROVED`, `CONTRACT_LOCKED`, `CONTRACT_SIGNED`) MUST be atomically recorded in an `audit_events` outbox table containing `actor_id`, timestamp, structured `JSONB` payload, and processing status. Future integration workers will subscribe to this table without altering core domain workflows.

### IV. Strict Document Immutability & RBAC Enforcement
Document integrity after approval is non-negotiable. Once an Offering Letter or Contract reaches `APPROVED` / `LOCKED` status, all edit operations (`PUT`/`PATCH`) MUST be rejected at the backend/API level with HTTP `403 Forbidden` or `409 Conflict` regardless of caller role—never enforced solely in the UI. Role-Based Access Control (`HRD`, `HR_MANAGER`, `MENTOR`, `INTERN`, `ADMIN`) MUST be enforced server-side on every endpoint and resource.

### V. Single Data Entry & Relational Integrity
Candidate and internship data MUST be captured once and propagated automatically across structured relational document codes: `C1` (Interview Result) -> `SO1` (Offering Letter) -> `PKWT/KONTRAK` (Final Contract). Gatekeeper rules MUST be enforced strictly: only candidates with an absolute interview decision of `DITERIMA` may progress to Offering Letter and MCU workflows.

### VI. Automated Verification & Test Discipline
Core business invariants MUST be backed by automated unit and integration tests prior to release. Mandatory test coverage includes: (1) relational code progression `C1` -> `SO1` -> `Kontrak`, (2) strict post-approval document lock enforcement across all roles, (3) RBAC permission boundaries, and (4) `StorageAdapter` substitution/mocking.

## Technology Stack & Architectural Constraints

- **Backend**: Node.js REST API-First architecture with JWT authentication and standardized JSON response envelopes, serving as PT GSI's Single Source of Truth for recruitment and internship records.
- **Database**: PostgreSQL enforcing relational foreign-key integrity and leveraging `JSONB` for extensible rule/event payloads (`compliance_rules`, `audit_events` metadata).
- **Document Output & Print Accessibility**: Built-in PDF generation for Offering Letters, Contracts, and Summary Reports, paired with `@media print` stylesheets and an ink-saving black-and-white ("polosan") print mode.
- **Future-Proof Schema Hooks (v1 Nullable/Extensible)**:
  - `users` and `interns` MUST include nullable `external_employee_id` / `odoo_uid` columns for future Odoo sync.
  - `program_tracks` MUST support `code` (`GSI_REGULER`, `MBKM`, `KEMNAKER`) and `compliance_rules` (`JSONB`) so new tracks require configuration rather than code rewrites.
  - `document_signatures` MUST support `provider` (`MANUAL` | `PRIVY`), nullable `external_ref_id`, `signed_file_url`, and `signed_at`.

## Scope Governance & Phase Boundaries

- **MVP v1 Scope**: Standalone recruitment & internship document automation, `GSI_REGULER` compliance track, tiered approval & document lock, manual PDF download/signed-upload flow, internal HRD/Manager analytics dashboard, and full RBAC.
- **Cut-Down Features in v1 UI (Schema & Modular Hooks Only)**:
  - **Kanban Board & Cross-Task Delegation**: No full UI in v1; contract/routing modules MUST remain decoupled, and a separate `tasks` schema design (linked via `intern_id`, supporting HEX color attributes and `is_ad_hoc` flag) MUST be prepared as an independent extension.
  - **Knowledge Transfer Archive**: In v1, expose only an optional `final_archive_url` field on completed intern profiles; prepare a generic `archives` schema (`entity_type`, `file_path`, `tags`) for Phase 2.
  - **Odoo Attendance Correlation**: Do NOT build attendance correlation charts in v1 UI.

## Governance

- This Constitution supersedes ad-hoc implementation decisions across all PRESTON specifications, plans, and code reviews.
- Amendments require documented rationale, impact review on Phase 2 compatibility, and an incremented semantic version (`MAJOR.MINOR.PATCH`).
- Every feature specification (`/speckit-specify`), implementation plan (`/speckit-plan`), and pull request MUST verify compliance with Principles I–VI.

**Version**: 1.0.0 | **Ratified**: 2026-11-29 | **Last Amended**: 2026-11-29
