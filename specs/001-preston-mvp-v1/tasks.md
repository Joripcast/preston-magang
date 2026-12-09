# Tasks: PRESTON MVP v1

**Input**: Design documents from `/specs/001-preston-mvp-v1/`  
**Prerequisites**: [plan.md](file:///e:/Kodingan/preston-magang/specs/001-preston-mvp-v1/plan.md), [spec.md](file:///e:/Kodingan/preston-magang/specs/001-preston-mvp-v1/spec.md), [research.md](file:///e:/Kodingan/preston-magang/specs/001-preston-mvp-v1/research.md), [data-model.md](file:///e:/Kodingan/preston-magang/specs/001-preston-mvp-v1/data-model.md), [openapi.yaml](file:///e:/Kodingan/preston-magang/specs/001-preston-mvp-v1/contracts/openapi.yaml), [adapters.md](file:///e:/Kodingan/preston-magang/specs/001-preston-mvp-v1/contracts/adapters.md)

**Tests**: Automated unit and integration tests are included per `constitution.md` Principle VI and `spec.md` `SC-007` (`C1` -> `SO1` -> `PKWT/KONTRAK` relational flow, post-approval `LOCKED` `403`/`409` enforcement, RBAC matrix, and `StorageAdapter` substitution).

**Organization**: Tasks are grouped by user story (`US1`–`US7`) to enable independent implementation and testing of each increment.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US7]`) for story-phase tasks

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize Next.js App Router, TypeScript, Tailwind CSS, Prisma, and Vitest project structure.

- [x] T001 Initialize Next.js 15 App Router project with TypeScript, Tailwind CSS v4, ESLint, and Prettier in `package.json`, `tsconfig.json`, and `next.config.ts`
- [x] T002 [P] Install core runtime and test dependencies (`prisma`, `@prisma/client`, `jose`, `bcryptjs`, `zod`, `@react-pdf/renderer`, `vitest`, `@playwright/test`) in `package.json`
- [x] T003 [P] Configure environment template (`.env.example`) and Vitest config (`vitest.config.ts`) at repository root
- [x] T004 [P] Create standardized API JSON envelope helpers (`ok`, `created`, `fail`) and error codes in `src/lib/api-response.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core database schema, auth/RBAC, adapter interfaces, and outbox infrastructure required before any user story.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T005 Define complete PostgreSQL Prisma schema including all enums, constraints, and Phase 2 hooks (`users.email`, `users.role`, `users.is_active`, `users.external_employee_id`, `users.odoo_uid`, `program_tracks.code`, `program_tracks.is_active`, `program_tracks.compliance_rules`, `candidates.email`, `candidates.identity_type`, `candidates.end_date`, `candidates.compensation_amount`, `interviews.code`, `interviews.decision`, `interviews.score`, `offering_letters.code`, `offering_letters.status`, `offering_letters.is_locked`, `offering_letters.storage_provider`, `contracts.code`, `contracts.status`, `contracts.is_locked`, `contracts.start_date`, `contracts.end_date`, `contracts.storage_provider`, `document_signatures.provider`, `document_signatures.external_ref_id`, `document_signatures.signed_file_url`, `interns.status`, `interns.external_employee_id`, `interns.odoo_uid`, `interns.final_archive_url`, `audit_events.event_type`, `audit_events.process_status`, `tasks.color_hex`, `tasks.is_ad_hoc`, `archives.tags` per `data-model.md`) in `prisma/schema.prisma`
- [x] T006 Run initial Prisma migration and create idempotent database seed (`GSI_REGULER` active, `MBKM`/`KEMNAKER` inactive, default `ADMIN`/`HR_MANAGER`/`HRD`/`MENTOR` dev accounts) in `prisma/seed.ts`
- [x] T007 [P] Implement Prisma singleton client in `src/server/db/prisma.ts`
- [x] T008 [P] Implement JWT signing/verification (`jose`), password hashing (`bcryptjs`), and `withAuth(allowedRoles)` RBAC guard in `src/server/auth/jwt.ts` and `src/server/auth/guard.ts`
- [x] T009 [P] Implement `StorageAdapter` interface and `LocalStorageAdapter` (`/storage/{tahun}/{bulan}/{kode_kontrak}.pdf`) plus adapter factory in `src/server/adapters/storage/storage.adapter.ts`, `src/server/adapters/storage/local-storage.adapter.ts`, and `src/server/adapters/storage/index.ts`
- [x] T010 [P] Implement `NotificationService` interface and `NoopAuditNotificationService` in `src/server/adapters/notification/notification.service.ts`
- [x] T011 Implement `AuditService` outbox writer (`recordEvent` inside `prisma.$transaction` for `audit_events.event_type`, `audit_events.entity_type`, `audit_events.entity_id`, `audit_events.actor_id`, `audit_events.payload`, `audit_events.process_status` per `data-model.md`) in `src/server/services/audit.service.ts`
- [x] T012 Implement `/api/v1/auth/login` and `/api/v1/auth/me` Route Handlers plus corporate login UI in `src/app/api/v1/auth/login/route.ts`, `src/app/api/v1/auth/me/route.ts`, and `src/app/(auth)/login/page.tsx`
- [ ] T013 Build role-aware corporate dashboard shell layout and navigation in `src/app/(dashboard)/layout.tsx` and `src/components/AppShell.tsx`

**Checkpoint**: Foundation ready — user story implementation can now begin.

---

## Phase 3: User Story 1 - Single Data Entry & Relational Document Automation (Priority: P1) 🎯 MVP

**Goal**: Enable `HRD` to enter candidate data once, record `C1` interview decision (`DITERIMA`/`DITOLAK`), auto-provision `INTERN` account on `DITERIMA`, and auto-generate `SO1` and `PKWT/KONTRAK` drafts without re-typing.

**Independent Test**: Create candidate + `C1`, verify `DITOLAK` blocks `SO1` (`422`), mark `DITERIMA` (auto-provisions `INTERN`), generate `SO1`, and verify `PKWT/KONTRAK` pulls all shared fields from `C1` and `SO1` once `SO1` is `SIGNED`.

### Tests for User Story 1

- [x] T014 [P] [US1] Write integration tests for single data entry validation, `C1` `DITOLAK` gatekeeper (`422`), `DITERIMA` `INTERN` auto-provisioning, and `C1` -> `SO1` -> `PKWT/KONTRAK` relational data inheritance in `tests/integration/relational-flow.test.ts`

### Implementation for User Story 1

- [x] T015 [P] [US1] Create Zod validation schemas for `CandidateInput` (`candidates.identity_type`, `candidates.end_date`, `candidates.compensation_amount` per `data-model.md`) and `InterviewDecisionInput` (`interviews.decision`, `interviews.score` per `data-model.md`) in `src/lib/validators/recruitment.ts`
- [x] T016 [P] [US1] Implement sequential collision-free document code generator (`C1-YYYY-NNNN`, `SO1-YYYY-NNNN`, `PKWT-YYYY-NNNN` for `interviews.code`, `offering_letters.code`, `contracts.code` per `data-model.md`) in `src/server/services/code-generator.service.ts`
- [x] T017 [US1] Implement `CandidateService` (single data entry + auto-create `C1` interview) and `InterviewService` (`DITERIMA`/`DITOLAK` gatekeeper, auto-provision `INTERN` user + `interns` record, emit `INTERVIEW_DECIDED`) in `src/server/services/candidate.service.ts` and `src/server/services/interview.service.ts`
- [x] T018 [US1] Implement `OfferingLetterService.createFromInterview` (blocks if `C1.decision !== 'DITERIMA'`, copies `snapshot_data` from `C1`) and `ContractService.createFromOfferingLetter` (blocks if `SO1.status !== 'SIGNED'`, copies `snapshot_data`, `contracts.start_date`, `contracts.end_date` per `data-model.md`) in `src/server/services/offering-letter.service.ts` and `src/server/services/contract.service.ts`
- [x] T019 [P] [US1] Implement REST Route Handlers for `GET/POST /api/v1/candidates` and `PATCH /api/v1/interviews/[id]/decision` in `src/app/api/v1/candidates/route.ts` and `src/app/api/v1/interviews/[id]/decision/route.ts`
- [x] T020 [P] [US1] Implement REST Route Handlers for `POST /api/v1/offering-letters` and `POST /api/v1/contracts` in `src/app/api/v1/offering-letters/route.ts` and `src/app/api/v1/contracts/route.ts`
- [ ] T021 [US1] Build Candidate & `C1` Interview management UI (real-time validation, `DITERIMA`/`DITOLAK` decision modal, temporary `INTERN` credentials display) in `src/app/(dashboard)/candidates/page.tsx` and `src/components/CandidateForm.tsx`

**Checkpoint**: User Story 1 is independently functional and testable.

---

## Phase 4: User Story 2 - Tiered Approval Workflow & Strict Document Immutability Lock (Priority: P1)

**Goal**: Enforce `HRD` -> `HR_MANAGER` approval/rejection (`REVISION_NEEDED` with mandatory `approval_notes`) and permanent server-side `LOCKED` immutability (`403`/`409`) on `SO1` and `PKWT/KONTRAK`.

**Independent Test**: Submit `SO1`/`PKWT/KONTRAK`, reject without `notes` (`400`), reject with `notes` (`REVISION_NEEDED`), edit & resubmit, approve (`LOCKED` + `is_locked=true`), and verify `PATCH` from `HRD`, `HR_MANAGER`, and `ADMIN` all fail with `403`/`409`.

### Tests for User Story 2

- [x] T022 [P] [US2] Write unit and integration tests for `REVISION_NEEDED` mandatory `notes`, `APPROVED` -> `LOCKED` transition, and `403`/`409` rejection of `PATCH` on `LOCKED` `SO1` and `PKWT/KONTRAK` across all roles in `tests/integration/document-lock.test.ts`

### Implementation for User Story 2

- [x] T023 [US2] Add `assertNotLocked`, `updateDraft`, `submitForApproval`, and `reviewDocument` (`APPROVE` -> `LOCKED`, `is_locked = true`, `approved_by`, `approved_at`; `REJECT` -> `REVISION_NEEDED` with mandatory `offering_letters.approval_notes` / `contracts.approval_notes` per `data-model.md`) to `src/server/services/offering-letter.service.ts` and `src/server/services/contract.service.ts`
- [x] T024 [P] [US2] Implement `GET/PATCH /api/v1/offering-letters/[id]`, `POST /api/v1/offering-letters/[id]/submit`, and `POST /api/v1/offering-letters/[id]/review` Route Handlers in `src/app/api/v1/offering-letters/[id]/route.ts`, `src/app/api/v1/offering-letters/[id]/submit/route.ts`, and `src/app/api/v1/offering-letters/[id]/review/route.ts`
- [x] T025 [P] [US2] Implement `GET/PATCH /api/v1/contracts/[id]`, `POST /api/v1/contracts/[id]/submit`, and `POST /api/v1/contracts/[id]/review` Route Handlers in `src/app/api/v1/contracts/[id]/route.ts`, `src/app/api/v1/contracts/[id]/submit/route.ts`, and `src/app/api/v1/contracts/[id]/review/route.ts`
- [ ] T026 [US2] Build Offering Letters and Contracts list/detail/approval UI (showing read-only lock badge, rejection `notes` history, and `HR_MANAGER` approve/reject modal) in `src/app/(dashboard)/offering-letters/page.tsx` and `src/app/(dashboard)/contracts/page.tsx`

**Checkpoint**: User Stories 1 & 2 are independently functional and testable.

---

## Phase 5: User Story 3 - Standalone Signing Flow, PDF Export & Print Accessibility (Priority: P1)

**Goal**: Generate `LOCKED` PDFs via `StorageAdapter`, provide standard & ink-saving black-and-white (`polosan`) `@media print` views, and complete manual signed-PDF upload (`<=10MB`, PDF header/MIME check) with `PENDING_SIGNATURE_VERIFICATION` / `SIGNED` transitions.

**Independent Test**: Download `LOCKED` PDF, verify ink-saving print preview, reject non-PDF or `>10MB` upload (`400`), upload signed PDF as `INTERN` (`PENDING_SIGNATURE_VERIFICATION`), and verify as `HRD` (`SIGNED`).

### Tests for User Story 3

- [x] T027 [P] [US3] Write unit tests for `StorageAdapter` substitution (mock vs `LocalStorageAdapter`) and `SignatureService` PDF magic-byte/MIME/`<=10MB` validation in `tests/unit/storage-and-signature.test.ts`

### Implementation for User Story 3

- [x] T028 [P] [US3] Implement `@react-pdf/renderer` templates for Offering Letter (`SO1`), Final Contract (`PKWT/KONTRAK`), and Summary Report in `src/server/pdf/offering-letter.pdf.tsx` and `src/server/pdf/contract.pdf.tsx`
- [x] T029 [US3] Implement `PdfGeneratorService` integrating `StorageAdapter.savePdf` upon `LOCKED` transition (`offering_letters.file_url`, `offering_letters.storage_provider`, `contracts.file_url`, `contracts.storage_provider` per `data-model.md`) in `src/server/services/pdf-generator.service.ts`
- [x] T030 [US3] Implement `SignatureService` interface and `ManualSignatureService` (`<=10MB`, `application/pdf` + `%PDF-` header check, `document_signatures.provider = 'MANUAL'`, `document_signatures.signed_file_url`, `document_signatures.signed_at` per `data-model.md`, `HRD` -> `SIGNED`, `INTERN` -> `PENDING_SIGNATURE_VERIFICATION`, activates `interns.status = 'ACTIVE'` on Contract `SIGNED`) in `src/server/adapters/signature/signature.service.ts` and `src/server/adapters/signature/manual-signature.service.ts`
- [x] T031 [P] [US3] Implement `GET .../pdf`, `POST .../signature`, and `POST .../signature/verify` Route Handlers for both Offering Letters and Contracts in `src/app/api/v1/offering-letters/[id]/pdf/route.ts`, `src/app/api/v1/offering-letters/[id]/signature/route.ts`, `src/app/api/v1/offering-letters/[id]/signature/verify/route.ts`, `src/app/api/v1/contracts/[id]/pdf/route.ts`, `src/app/api/v1/contracts/[id]/signature/route.ts`, and `src/app/api/v1/contracts/[id]/signature/verify/route.ts`
- [ ] T032 [US3] Build `@media print` document print view with toggleable ink-saving black-and-white (`polosan`) mode and signed-PDF upload widget in `src/app/print/[type]/[id]/page.tsx`, `src/app/globals.css`, and `src/components/SignatureUploadModal.tsx`

**Checkpoint**: Full v1 paperless recruitment-to-signed-contract loop (MVP) is complete.

---

## Phase 6: User Story 4 - Role-Based Access Control (RBAC) & Stakeholder Portals (Priority: P2)

**Goal**: Provide scoped portals for `INTERN`, `MENTOR`, and `ADMIN` and enforce strict 5-role RBAC across all API endpoints.

**Independent Test**: Verify RBAC matrix across all 5 roles (`INTERN` sees only own records; `MENTOR` sees only assigned interns and can set `final_archive_url`; `ADMIN` manages users/tracks/audit logs).

### Tests for User Story 4

- [x] T033 [P] [US4] Write RBAC matrix integration tests verifying allowed/denied endpoints across `HRD`, `HR_MANAGER`, `MENTOR`, `INTERN`, and `ADMIN` in `tests/integration/rbac.test.ts`

### Implementation for User Story 4

- [x] T034 [P] [US4] Implement `InternService` (scoped by `MENTOR` or `INTERN`, supports setting `interns.final_archive_url` on completed interns per `data-model.md`) in `src/server/services/intern.service.ts`
- [x] T035 [P] [US4] Implement `AdminService` (user/role management, `audit_events` inspection, and `StorageAdapter.healthCheck()`) in `src/server/services/admin.service.ts`
- [x] T036 [P] [US4] Implement Route Handlers for `GET /api/v1/interns`, `PATCH /api/v1/interns/[id]/archive-url`, `GET/POST /api/v1/admin/users`, and `GET /api/v1/admin/audit-events` in `src/app/api/v1/interns/route.ts`, `src/app/api/v1/interns/[id]/archive-url/route.ts`, `src/app/api/v1/admin/users/route.ts`, and `src/app/api/v1/admin/audit-events/route.ts`
- [x] T037 [P] [US4] Build `INTERN` self-service portal, `MENTOR` assigned-interns dashboard, and `ADMIN` management console in `src/app/(dashboard)/intern/page.tsx`, `src/app/(dashboard)/mentor/page.tsx`, and `src/app/(dashboard)/admin/page.tsx`

---

## Phase 7: User Story 5 - Policy & Compliance Router (`GSI_REGULER` Track) (Priority: P2)

**Goal**: Enforce `GSI_REGULER` compliance rules from `program_tracks` (`compliance_rules` JSONB) and allow `ADMIN` configuration for future `MBKM` / `KEMNAKER` tracks.

**Independent Test**: Verify candidate creation enforces active `GSI_REGULER` `compliance_rules`, rejects inactive tracks in v1, and allows `ADMIN` to inspect/update `compliance_rules`.

- [x] T038 [US5] Implement `ComplianceRouterService` validating `program_tracks.is_active` and `program_tracks.compliance_rules` (`data-model.md`) during candidate/contract creation in `src/server/services/compliance-router.service.ts`
- [x] T039 [US5] Implement `GET /api/v1/admin/tracks` and `PATCH /api/v1/admin/tracks` Route Handlers and track configuration UI tab in `src/app/api/v1/admin/tracks/route.ts` and `src/app/(dashboard)/admin/tracks/page.tsx`

---

## Phase 8: User Story 6 - Internal HRD & Executive Analytics Dashboard (Priority: P3)

**Goal**: Provide `HRD` and `HR_MANAGER` with OL count, interview-to-hiring ratio, average SLA turnaround, active contracts, and expiring-soon contracts list (no Odoo charts in v1).

**Independent Test**: Seed sample records, call `GET /api/v1/analytics/summary` as `HRD`/`HR_MANAGER` (verify metrics), and verify `INTERN`/`MENTOR` receive `403`.

- [x] T040 [US6] Implement `AnalyticsService` computing OL counts, interview-to-hiring ratio, average turnaround SLA, active contracts, and 30-day expiring contracts warning list in `src/server/services/analytics.service.ts`
- [x] T041 [US6] Implement `GET /api/v1/analytics/summary` Route Handler and corporate Analytics Dashboard UI (with Summary Report PDF/print link) in `src/app/api/v1/analytics/summary/route.ts` and `src/app/(dashboard)/analytics/page.tsx`

---

## Phase 9: User Story 7 - Audit Trail & Phase 2 Extension Hooks (Priority: P3)

**Goal**: Verify complete `audit_events` coverage across all lifecycle transitions and ensure Phase 2 schema/module boundaries (`tasks`, `archives`, `external_employee_id`/`odoo_uid`) remain cleanly isolated.

**Independent Test**: Execute full `C1` -> `SO1` -> `PKWT/KONTRAK` -> `SIGNED` lifecycle and verify all `audit_events` rows (`INTERVIEW_DECIDED`, `OL_ISSUED`, `OL_APPROVED`, `OL_LOCKED`, `OL_SIGNED`, `CONTRACT_ISSUED`, `CONTRACT_APPROVED`, `CONTRACT_LOCKED`, `CONTRACT_SIGNED`) are recorded with `actor_id` and `payload`.

- [x] T042 [US7] Add end-to-end `audit_events` outbox verification assertions to `tests/integration/audit-outbox.test.ts`
- [x] T043 [US7] Create modular Phase 2 placeholder directory boundaries (`src/server/extensions/tasks/.gitkeep` and `src/server/extensions/archives/.gitkeep`) decoupled from core recruitment/contract modules

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Final verification, security hardening, and quickstart validation.

- [ ] T044 [P] Verify responsive corporate UI styling, loading/error states, and `@media print` ink-saving layout across all dashboard and print pages
- [x] T045 Run full Vitest unit + integration suite (`npm test`) and execute end-to-end validation steps in `specs/001-preston-mvp-v1/quickstart.md`

---

## Dependencies & Execution Order

- **Setup (Phase 1)** -> **Foundational (Phase 2)** (BLOCKS all user stories)
- **US1 (Phase 3)** -> **US2 (Phase 4)** -> **US3 (Phase 5)** (Core P1 sequential MVP pipeline: `C1` -> `SO1` -> Approval/Lock -> Sign -> `PKWT/KONTRAK`)
- **US4 (Phase 6)**, **US5 (Phase 7)**, **US6 (Phase 8)**, **US7 (Phase 9)** can proceed in parallel after Phase 2 (with US6/US7 integration tests benefiting from US1–US3 completion)
- **Polish (Phase 10)** runs after all target stories are complete

### MVP Scope Recommendation
- **MVP Increment**: Phases 1–5 (`Setup` + `Foundational` + `US1` + `US2` + `US3`) deliver the complete standalone paperless recruitment, approval-lock, PDF/print, and manual-signing workflow.
