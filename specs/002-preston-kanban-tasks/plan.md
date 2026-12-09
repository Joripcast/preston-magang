# Implementation Plan: Kanban Board & Task Management Module ("Oper Balok")

**Branch**: `002-preston-kanban-tasks` | **Date**: 2026-11-29 | **Spec**: [spec.md](file:///e:/Kodingan/preston-magang/specs/002-preston-kanban-tasks/spec.md)  
**Input**: Feature specification from `/specs/002-preston-kanban-tasks/spec.md`

## Summary

The Kanban Board & Task Management Module (`002-preston-kanban-tasks`) extends PRESTON MVP v1 with an interactive, tactile "Oper Balok" workspace (`BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`, plus `PENDING_VALIDATION` for cross-division ad-hoc delegation). Built as a strictly decoupled module in `src/services/task-service.ts` and `src/app/api/tasks/**`, it enforces 6-role RBAC (`HRD`, `HR_MANAGER`, `MENTOR`, `INTERN`, `EMPLOYEE`, `ADMIN`), transactional `audit_events` outbox logging, custom `#RRGGBB` HEX color-coding with automatic WCAG contrast calculation, `@react-pdf/renderer` activity reports, and **Design System RAHMA v1.0** (`Figtree` + `IBM Plex Mono`, Light & Night-Comfort Dark Mode, `@media print` Mode Polosan).

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js 20 LTS  
**Primary Dependencies**: Next.js 15 (App Router), React 19, Tailwind CSS v4, Prisma ORM, `jose`, `zod`, `@react-pdf/renderer`, `lucide-react`  
**Storage**: PostgreSQL 16 (extends `tasks` table + `Role.EMPLOYEE` + `AuditEventType` enum values)  
**Testing**: Vitest (unit + DB integration tests for ad-hoc gatekeeper, RBAC, HEX validation, and audit outbox)  
**Target Platform**: Web (Desktop 1440px, Tablet 768px, Mobile 390px)  
**Project Type**: Full-stack decoupled module inside PRESTON Next.js App Router  
**Performance Goals**: `< 150ms` optimistic Kanban column transitions; `< 2s` PDF activity export  
**Constraints**: Zero changes to core Contract Engine (`C1` -> `SO1` -> `PKWT/KONTRAK`) or `LOCKED` immutability; strict `#RRGGBB` HEX validation

## Constitution Check

- **I. Standalone-First, Future-Proof Architecture**: PASS — Zero external APIs; `estimated_hours` & `actual_hours` included as Phase 2 Odoo correlation hooks.
- **II. Separation of Core & Integration Layer**: PASS — Business logic isolated in `src/services/task-service.ts`; Route Handlers in `src/app/api/tasks/**` act purely as thin HTTP transport.
- **III. Event-Driven Auditability (Outbox Pattern)**: PASS — `TASK_CREATED`, `TASK_AD_HOC_REQUESTED`, `TASK_AD_HOC_VALIDATED`, `TASK_AD_HOC_REJECTED`, and `TASK_STATUS_CHANGED` written inside `prisma.$transaction`.
- **IV. Strict Immutability & RBAC Enforcement**: PASS — 6-role server-side RBAC + `PENDING_VALIDATION` ad-hoc gatekeeper enforced on every mutation.
- **VI. Automated Verification**: PASS — Dedicated Vitest suite (`tests/integration/kanban-tasks.test.ts` & `tests/unit/hex-contrast.test.ts`).

## UI/UX Architecture & TasteSkill Specification (`RAHMA v1.0`)

1. **Typography & Surfaces**:
   - Uses **Figtree** (`--font-figtree`) for all titles, headings, card titles, and body copy, paired with **IBM Plex Mono** (`--font-mono`) for `TSK-YYYY-NNNN` codes, due dates, hours, and `#RRGGBB` HEX values.
   - Supports Light Mode (`#F8FAFC` / `#FFFFFF` / `#0F172A`) and Night-Comfort Dark Mode (`#0B1120` / `#0F172A` / `#1E293B` / `#38BDF8`).
2. **Tactile Kanban Board ("Oper Balok")**:
   - Generous card padding (`p-4`), `rounded-[15px]` squircles, subtle `#CBD5E1` / `#334155` borders, and a **`10px` left-edge HEX accent strip** (never garish full-card neon fills).
   - Automatic WCAG relative-luminance contrast (`getContrastTextColor`) for category & HEX pills.
   - Distinct `PENDING_VALIDATION` & `AD-HOC` pills, smooth HTML5 drag-and-drop with subtle drop-zone highlight, plus accessible keyboard/quick-action status controls (`← / →` & status selector) and a Kanban / List-Timeline view toggle.
   - Mobile (`390px`) collapses columns into clean vertical/tabbed stacks with zero horizontal overflow.
3. **Slide-Over Drawer / Modal (Zero Context Loss)**:
   - Task creation, editing, ad-hoc validation (with mandatory `rejection_notes` on reject), and comprehensive detail inspection (metadata, progress notes, ad-hoc approval history, and `audit_events` timeline) open in a slide-over drawer/modal over the board.
4. **Ink-Saving Print ("Mode Polosan")**:
   - `/print/tasks/[internId]` provides `@media print` and `data-print-mode="bw-eco"` stripping HEX fills into crisp monochrome borders and typographic badges.

## Project Structure

```text
specs/002-preston-kanban-tasks/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── openapi.yaml
└── checklists/
    └── requirements.md

src/
├── services/
│   └── task-service.ts                  # Isolated Kanban & Ad-Hoc domain logic + $transaction outbox
├── lib/
│   ├── validators/tasks.ts              # Zod schemas (#RRGGBB HEX, TaskCreate, TaskValidate)
│   └── color-contrast.ts                # WCAG relative luminance contrast helper
├── server/pdf/
│   └── kanban-report.pdf.tsx            # @react-pdf/renderer activity report
├── app/
│   ├── api/tasks/
│   │   ├── route.ts                     # GET /api/tasks, POST /api/tasks
│   │   ├── [id]/route.ts                # GET, PATCH, DELETE /api/tasks/[id]
│   │   ├── [id]/validate/route.ts       # POST /api/tasks/[id]/validate
│   │   ├── workload/route.ts            # GET /api/tasks/workload
│   │   └── export/pdf/route.ts          # GET /api/tasks/export/pdf
│   ├── (dashboard)/tasks/page.tsx       # Kanban ("Oper Balok") + List toggle + Workload view
│   └── print/tasks/[internId]/page.tsx  # @media print + Mode Polosan
└── components/kanban/
    ├── KanbanBoard.tsx
    ├── TaskCard.tsx
    ├── TaskDrawer.tsx                   # Slide-over create/edit/detail + audit timeline
    └── WorkloadSummary.tsx
```

## Complexity Tracking

No Constitution violations; decoupled extension follows all PRESTON principles.
