# Implementation Plan: GSI Fleet Bridge (`003-gsi-fleet-bridge`)

**Branch**: `003-gsi-fleet-bridge` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/003-gsi-fleet-bridge/spec.md`

## Summary

Menghubungkan **PRESTON** secara *loosely-coupled* dengan **DERBY** (`DERBY_BASE_URL`) dan **RAHMA** (`RAHMA_BASE_URL`) melalui pola *transactional outbox* (`OutboxEvent`), penandatanganan `HMAC-SHA256` dengan toleransi timestamp 5 menit, idempotensi event masuk (`ProcessedBridgeEvent`), endpoint penerima *exit-clearance* (`POST /api/v1/bridge/clearance`), serta *SSO Handoff* 60 detik dan komponen **GSI Fleet App Switcher** bergaya Design System RAHMA (`#0084D1`, `#0A7B83`, `#D97706`).

## Technical Context

**Language/Version**: TypeScript 5.8 (Strict Mode), Node.js 22 LTS, Next.js 15 App Router, React 19
**Primary Dependencies**: Prisma ORM (`@prisma/client`), `zod`, `jose` (JWT), `node:crypto` (HMAC-SHA256), `lucide-react`, Tailwind CSS v4
**Storage**: PostgreSQL (`outbox_events`, `processed_bridge_events`, `interns`, `tasks`, `audit_events`)
**Testing**: Vitest (`tests/unit/bridge-security.test.ts`, `tests/integration/gsi-fleet-bridge.test.ts`)
**Target Platform**: Web App (Docker / Linux & Windows Node.js server)
**Project Type**: Full-stack Next.js App Router web application
**Performance Goals**: Verifikasi HMAC & idempotensi $< 20\text{ ms}$; pengiriman outbox asinkron dengan timeout $8\text{ s}$; SSO handoff $< 60\text{ s}$ TTL
**Constraints**: Loosely-coupled (kegagalan jaringan ke DERBY/RAHMA tidak boleh menggagalkan transaksi inti kontrak atau Kanban di PRESTON); Design System RAHMA Revisi (Figtree + Petrol Teal `#0A7B83`)
**Scale/Scope**: Integrasi 3 aplikasi internal PT GSI (`RAHMA`, `PRESTON`, `DERBY`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Principle I (Standalone-First, Future-Proof Architecture)**: **PASS** — PRESTON tetap berjalan mandiri bila DERBY/RAHMA offline; event outbound disimpan di `outbox_events` dan diproses asinkron.
- **Principle II (Separation of Core & Integration Layer)**: **PASS** — Utilitas kriptografi & konfigurasi bridge terisolasi di `src/lib/bridge.ts`; pengiriman HTTP keluar terisolasi di `OutboxWorkerService`.
- **Principle III (Event-Driven Auditability / Outbox Pattern)**: **PASS** — `preston.contract.locked` ditulis atomik dalam transaksi `ContractService.review`, dan `EXIT_CLEARANCE_VERIFIED` dicatat atomik ke `audit_events`.
- **Principle IV (Strict Document Immutability & RBAC Enforcement)**: **PASS** — Kontrak `LOCKED` tetap immutable; webhook eksternal wajib lolos `HMAC-SHA256` + timestamp skew $\le 5$ menit; SSO consume memvalidasi akun aktif di DB.
- **Principle V (Single Data Entry & Relational Integrity)**: **PASS** — Data kandidat/pemagang/mentor/jalur program diteruskan langsung dari kontrak & relasi `Intern`.
- **Principle VI (Automated Verification & Test Discipline)**: **PASS** — Dicakup oleh unit test HMAC/SSO (`bridge-security.test.ts`) dan integration test DB (`gsi-fleet-bridge.test.ts`).

## Project Structure

### Documentation (this feature)

```text
specs/003-gsi-fleet-bridge/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
└── contracts/
    └── openapi.yaml
```

### Source Code (repository root)

```text
prisma/
└── schema.prisma                                  # OutboxEvent, ProcessedBridgeEvent, Intern clearance fields, EXIT_CLEARANCE_VERIFIED
src/
├── lib/
│   └── bridge.ts                                  # HMAC-SHA256 sign/verify (5m skew) & 60s SSO token helpers
├── server/services/
│   ├── contract.service.ts                        # Enqueue preston.contract.locked saat LOCKED
│   └── outbox-worker.service.ts                   # Enqueue H-30, KPI HCGA snapshot & dispatch outbox_events
├── app/api/
│   ├── auth/
│   │   ├── sso-handoff/route.ts                   # POST generate 60s signed SSO URL
│   │   └── sso-consume/route.ts                   # GET verify SSO token & set session cookie
│   └── v1/bridge/
│       ├── clearance/route.ts                     # POST derby.handover.verified -> CLEARED + Task DONE
│       └── kpi-sync/route.ts                      # POST admin/HR_MANAGER trigger preston.kpi.monthly_snapshot
└── components/
    ├── GsiFleetAppSwitcher.tsx                    # Switcher RAHMA (#0084D1) / PRESTON (#0A7B83) / DERBY (#D97706)
    └── AppShell.tsx                               # Integrasi App Switcher di sidebar
tests/
├── unit/bridge-security.test.ts
└── integration/gsi-fleet-bridge.test.ts
```

## Complexity Tracking

Tidak ada pelanggaran konstitusi; seluruh fitur dibangun di atas pola Outbox, Prisma transaction, dan Design System RAHMA yang sudah ada.
