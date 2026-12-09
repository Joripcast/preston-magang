# Feature Specification: PRESTON MVP v1 — Standalone Recruitment & Paperless E-Document System

**Feature Branch**: `001-preston-mvp-v1`  
**Created**: 2026-11-29  
**Status**: Draft  
**Organization**: PT Global Service Indonesia (GSI - Digital Solution / HRD)  
**Input**: User description: "PRESTON (Pusat Rekrutmen, E-Dokumen, Sistem Tugas, dan Otomasi Nirkertas) MVP v1 Standalone with future-proof architecture for Phase 2 integrations (SharePoint, PrivyID, Odoo, MBKM/Kemnaker, Kanban, Knowledge Transfer Archive)."

## Clarifications

### Session 2026-11-29

- Q: Should Offering Letter (`SO1`) follow the exact same approval, lock, and signed lifecycle as Final Contract (`PKWT/KONTRAK`), and must `SO1` be signed before `PKWT/KONTRAK` can be generated? → A: Both `SO1` and `PKWT/KONTRAK` use `DRAFT -> PENDING_APPROVAL -> LOCKED -> SIGNED`; `PKWT/KONTRAK` requires `SO1` to be `SIGNED`.
- Q: How should an `INTERN` user account be created so a candidate can log in to view documents and upload signed PDFs? → A: Auto-create `INTERN` account when `C1` is `DITERIMA` (HRD receives temporary credentials/activation link to share).
- Q: When `HR_MANAGER` rejects a draft Offering Letter or Contract with revision notes, how should `HRD` handle the resubmission? → A: Document transitions to `REVISION_NEEDED`; `HRD` edits the same record and resubmits to `PENDING_APPROVAL` while preserving rejection `notes` in audit history.
- Q: When an `INTERN` uploads a manually signed PDF in v1, should the document immediately become `SIGNED` or require `HRD` verification first? → B: `INTERN` uploads transition to `PENDING_SIGNATURE_VERIFICATION` until `HRD` confirms; `HRD` uploads transition directly to `SIGNED`.
- Q: What maximum file size and format validation should apply to manually uploaded signed PDFs? → B: Maximum 10 MB per signed PDF with PDF header/MIME validation.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Single Data Entry & Relational Document Automation (Priority: P1)

As an HRD Staff (`HRD`), I want to enter a candidate's data once, record their interview outcome (`DITERIMA` or `DITOLAK`), and automatically generate an Offering Letter (`SO1`) and Final Contract (`PKWT/KONTRAK`) linked to the interview record (`C1`) without re-typing any information, so that recruitment administration is fast, consistent, and free of manual copy-paste errors.

**Why this priority**: Eliminating redundant data entry and preventing human error across `C1` -> `SO1` -> `PKWT/KONTRAK` is the core business problem PRESTON v1 solves.

**Independent Test**: Can be tested by creating a candidate profile with an interview record (`C1`), marking it `DITERIMA`, generating an Offering Letter (`SO1`), and then generating a Contract (`PKWT/KONTRAK`)—verifying all candidate, placement, compensation, working hours, and mentor fields populate automatically and that a `DITOLAK` candidate cannot enter the `SO1` or MCU flow.

**Acceptance Scenarios**:

1. **Given** an HRD user enters a new candidate's complete profile (name, NIK/NIM, placement division, internship period, compensation amount, working hours, PIC/mentor) and interview result (`C1`), **When** any mandatory field is missing or invalid, **Then** the system blocks submission and highlights the missing/invalid fields in real time.
2. **Given** a candidate's `C1` interview status is set to `DITOLAK`, **When** HRD attempts to create an Offering Letter (`SO1`) or initiate MCU for that candidate, **Then** the system prevents the action and enforces the gatekeeper rule that only `DITERIMA` candidates may proceed.
3. **Given** a candidate's `C1` interview status is `DITERIMA`, **When** HRD generates an Offering Letter (`SO1`) and subsequently a Final Contract (`PKWT/KONTRAK`), **Then** the system links `C1` -> `SO1` -> `PKWT/KONTRAK` via structured unique document codes and auto-populates all shared data without manual re-entry.

---

### User Story 2 - Tiered Approval Workflow & Strict Document Immutability Lock (Priority: P1)

As an HR Manager (`HR_MANAGER`), I want to review Offering Letters and Contracts drafted by HRD, approve or reject them with mandatory revision notes, and have approved documents permanently locked against any further edits, so that post-approval contract manipulation is impossible.

**Why this priority**: Preventing unauthorized changes after management approval is critical for legal compliance, audit integrity, and eliminating document leakage risks.

**Independent Test**: Can be tested by having `HRD` submit a draft `SO1` or `PKWT/KONTRAK`, having `HR_MANAGER` reject it (verifying notes are required) and then approve it (verifying status becomes `APPROVED` and `LOCKED`), and finally attempting to modify the locked document as `HRD`, `HR_MANAGER`, and `ADMIN`—verifying every edit attempt is rejected by the server.

**Acceptance Scenarios**:

1. **Given** a draft Offering Letter or Contract is submitted by `HRD`, **When** `HR_MANAGER` chooses to reject or request a revision without entering `notes`, **Then** the system requires a non-empty reason in `notes` before the rejection can be recorded.
2. **Given** `HR_MANAGER` approves a draft Offering Letter or Contract, **When** the approval completes, **Then** the document status transitions to `APPROVED` and is permanently `LOCKED` (read-only), and the event is recorded in the audit log.
3. **Given** a document is in `LOCKED` status, **When** any user (`HRD`, `HR_MANAGER`, `MENTOR`, `INTERN`, or `ADMIN`) attempts to modify its content through the UI or directly against the service, **Then** the system rejects the modification with an explicit authorization/conflict error and leaves the document unchanged.

---

### User Story 3 - Standalone Signing Flow, PDF Export & Print Accessibility (Priority: P1)

As an HRD Staff (`HRD`) or Candidate/Intern (`INTERN`), I want to export/download a `LOCKED` Offering Letter or Contract as a clean PDF (or print it in standard or ink-saving black-and-white mode), and upload the signed PDF back into the system to complete signing, so that GSI operates paperlessly today while staying ready for e-signature integration later.

**Why this priority**: Completing the end-to-end signing loop without external API dependencies enables immediate v1 go-live while keeping the signature data model ready for PrivyID in Phase 2.

**Independent Test**: Can be tested by downloading a `LOCKED` contract PDF, verifying print preview formatting in both standard and ink-saving black-and-white modes, uploading a non-PDF file (verifying rejection), and uploading a valid signed PDF (verifying status transitions to `SIGNED` and signature metadata is stored).

**Acceptance Scenarios**:

1. **Given** an Offering Letter or Contract is `LOCKED`, **When** an authorized user downloads or prints it, **Then** the system generates a properly formatted PDF and supports print stylesheets including an ink-saving black-and-white ("polosan") mode.
2. **Given** a user attempts to upload a signed document for a `LOCKED` record, **When** the uploaded file is not a valid PDF, **Then** the system rejects the upload with a clear validation message.
3. **Given** a valid signed PDF is uploaded for a `LOCKED` document, **When** the upload succeeds, **Then** the system stores the file via the active storage adapter, records signature metadata (`MANUAL` provider, file location, and timestamp), transitions the document status to `SIGNED`, and logs the `CONTRACT_SIGNED` / signature event.

---

### User Story 4 - Role-Based Access Control (RBAC) & Stakeholder Portals (Priority: P2)

As a system stakeholder (`HRD`, `HR_MANAGER`, `MENTOR`, `INTERN`, or `ADMIN`), I want my workspace and permissions strictly scoped to my role, so that sensitive recruitment and compensation data is protected from unauthorized viewing or tampering.

**Why this priority**: Prevents data leaks and enforces least-privilege access across internal HR staff, mentors, interns, and IT administrators.

**Independent Test**: Can be tested by signing in as each of the 5 roles and verifying allowed vs. denied actions (e.g., `INTERN` can only view their own progress/documents and upload their own signed PDF; `MENTOR` can only view assigned interns and active contract periods; `ADMIN` can manage users/tracks/audit logs).

**Acceptance Scenarios**:

1. **Given** an `INTERN` user is signed in, **When** they access the portal, **Then** they can view only their own recruitment/document status, download their own Offering Letter/Contract, and upload their own signed PDF, and cannot view other candidates' data.
2. **Given** a `MENTOR` user is signed in, **When** they view their dashboard, **Then** they see only interns assigned to them, their active contract periods, and profile details (including optional `final_archive_url` for completed interns).
3. **Given** an `ADMIN` user is signed in, **When** they access administration tools, **Then** they can manage user accounts and roles, configure program tracks, and inspect audit events and storage adapter status, while still being blocked from editing `LOCKED` documents.

---

### User Story 5 - Policy & Compliance Router (`GSI_REGULER` Track) (Priority: P2)

As an HRD Staff (`HRD`) or Administrator (`ADMIN`), I want the system to enforce PT GSI / YKBUT standard internship compliance rules (`GSI_REGULER`) in v1 using a configurable track structure, so that future tracks (`MBKM`, `KEMNAKER`) can be added via configuration without rewriting core workflows.

**Why this priority**: Decouples regulatory/program rules from application code so Phase 2 expansion to MBKM/Kemnaker is fast and low-risk.

**Independent Test**: Can be tested by creating a recruitment flow under `GSI_REGULER`, verifying its compliance rules are applied, and confirming `ADMIN` can view/manage track rule configurations.

**Acceptance Scenarios**:

1. **Given** a candidate is processed in v1, **When** their program track is assigned, **Then** the system applies the `GSI_REGULER` track and validates required documents/rules defined in its configuration.
2. **Given** `ADMIN` views program track settings, **When** inspecting track definitions, **Then** the system supports structured rule definitions (e.g., required document checklists, credit conversion or learning agreement flags) ready for `MBKM` and `KEMNAKER` in Phase 2.

---

### User Story 6 - Internal HRD & Executive Analytics Dashboard (Priority: P3)

As an `HRD` Staff or `HR_MANAGER`, I want an internal analytics dashboard showing Offering Letters issued, interview-to-hiring conversion ratio, average recruitment turnaround time (SLA), active contracts, and contracts nearing expiration, so that HR leadership can monitor hiring velocity and proactively manage contract renewals or offboarding.

**Why this priority**: Provides operational visibility and an early-warning foundation for expiring contracts without waiting for Phase 2 Odoo integration.

**Independent Test**: Can be tested by seeding sample `C1`, `SO1`, and `PKWT/KONTRAK` records across statuses and dates, then verifying the dashboard accurately calculates OL counts, interview-to-hiring ratio, average SLA turnaround, active contracts, and expiring-soon contracts.

**Acceptance Scenarios**:

1. **Given** recruitment and contract records exist in various states, **When** `HRD` or `HR_MANAGER` opens the Analytics Dashboard, **Then** the system displays accurate counts of OLs issued, interview-to-hiring ratio, average recruitment turnaround time, active contracts, and contracts approaching their end date.
2. **Given** `INTERN` or `MENTOR` attempts to access the HR Analytics Dashboard, **When** they request the view, **Then** access is denied.

---

### User Story 7 - Audit Trail & Future-Proof Extension Readiness (Priority: P3)

As an IT Administrator (`ADMIN`) or Auditor, I want every critical document and recruitment state transition recorded in an immutable event log, and storage/module boundaries cleanly separated, so that PRESTON v1 is fully auditable and ready for Phase 2 integrations (SharePoint, PrivyID, Odoo, Kanban, Knowledge Transfer Archive).

**Why this priority**: Guarantees compliance traceability and protects the investment in v1 when Phase 2 integrations begin.

**Independent Test**: Can be tested by executing a full lifecycle (`C1` decision -> `SO1` issue -> `PKWT/KONTRAK` approval & lock -> `SIGNED`) and verifying all corresponding events appear in `audit_events` with actor, timestamp, and metadata, and that storage operations work identically when swapping the storage adapter in tests.

**Acceptance Scenarios**:

1. **Given** a candidate or document transitions through `INTERVIEW_DECIDED`, `OL_ISSUED`, `CONTRACT_APPROVED`, `CONTRACT_LOCKED`, and `CONTRACT_SIGNED`, **When** each transition occurs, **Then** a corresponding event record is created with actor identity, timestamp, structured payload, and processing status.
2. **Given** a completed intern profile, **When** `HRD` or `MENTOR` records a Knowledge Transfer reference, **Then** an optional `final_archive_url` field is available on the profile without requiring full Phase 2 archive UI.

---

### Edge Cases

- **Bypassing Interview Gatekeeper**: What happens when a user attempts to create an Offering Letter (`SO1`) or Contract (`PKWT/KONTRAK`) for a candidate whose `C1` status is `DITOLAK` or not yet decided? The system MUST reject the request and explain that only `DITERIMA` candidates may proceed.
- **Rejection Without Notes**: What happens when `HR_MANAGER` submits a rejection/revision without `notes`? The system MUST block the action and require a non-empty note.
- **Direct Service Edit on Locked Document**: What happens if an authenticated user (even `HR_MANAGER` or `ADMIN`) sends an update request directly to the backend for a `LOCKED` or `SIGNED` document? The system MUST reject it with an authorization/conflict error.
- **Invalid Signed Upload**: What happens when a user uploads a non-PDF file (e.g., `.docx`, `.png`, disguised extension failing PDF header/MIME check), a file exceeding 10 MB, or uploads to a document that is not yet `LOCKED`? The system MUST reject the upload and preserve the current document state.
- **Duplicate Document Codes**: What happens if concurrent requests attempt to generate `C1`, `SO1`, or `PKWT/KONTRAK` codes simultaneously? The system MUST guarantee unique, collision-free document codes.
- **Expiring Contract Thresholds**: How does the early-warning list behave when a contract has already expired vs. is within the configured warning window (e.g., 14 or 30 days)? Expired contracts are distinguished from active expiring-soon contracts.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST support single data entry for candidate profiles (full name, NIK/NIM, placement division, internship period, compensation amount, working hours, and PIC/mentor) with real-time validation of required fields and formats.
- **FR-002**: System MUST digitize interview results (`C1`) with an absolute decision gatekeeper (`DITERIMA` or `DITOLAK`) and block any candidate not marked `DITERIMA` from entering Offering Letter (`SO1`) or MCU workflows.
- **FR-003**: System MUST maintain strict relational links across structured document codes: `C1` (Interview Result) -> `SO1` (Offering Letter) -> `PKWT/KONTRAK` (Final Contract), automatically populating `SO1` and `PKWT/KONTRAK` from upstream records without manual re-entry, and enforcing that both `SO1` and `PKWT/KONTRAK` follow the `DRAFT -> PENDING_APPROVAL -> LOCKED -> SIGNED` lifecycle, with `PKWT/KONTRAK` generation gated on `SO1` reaching `SIGNED`.
- **FR-004**: System MUST implement a tiered approval workflow where `HRD` creates/submits drafts and `HR_MANAGER` approves or rejects/requests revisions, requiring non-empty `notes` on any rejection; rejected documents MUST transition to `REVISION_NEEDED` so `HRD` can edit and resubmit the same record to `PENDING_APPROVAL` with all rejection `notes` preserved in audit history.
- **FR-005**: System MUST enforce strict server-side immutability: once an Offering Letter or Contract reaches `APPROVED` / `LOCKED` status, any edit operation from any role MUST be rejected at the backend/service level.
- **FR-006**: System MUST generate clean, structured PDFs for Offering Letters, Final Contracts, and Summary Reports, and provide print-ready views supporting both standard and ink-saving black-and-white ("polosan") print modes.
- **FR-007**: System MUST support the standalone v1 signing flow: downloading `LOCKED` PDFs, validating and accepting manual signed PDF uploads (maximum 10 MB, verified via PDF header and MIME type), storing signature metadata (`provider`: `MANUAL` | `PRIVY`, nullable `external_ref_id`, `signed_file_url`, `signed_at`), and transitioning document status to `SIGNED` immediately when uploaded by `HRD` or to `PENDING_SIGNATURE_VERIFICATION` until `HRD` confirms when uploaded by `INTERN`.
- **FR-008**: System MUST abstract file storage behind a pluggable storage interface (`StorageAdapter`), using `LocalStorageAdapter` in v1 (`/storage/{tahun}/{bulan}/{kode_kontrak}.pdf`) while recording `file_url` and `storage_provider` (`LOCAL` | `SHAREPOINT`).
- **FR-009**: System MUST abstract signature and notification capabilities behind dedicated service layers (`SignatureService`, `NotificationService`) decoupled from request handlers.
- **FR-010**: System MUST record every critical state transition (`INTERVIEW_DECIDED`, `OL_ISSUED`, `CONTRACT_APPROVED`, `CONTRACT_LOCKED`, `CONTRACT_SIGNED`) in an `audit_events` outbox log containing `actor_id`, timestamp, structured metadata payload, and processing status.
- **FR-011**: System MUST enforce the `GSI_REGULER` compliance track in v1 via a configurable `program_tracks` entity supporting track codes (`GSI_REGULER`, `MBKM`, `KEMNAKER`) and extensible `compliance_rules`.
- **FR-012**: System MUST provide an internal Analytics Dashboard for `HRD` and `HR_MANAGER` displaying Offering Letters issued, interview-to-hiring ratio, average recruitment turnaround time (SLA), active contracts, and contracts nearing expiration.
- **FR-013**: System MUST enforce Role-Based Access Control across five distinct roles: `HRD`, `HR_MANAGER`, `MENTOR`, `INTERN`, and `ADMIN`, scoping both data visibility and permitted actions, and MUST automatically provision an `INTERN` user account with temporary credentials/activation token when a candidate's `C1` decision is set to `DITERIMA`.
- **FR-014**: System MUST include Phase 2 readiness hooks without exposing unfinished v1 UI: nullable `external_employee_id` / `odoo_uid` on user/intern records, optional `final_archive_url` on completed intern profiles, and decoupled schema/module boundaries for future `tasks` (Kanban with HEX color and `is_ad_hoc`) and `archives` (`entity_type`, `file_path`, `tags`).

### Key Entities *(include if feature involves data)*

- **User**: Authenticated system actor with assigned role (`HRD`, `HR_MANAGER`, `MENTOR`, `INTERN`, `ADMIN`) and nullable external identifier (`external_employee_id` / `odoo_uid`).
- **Candidate & Interview (`C1`)**: Core single-entry candidate profile, placement details, mentor assignment, interview score/notes, and absolute gatekeeper decision (`DITERIMA` | `DITOLAK`).
- **Offering Letter (`SO1`)**: Linked to `C1`; tracks draft/approval/lock/signed lifecycle, approval `notes`, generated PDF location, and `storage_provider`.
- **Final Contract (`PKWT/KONTRAK`)**: Linked to `C1` and `SO1`; inherits validated candidate/offering data, tracks approval/lock/signed lifecycle, contract start/end dates, and storage metadata.
- **Document Signature**: Tracks signing evidence per document (`provider`: `MANUAL` | `PRIVY`, nullable `external_ref_id`, `signed_file_url`, `signed_at`).
- **Program Track**: Policy & compliance configuration (`code`: `GSI_REGULER` | `MBKM` | `KEMNAKER`, `compliance_rules` structured configuration).
- **Audit Event**: Outbox/audit log entry recording `event_type`, `actor_id`, target entity, timestamp, structured payload, and processing status.
- **Intern Profile**: Active or completed intern record linked to contract and mentor, including nullable `external_employee_id` / `odoo_uid` and optional `final_archive_url`.
- **Phase 2 Extension Hooks (Schema-Only in v1)**: `Task` (linked via `intern_id`, HEX color attribute, `is_ad_hoc` flag) and `Archive` (`entity_type`, `file_path`, `tags`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of candidate and placement data entered at `C1` propagates automatically to `SO1` and `PKWT/KONTRAK` with zero manual re-typing required.
- **SC-002**: 100% of edit attempts against `APPROVED` / `LOCKED` documents are blocked at the server boundary across all user roles (0 unauthorized post-approval modifications).
- **SC-003**: 100% of `DITOLAK` candidates are blocked from entering Offering Letter (`SO1`) or MCU workflows.
- **SC-004**: HRD staff can complete single data entry through Offering Letter (`SO1`) draft generation in under 3 minutes per accepted candidate.
- **SC-005**: 100% of critical document lifecycle transitions (`INTERVIEW_DECIDED`, `OL_ISSUED`, `CONTRACT_APPROVED`, `CONTRACT_LOCKED`, `CONTRACT_SIGNED`) produce an immutable `audit_events` record with actor and timestamp.
- **SC-006**: 100% of internal document drafting, manager review, and approval workflows operate paperlessly without email attachments or physical printing required for internal routing, while ink-saving print mode produces legible hardcopies when external wet signatures are needed.
- **SC-007**: Automated test suite verifies `C1` -> `SO1` -> `Kontrak` relational flow, post-approval lock enforcement, RBAC boundaries, and storage adapter substitution with 100% pass rate.

## Assumptions

- **A-001**: In v1, all users authenticate with email/username and password credentials managed internally by PRESTON (no external SSO/Azure AD dependency required for go-live).
- **A-002**: Wet signatures in v1 are obtained offline after downloading the `LOCKED` PDF, and either `HRD` or the `INTERN` uploads the scanned signed PDF back into PRESTON.
- **A-003**: Only `GSI_REGULER` track rules are active in v1 workflows; `MBKM` and `KEMNAKER` track codes are supported in the data model for Phase 2 activation.
- **A-004**: Expiring contract early-warning threshold defaults to 30 days prior to contract end date (configurable by `ADMIN`).
- **A-005**: Phase 2 modules (Kanban Board, Knowledge Transfer Archive UI, Odoo Attendance Correlation charts, SharePoint Graph API, PrivyID webhook/API) are explicitly excluded from v1 UI and runtime dependencies.
