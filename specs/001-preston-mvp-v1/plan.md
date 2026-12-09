# Implementation Plan: PRESTON MVP v1

**Branch**: `001-preston-mvp-v1` | **Date**: 2026-11-29 | **Spec**: [spec.md](file:///e:/Kodingan/preston-magang/specs/001-preston-mvp-v1/spec.md)  
**Input**: Feature specification from `/specs/001-preston-mvp-v1/spec.md`

## Summary

PRESTON MVP v1 is a standalone, paperless recruitment and internship e-document web application for PT Global Service Indonesia (GSI). Built on **Next.js App Router**, **TypeScript**, **Tailwind CSS**, and **PostgreSQL** (via **Prisma ORM**), it implements single data entry across relational document codes (`C1` -> `SO1` -> `PKWT/KONTRAK`), tiered `HRD`/`HR_MANAGER` approvals with strict server-side immutability (`LOCKED` -> `403`/`409`), standalone PDF generation and manual signed-PDF upload (`<=10MB`, PDF header/MIME validated), ink-saving `@media print` views, `GSI_REGULER` compliance routing, internal HR analytics, and 5-role RBAC—while isolating `StorageAdapter`, `SignatureService`, `NotificationService`, and `audit_events` outbox hooks for zero-rewrite Phase 2 integration.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js 20 LTS  
**Primary Dependencies**: Next.js 15 (App Router), React 19, Tailwind CSS v4, Prisma ORM, `jose` (JWT), `bcryptjs`, `@react-pdf/renderer`, `zod`  
**Storage**: PostgreSQL 16 (relational integrity + `JSONB`) + `LocalStorageAdapter` (`/storage/{tahun}/{bulan}/{kode_kontrak}.pdf`)  
**Testing**: Vitest (unit & service/API integration tests) + Playwright (E2E smoke)  
**Target Platform**: Web (modern desktop & tablet/mobile responsive browsers) + Node.js server  
**Project Type**: Full-stack web application (REST API-First `/api/v1/*` + Next.js App Router UI)  
**Performance Goals**: `< 200ms` p95 for standard API reads/writes; `< 2s` PDF generation for Offering Letters and Contracts  
**Constraints**: Zero external API runtime dependencies in v1; strict server-side `LOCKED` immutability (`403`/`409`); max 10 MB signed PDF upload; `@media print` ink-saving black-and-white mode  
**Scale/Scope**: Internal GSI HRD, HR Managers, Mentors, Interns, and IT Admins (~50–500 concurrent users, thousands of candidate/contract records per year)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Standalone-First, Future-Proof Architecture**: PASS — Zero external APIs required in v1; `program_tracks`, `document_signatures`, `users`/`interns.odoo_uid`, `tasks`, and `archives` hooks included.
- **II. Separation of Core & Integration Layer**: PASS — All Route Handlers in `src/app/api/v1/` delegate to `src/server/services/`; storage, signature, and notification are behind `StorageAdapter`, `SignatureService`, and `NotificationService` interfaces.
- **III. Event-Driven Auditability (Outbox Pattern)**: PASS — Every state transition writes atomically to `audit_events` inside `prisma.$transaction`.
- **IV. Strict Document Immutability & RBAC Enforcement**: PASS — Centralized `withAuth(roles)` guard and service-level `assertNotLocked()` check returning `403`/`409` on any `LOCKED`/`SIGNED` mutation.
- **V. Single Data Entry & Relational Integrity**: PASS — Foreign keys enforce `C1` -> `SO1` -> `PKWT/KONTRAK` with `DITERIMA` and `SO1 SIGNED` gatekeepers.
- **VI. Automated Verification & Test Discipline**: PASS — Vitest suite targets relational flow, `LOCKED` immutability, RBAC matrix, and `StorageAdapter` substitution.

*Post-Phase 1 Re-Check*: PASS — `data-model.md`, `contracts/openapi.yaml`, and `contracts/adapters.md` satisfy all six principles with zero violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-preston-mvp-v1/
├── plan.md              # This file
├── research.md          # Phase 0 technical decisions
├── data-model.md        # Phase 1 PostgreSQL + Prisma data model & state machines
├── quickstart.md        # Phase 1 runnable validation guide
├── contracts/
│   ├── openapi.yaml     # REST API v1 contract
│   └── adapters.md      # StorageAdapter, SignatureService, NotificationService interfaces
└── checklists/
    └── requirements.md  # Spec quality checklist
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma
├── migrations/
└── seed.ts

src/
├── app/
│   ├── (auth)/login/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx               # Role-aware corporate shell
│   │   ├── candidates/              # HRD single data entry & C1 gatekeeper
│   │   ├── offering-letters/        # SO1 lifecycle & print view
│   │   ├── contracts/               # PKWT/KONTRAK lifecycle & print view
│   │   ├── analytics/               # HRD & HR_MANAGER dashboard
│   │   ├── mentor/                  # MENTOR assigned interns view
│   │   ├── intern/                  # INTERN self-service portal
│   │   └── admin/                   # ADMIN users, tracks, audit_events
│   ├── print/                       # Dedicated @media print & bw-eco ("polosan") views
│   └── api/v1/                      # Thin REST Route Handlers (JWT + standardized JSON)
│       ├── auth/
│       ├── candidates/
│       ├── interviews/
│       ├── offering-letters/
│       ├── contracts/
│       ├── analytics/
│       ├── interns/
│       └── admin/
├── server/
│   ├── auth/                        # JWT (jose), password hashing, withAuth RBAC guard
│   ├── db/                          # Prisma client singleton
│   ├── adapters/
│   │   ├── storage/                 # StorageAdapter interface + LocalStorageAdapter
│   │   ├── signature/               # SignatureService interface + ManualSignatureService
│   │   └── notification/            # NotificationService interface + NoopAuditNotificationService
│   ├── services/                    # Domain services (Candidate, Interview, OfferingLetter, Contract, Analytics, Audit)
│   └── pdf/                         # @react-pdf/renderer templates for SO1, PKWT/KONTRAK, Reports
├── components/                      # Reusable Tailwind UI components
└── lib/                             # Zod schemas, API response helpers, constants

tests/
├── unit/                            # State machine, gatekeeper, lock & StorageAdapter mock tests
└── integration/                     # API & Prisma transactional flow tests (C1 -> SO1 -> Kontrak, RBAC, 403/409)
```

**Structure Decision**: Unified Next.js App Router full-stack layout with a strict boundary between thin HTTP transport (`src/app/api/v1/`) and decoupled domain/adapter modules (`src/server/`). Phase 2 modules (`tasks` Kanban and `archives` UI) can be added as independent routes and services without modifying core recruitment/contract modules.

## Complexity Tracking

No Constitution violations; no complexity exceptions required.
