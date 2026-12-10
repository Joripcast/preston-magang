---
description: "Ordered, dependency-mapped task breakdown for GSI Fleet Bridge (003-gsi-fleet-bridge)"
---

# Tasks: GSI Fleet Bridge (`003-gsi-fleet-bridge`)

**Input**: Design documents from `/specs/003-gsi-fleet-bridge/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/openapi.yaml`, `quickstart.md`

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story mapping (`[US1]`, `[US2]`, `[US3]`)
- Every task includes exact file paths and `data-model.md` entity/field citations where applicable.

---

## Phase 1: Setup (Environment & Schema Configuration)

**Purpose**: Configure GSI Fleet Bridge environment variables and database schema extensions.

- [x] T001 Add `GSI_BRIDGE_SECRET`, `DERBY_BASE_URL`, and `RAHMA_BASE_URL` to `.env`, `.env.example`, and `.env.production.example`
- [x] T002 Update `prisma/schema.prisma` with `OutboxEvent` (`outbox_events` per `data-model.md`: `OutboxEvent.id`, `OutboxEvent.eventType`, `OutboxEvent.targetApp`, `OutboxEvent.targetUrl`, `OutboxEvent.entityType`, `OutboxEvent.entityId`, `OutboxEvent.payload`, `OutboxEvent.status`, `OutboxEvent.attempts`, `OutboxEvent.lastError`, `OutboxEvent.processedAt`), `ProcessedBridgeEvent` (`processed_bridge_events`: `ProcessedBridgeEvent.eventId`, `ProcessedBridgeEvent.source`, `ProcessedBridgeEvent.eventType`), `Intern.exitClearanceStatus`, `Intern.exitClearedAt`, and `AuditEventType.EXIT_CLEARANCE_VERIFIED`
- [x] T003 Push Prisma schema changes and regenerate Prisma Client (`npx prisma db push && npx prisma generate`)

---

## Phase 2: Foundational (Bridge Crypto & SSO Utilities)

**Purpose**: Core HMAC-SHA256 signing/verification and 60-second SSO token utilities shared by all user stories.

- [x] T004 Implement `getBridgeSecret`, `getDerbyBaseUrl`, `getRahmaBaseUrl`, `computeBridgeSignature`, `buildBridgeHeaders`, `verifyBridgeSignature` (5-minute `X-GSI-Timestamp` tolerance), `signSsoHandoffToken`, and `verifySsoHandoffToken` (60-second TTL) in `src/lib/bridge.ts`
- [x] T005 [P] Add unit tests for HMAC-SHA256 signing/verification, 5-minute timestamp window, tampered payloads, and 60-second SSO tokens in `tests/unit/bridge-security.test.ts`

**Checkpoint**: Foundation ready — user stories US1, US2, and US3 can now be implemented independently or in parallel.

---

## Phase 3: User Story 1 - Outbox Event Publishing ke DERBY & RAHMA (Priority: P1) 🎯 MVP

**Goal**: Publish `preston.contract.locked`, `preston.contract.expiring_30d`, and `preston.kpi.monthly_snapshot` atomically via `outbox_events` and `OutboxWorkerService`.

**Independent Test**: Lock a contract, trigger H-30 Early Warning scan, and trigger monthly KPI snapshot; verify `OutboxEvent` rows and signed HTTP headers (`X-GSI-Source: PRESTON`, `X-GSI-Timestamp`, `X-GSI-Event-Id`, `X-GSI-Signature`).

- [x] T006 [US1] Update `ContractService.review` in `src/server/services/contract.service.ts` to atomically enqueue `OutboxEvent` (`eventType: "preston.contract.locked"`, `targetApp: "DERBY"`, `OutboxEvent.targetUrl`, `OutboxEvent.payload`) when a contract transitions to `LOCKED`
- [x] T007 [US1] Implement `enqueueExpiringContracts30d`, `enqueueMonthlyKpiSnapshot`, and `dispatchBridgeOutbox` in `src/server/services/outbox-worker.service.ts` (`preston.contract.expiring_30d` with Kanban tasks to DERBY and `preston.kpi.monthly_snapshot` for `HCGA` to RAHMA)
- [x] T008 [US1] Create admin/HR_MANAGER KPI sync trigger endpoint `POST /api/v1/bridge/kpi-sync` in `src/app/api/v1/bridge/kpi-sync/route.ts` per `contracts/openapi.yaml`

---

## Phase 4: User Story 2 - Penerimaan Exit-Clearance dari DERBY (Priority: P1)

**Goal**: Receive `derby.handover.verified` webhook securely, enforce idempotency, mark intern exit-clearance `CLEARED`, close handover Kanban task to `DONE`, and log `audit_events`.

**Independent Test**: Send signed `POST /api/v1/bridge/clearance` request; verify `401` on bad signature/stale timestamp, `Intern.exitClearanceStatus = "CLEARED"`, handover `Task.status = "DONE"`, `AuditEventType.EXIT_CLEARANCE_VERIFIED`, and `idempotent: true` on replay.

- [x] T009 [US2] Implement `POST /api/v1/bridge/clearance` in `src/app/api/v1/bridge/clearance/route.ts` verifying HMAC-SHA256 headers, checking `ProcessedBridgeEvent.eventId` idempotency, updating `Intern.exitClearanceStatus` & `Intern.exitClearedAt`, transitioning handover `Task` rows to `DONE`, and recording `EXIT_CLEARANCE_VERIFIED` in `audit_events`
- [x] T010 [US2] Add integration tests for clearance verification, idempotency replay, `401` signature rejection, and Kanban `DONE` transition in `tests/integration/gsi-fleet-bridge.test.ts`

---

## Phase 5: User Story 3 - SSO Handoff & GSI Fleet App Switcher (Priority: P2)

**Goal**: Enable seamless 60-second SSO navigation across RAHMA (`#0084D1`), PRESTON (`#0A7B83`), and DERBY (`#D97706`).

**Independent Test**: Call `POST /api/auth/sso-handoff` and `GET /api/auth/sso-consume`; verify 60s token signing, active user DB check, `preston_token` cookie redirect, and sidebar switcher rendering.

- [x] T011 [P] [US3] Implement `POST /api/auth/sso-handoff` in `src/app/api/auth/sso-handoff/route.ts` generating 60-second signed SSO URLs per `contracts/openapi.yaml`
- [x] T012 [P] [US3] Implement `GET /api/auth/sso-consume` in `src/app/api/auth/sso-consume/route.ts` verifying 60-second SSO tokens against active `User` accounts (`isActive = true`) and setting `preston_token` cookie
- [x] T013 [US3] Build Design System RAHMA `GsiFleetAppSwitcher` component in `src/components/GsiFleetAppSwitcher.tsx` (`#0084D1` RAHMA, `#0A7B83` PRESTON active, `#D97706` DERBY)
- [x] T014 [US3] Integrate `GsiFleetAppSwitcher` into `src/components/AppShell.tsx` sidebar
- [x] T015 [US3] Add SSO handoff & consume integration test assertions to `tests/integration/gsi-fleet-bridge.test.ts`

---

## Phase 6: Polish & Cross-Cutting Verification

**Purpose**: End-to-end validation across typecheck, test suite, and production build.

- [x] T016 Run `npm run typecheck`, `npm test`, and `npm run build` following `specs/003-gsi-fleet-bridge/quickstart.md`

---

## Dependencies & Execution Order

- **Setup (Phase 1)** → **Foundational (Phase 2)** → **US1 (Phase 3)**, **US2 (Phase 4)**, and **US3 (Phase 5)** can run in parallel once Phase 2 completes → **Polish (Phase 6)**.

### Parallel Opportunities

```bash
# Phase 5 parallel endpoints:
T011: src/app/api/auth/sso-handoff/route.ts
T012: src/app/api/auth/sso-consume/route.ts
```

## Implementation Strategy

- **MVP Scope**: Phase 1 + Phase 2 + Phase 3 (US1) + Phase 4 (US2) establish full bi-directional contract/clearance sync between PRESTON, DERBY, and RAHMA.
- **Incremental UI Delivery**: Phase 5 (US3) adds seamless 1-click SSO navigation via `GsiFleetAppSwitcher`.
